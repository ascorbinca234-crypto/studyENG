import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { Category, PhraseItem, Scenario } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { SCENARIOS } from '../data/scenarios';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  SpeechRecognitionHandle,
  startEnglishListening,
} from '../services/speech';

interface GrindViewProps {
  speechRate: number;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
  onLogSession: (minutes?: number) => void;
  onStartScenario: (scenario: Scenario) => void;
}

type DurationChoice = 10 | 20 | 30 | 0; // 0 = unlimited
type DrillKind = 'study' | 'quiz' | 'recall';

interface DrillTask {
  kind: DrillKind;
  item: PhraseItem;
  options?: string[];
}

const TOPICS: ('all' | Category)[] = ['all', 'science', 'life', 'work', 'content'];
const DURATIONS: { value: DurationChoice; label: string; sub: string }[] = [
  { value: 10, label: '10 мин', sub: 'Бодрый спринт' },
  { value: 20, label: '20 мин', sub: 'Оптимальный блок' },
  { value: 30, label: '30 мин', sub: 'Глубокая прокачка' },
  { value: 0, label: 'Безлимит', sub: 'Пока есть силы' },
];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildQueue(items: PhraseItem[]): DrillTask[] {
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  const queue: DrillTask[] = [];
  // Interleave in chunks of 3: Study -> Quiz -> Active Recall
  for (let i = 0; i < shuffled.length; i += 3) {
    const batch = shuffled.slice(i, i + 3);
    for (const item of batch) {
      queue.push({ kind: 'study', item });
    }
    for (const item of batch) {
      const options = [item.quizAnswer, ...item.distractors].sort(() => Math.random() - 0.5);
      queue.push({ kind: 'quiz', item, options });
    }
    for (const item of batch) {
      queue.push({ kind: 'recall', item });
    }
  }
  return queue;
}

export const GrindView: React.FC<GrindViewProps> = ({
  speechRate,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
  onStartScenario,
}) => {
  const [topic, setTopic] = useState<'all' | Category>('science');
  const [durationMin, setDurationMin] = useState<DurationChoice>(20);

  // Session runtime state
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [queue, setQueue] = useState<DrillTask[]>([]);
  const [taskIdx, setTaskIdx] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [repeatCount, setRepeatCount] = useState(0);

  // Per-task interactive state
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [recallInput, setRecallInput] = useState('');
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);

  const pool = useMemo(
    () => (topic === 'all' ? CURATED_PHRASES : CURATED_PHRASES.filter((p) => p.category === topic)),
    [topic]
  );

  // Live timer
  useEffect(() => {
    if (phase !== 'active' || paused) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (durationMin > 0 && next >= durationMin * 60) {
          // Time target reached — finish gracefully
          setPhase('summary');
          onLogSession(durationMin);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused, durationMin, onLogSession]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const resetTaskUI = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setQuizPick(null);
    setRecallInput('');
    setRecallRevealed(false);
  };

  const startSession = () => {
    const initialQueue = buildQueue(pool);
    setQueue(initialQueue);
    setTaskIdx(0);
    setElapsedSec(0);
    setCompletedCount(0);
    setRepeatCount(0);
    setPaused(false);
    resetTaskUI();
    setPhase('active');
  };

  const finishEarly = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    const loggedMin = Math.max(1, Math.round(elapsedSec / 60));
    if (completedCount > 0 || elapsedSec >= 30) {
      onLogSession(loggedMin);
    }
    setPhase('summary');
  };

  const advanceTask = (requeueItem?: PhraseItem) => {
    resetTaskUI();
    setCompletedCount((c) => c + 1);

    setQueue((prev) => {
      let nextQueue = [...prev];
      if (requeueItem) {
        setRepeatCount((r) => r + 1);
        // Insert a recall drill 3 steps later for spaced reinforcement
        const insertAt = Math.min(taskIdx + 4, nextQueue.length);
        nextQueue.splice(insertAt, 0, { kind: 'recall', item: requeueItem });
      }
      // If approaching end of queue, append a fresh shuffled cycle so user can grind forever
      if (taskIdx + 2 >= nextQueue.length) {
        nextQueue = [...nextQueue, ...buildQueue(pool)];
      }
      return nextQueue;
    });

    setTaskIdx((i) => i + 1);
  };

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const handle = startEnglishListening({
      onTranscript: (text) => setRecallInput(text),
      onEnd: () => setIsListening(false),
      onError: () => setIsListening(false),
    });
    if (handle) {
      recognitionRef.current = handle;
      setIsListening(true);
    }
  };

  // ==================== SETUP SCREEN ====================
  if (phase === 'setup') {
    return (
      <div className="space-y-6 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F5D4A] bg-[#EDF4F0] px-3 py-1 rounded-full mb-3">
            <Flame className="w-3.5 h-3.5" />
            Длительные занятия • Глубокая прокачка
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1B18]">
            Режим Интенсива
          </h1>
          <p className="text-sm text-[#6B6860] mt-1.5 max-w-2xl leading-relaxed">
            Когда есть настрой реально поработать. Выбирай тему и таймер — приложение само будет чередовать разбор конструкций, ситуативные тесты и активный перевод вслух, чтобы мозг не залипал.
          </p>
        </div>

        <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-7 shadow-[0_2px_16px_rgba(28,27,24,0.03)]">
          {/* 1. Topic */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B6860] block">
              1. Что качаем сегодня?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {TOPICS.map((t) => {
                const selected = topic === t;
                const count =
                  t === 'all' ? CURATED_PHRASES.length : CURATED_PHRASES.filter((p) => p.category === t).length;
                return (
                  <button
                    key={t}
                    onClick={() => setTopic(t)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#EDF4F0]/70 border-[#2F5D4A] ring-1 ring-[#2F5D4A]/20'
                        : 'bg-[#FAF9F6] border-[#EAE7E1] hover:border-[#CFCAC0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1C1B18]">
                        {t === 'all' ? 'Всё подряд (микс)' : CATEGORY_INFO[t].label}
                      </span>
                      <span className="text-[11px] text-[#6B6860]">{count}</span>
                    </div>
                    <p className="text-xs text-[#6B6860] mt-1 line-clamp-2">
                      {t === 'all'
                        ? 'Наука, работа, живое общение и контент вперемешку'
                        : CATEGORY_INFO[t].description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Duration */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B6860] block">
              2. Сколько ебашим?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DURATIONS.map((d) => {
                const selected = durationMin === d.value;
                return (
                  <button
                    key={d.value}
                    onClick={() => setDurationMin(d.value)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#1C1B18] border-[#1C1B18] text-white'
                        : 'bg-[#FAF9F6] border-[#EAE7E1] text-[#1C1B18] hover:border-[#CFCAC0]'
                    }`}
                  >
                    <div className="text-base font-semibold">{d.label}</div>
                    <div className={`text-xs mt-0.5 ${selected ? 'text-white/75' : 'text-[#6B6860]'}`}>
                      {d.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cycle preview */}
          <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#6B6860] space-y-1">
              <div className="font-semibold text-[#1C1B18]">Как устроен круг (повторяется до конца таймера):</div>
              <div>1. Разбор конструкции → 2. Быстрый тест в контексте → 3. Активный перевод вслух с микрофоном</div>
            </div>
            <button
              onClick={startSession}
              className="inline-flex items-center justify-center gap-2 bg-[#2F5D4A] hover:bg-[#254C3C] text-white font-medium text-sm px-6 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Начать интенсив
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SUMMARY SCREEN ====================
  if (phase === 'summary') {
    const loggedMin = Math.max(1, Math.round(elapsedSec / 60));
    const matchingScenario =
      SCENARIOS.find((s) => topic === 'all' || s.category === topic) ?? SCENARIOS[0];

    return (
      <div className="max-w-2xl mx-auto py-4">
        <div className="bg-white border border-[#EAE7E1] rounded-3xl p-8 text-center space-y-6 shadow-[0_2px_16px_rgba(28,27,24,0.03)]">
          <div className="w-14 h-14 rounded-2xl bg-[#EDF4F0] text-[#2F5D4A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-editorial text-3xl font-medium text-[#1C1B18]">
              Мощная сессия!
            </h2>
            <p className="text-sm text-[#6B6860]">
              Прогресс сохранён. Ты реально прогнал(а) живые конструкции через память и речь.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-3.5">
              <div className="text-xl font-semibold text-[#1C1B18]">{loggedMin} мин</div>
              <div className="text-[11px] text-[#6B6860]">В фокусе</div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-3.5">
              <div className="text-xl font-semibold text-[#2F5D4A]">{completedCount}</div>
              <div className="text-[11px] text-[#6B6860]">Заданий</div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-3.5">
              <div className="text-xl font-semibold text-[#7D5A1C]">{repeatCount}</div>
              <div className="text-[11px] text-[#6B6860]">На повтор</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onStartScenario(matchingScenario)}
              className="inline-flex items-center gap-2 text-sm font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Закрепить в диалоге: {matchingScenario.title} →
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6860] hover:text-[#1C1B18] px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Новый интенсив
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE WORKOUT ====================
  const currentTask = queue[taskIdx];
  if (!currentTask) return null;

  const remainingSec = durationMin > 0 ? Math.max(0, durationMin * 60 - elapsedSec) : elapsedSec;
  const progressPct = durationMin > 0 ? Math.min(100, (elapsedSec / (durationMin * 60)) * 100) : 100;

  const stageMeta: Record<DrillKind, { label: string; color: string }> = {
    study: { label: 'Этап 1 • Конструкция', color: 'text-[#3B4B7C] bg-[#EEF1FA]' },
    quiz: { label: 'Этап 2 • Реакция в контексте', color: 'text-[#7D5A1C] bg-[#FDF8EE]' },
    recall: { label: 'Этап 3 • Скажи сам(а) на английском', color: 'text-[#2F5D4A] bg-[#EDF4F0]' },
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-6">
      {/* Top Timer & Controls Bar */}
      <div className="bg-white border border-[#EAE7E1] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#1C1B18] bg-[#FAF9F6] border border-[#EAE7E1] px-3 py-1 rounded-xl">
              <Clock className="w-3.5 h-3.5 text-[#2F5D4A]" />
              {formatTime(remainingSec)}
            </span>
            <span className="text-xs text-[#6B6860]">
              Выполнено: <strong className="text-[#1C1B18]">{completedCount}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-[#F5F3EE] px-3 py-1.5 rounded-xl cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {paused ? 'Продолжить' : 'Пауза'}
            </button>
            <button
              onClick={finishEarly}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B6860] hover:text-rose-700 bg-white border border-[#EAE7E1] hover:border-rose-200 px-3 py-1.5 rounded-xl cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Завершить
            </button>
          </div>
        </div>

        {durationMin > 0 && (
          <div className="h-1.5 bg-[#F2F0EA] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2F5D4A] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Active Drill Card */}
      <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 shadow-[0_2px_16px_rgba(28,27,24,0.03)] space-y-6">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-medium px-3 py-1 rounded-full ${stageMeta[currentTask.kind].color}`}>
            {stageMeta[currentTask.kind].label}
          </span>
          <span className="text-xs text-[#7D786E]">
            {CATEGORY_INFO[currentTask.item.category].shortLabel}
          </span>
        </div>

        {/* STAGE 1: STUDY CONSTRUCTION */}
        {currentTask.kind === 'study' && (
          <div className="space-y-5">
            <div className="text-xs text-[#6B6860] bg-[#FAF9F6] border border-[#EFECE6] rounded-xl px-3.5 py-2.5">
              <strong className="text-[#1C1B18]">Ситуация:</strong> {currentTask.item.whenToUseRu}
            </div>

            <div className="space-y-2">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1C1B18] leading-snug">
                {currentTask.item.pattern}
              </h2>
              <p className="text-sm font-medium text-[#2F5D4A]">{currentTask.item.meaningRu}</p>
            </div>

            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#9B968B]">
                  Прослушай и повтори вслух
                </span>
                <button
                  onClick={() => speakEnglish(currentTask.item.example, speechRate)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2F5D4A] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Озвучить
                </button>
              </div>
              <p className="text-sm sm:text-[15px] text-[#1C1B18] leading-relaxed">
                {currentTask.item.example}
              </p>
              <p className="text-xs text-[#6B6860]">{currentTask.item.exampleRu}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                onClick={() => onSavePhrase(currentTask.item)}
                disabled={isPhraseSaved(currentTask.item.phrase)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-[#F5F3EE] px-3.5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isPhraseSaved(currentTask.item.phrase) ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 text-[#2F5D4A]" /> В словаре
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" /> Сохранить
                  </>
                )}
              </button>

              <button
                onClick={() => advanceTask()}
                className="inline-flex items-center gap-1.5 text-sm font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-5 py-2.5 rounded-xl cursor-pointer"
              >
                Запомнил(а), дальше
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: SITUATIONAL QUIZ */}
        {currentTask.kind === 'quiz' && currentTask.options && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="font-editorial text-2xl text-[#1C1B18] leading-snug">
                {currentTask.item.quizSentence}
              </p>
              <p className="text-xs text-[#6B6860]">Смысл: {currentTask.item.meaningRu}</p>
            </div>

            <div className="space-y-2.5">
              {currentTask.options.map((opt) => {
                const picked = quizPick === opt;
                const correct = opt === currentTask.item.quizAnswer;
                let cls = 'bg-[#FAF9F6] hover:bg-[#F2F0EA] border-[#E8E4DC] text-[#1C1B18]';
                if (quizPick) {
                  if (correct) cls = 'bg-[#EDF4F0] border-[#2F5D4A] text-[#1F4233] font-medium';
                  else if (picked) cls = 'bg-rose-50 border-rose-300 text-rose-800';
                  else cls = 'bg-[#FAF9F6] border-[#EFECE6] text-[#9B968B]';
                }
                return (
                  <button
                    key={opt}
                    disabled={Boolean(quizPick)}
                    onClick={() => {
                      setQuizPick(opt);
                      if (correct) speakEnglish(currentTask.item.example, speechRate);
                    }}
                    className={`w-full text-left text-sm sm:text-[15px] border rounded-xl px-4 py-3.5 transition-all cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {quizPick && (
              <div className="flex items-center justify-between pt-2 border-t border-[#F2F0EA]">
                <span className="text-xs text-[#6B6860]">
                  {quizPick === currentTask.item.quizAnswer
                    ? 'Отлично, конструкция села!'
                    : `Верно: «${currentTask.item.quizAnswer}» — подкину ещё раз чуть позже.`}
                </span>
                <button
                  onClick={() =>
                    advanceTask(quizPick === currentTask.item.quizAnswer ? undefined : currentTask.item)
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-medium bg-[#1C1B18] hover:bg-[#33312C] text-white px-4 py-2 rounded-xl cursor-pointer"
                >
                  Дальше
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: ACTIVE RECALL (SPEAK OR TYPE) */}
        {currentTask.kind === 'recall' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="text-xs text-[#6B6860]">
                Как бы ты сказал(а) это по-английски? ({currentTask.item.whenToUseRu})
              </div>
              <p className="font-editorial text-2xl text-[#1C1B18] leading-snug">
                «{currentTask.item.exampleRu}»
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isSpeechRecognitionSupported() && (
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                      : 'bg-[#FAF9F6] border-[#E5E1D8] text-[#5A574F] hover:text-[#1C1B18]'
                  }`}
                  title="Проговорить ответ вслух"
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}
              <input
                type="text"
                value={recallInput}
                onChange={(e) => setRecallInput(e.target.value)}
                placeholder="Наговори в микрофон, напиши или просто скажи вслух..."
                className="flex-1 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            {!recallRevealed ? (
              <button
                onClick={() => {
                  setRecallRevealed(true);
                  speakEnglish(currentTask.item.example, speechRate);
                }}
                className="w-full inline-flex items-center justify-center gap-2 text-sm font-medium bg-[#1C1B18] hover:bg-[#33312C] text-white py-3 rounded-xl cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                Показать вариант носителя
              </button>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#FDF8EE] border border-[#EFE2C6] rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#7D5A1C]">
                      Конструкция: {currentTask.item.pattern}
                    </span>
                    <button
                      onClick={() => speakEnglish(currentTask.item.example, speechRate)}
                      className="text-[#7D5A1C] hover:text-[#523A10] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm sm:text-[15px] font-medium text-[#1C1B18]">
                    “{currentTask.item.example}”
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => advanceTask(currentTask.item)}
                    className="text-xs sm:text-sm font-medium bg-[#FAF9F6] hover:bg-[#F2F0EA] border border-[#E5E1D8] text-[#5A574F] py-3 rounded-xl cursor-pointer"
                  >
                    Сложно — повторить позже
                  </button>
                  <button
                    onClick={() => advanceTask()}
                    className="text-xs sm:text-sm font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white py-3 rounded-xl cursor-pointer"
                  >
                    Сказал(а) уверенно →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
