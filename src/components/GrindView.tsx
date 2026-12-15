import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Brain,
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
import { Category, PhraseItem, Scenario, SRSCardState, SRSRating } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { CORE_GROUPS } from '../data/corePhrases';
import { SCENARIOS } from '../data/scenarios';
import {
  formatCardStatusBadge,
  getMasteryLevel,
  isCardDue,
  previewIntervalLabel,
  prioritizeItemsBySRS,
} from '../services/srs';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  SpeechRecognitionHandle,
  startEnglishListening,
} from '../services/speech';

interface GrindViewProps {
  speechRate: number;
  currentMonth: number;
  initialTopic?: 'month' | 'all' | Category;
  srsMap: Record<string, SRSCardState>;
  onRecordSRSReview: (itemId: string, rating: SRSRating) => void;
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

const TOPICS: ('month' | 'all' | Category)[] = ['month', 'all', 'core', 'science', 'life', 'work', 'content'];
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

function buildSmartQueue(
  items: PhraseItem[],
  srsMap: Record<string, SRSCardState>,
  useSRSOrder: boolean
): DrillTask[] {
  const ordered = useSRSOrder
    ? prioritizeItemsBySRS(items, srsMap)
    : [...items].sort(() => Math.random() - 0.5);

  const now = Date.now();
  const queue: DrillTask[] = [];

  for (let i = 0; i < ordered.length; i += 3) {
    const batch = ordered.slice(i, i + 3);
    // Only show Stage 1 (Study) for brand-new items; already-seen items jump straight to active drills!
    for (const item of batch) {
      const level = getMasteryLevel(srsMap[item.id], now);
      if (level === 'new') {
        queue.push({ kind: 'study', item });
      }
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
  currentMonth,
  initialTopic = 'month',
  srsMap,
  onRecordSRSReview,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
  onStartScenario,
}) => {
  const [topic, setTopic] = useState<'month' | 'all' | Category>(initialTopic);
  const [coreGroup, setCoreGroup] = useState<string>('all');
  const [durationMin, setDurationMin] = useState<DurationChoice>(20);
  const [useSRSOrder, setUseSRSOrder] = useState(true);

  // Session runtime state
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [queue, setQueue] = useState<DrillTask[]>([]);
  const [taskIdx, setTaskIdx] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [repeatCount, setRepeatCount] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

  // Per-task interactive state
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [recallInput, setRecallInput] = useState('');
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);

  const pool = useMemo(() => {
    if (topic === 'month') {
      const now = Date.now();
      const monthItems = CURATED_PHRASES.filter((p) => p.month === currentMonth);
      const prevDue = CURATED_PHRASES.filter(
        (p) => p.month !== undefined && p.month < currentMonth && isCardDue(srsMap[p.id], now)
      );
      const combined = [...prevDue, ...monthItems];
      return combined.length > 0 ? combined : CURATED_PHRASES;
    }
    const byTopic =
      topic === 'all' ? CURATED_PHRASES : CURATED_PHRASES.filter((p) => p.category === topic);
    if (topic === 'core' && coreGroup !== 'all') {
      return byTopic.filter((p) => p.group === coreGroup);
    }
    return byTopic;
  }, [topic, coreGroup, currentMonth, srsMap]);

  // Live timer
  useEffect(() => {
    if (phase !== 'active' || paused) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (durationMin > 0 && next >= durationMin * 60) {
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
    const initialQueue = buildSmartQueue(pool, srsMap, useSRSOrder);
    setQueue(initialQueue);
    setTaskIdx(0);
    setElapsedSec(0);
    setCompletedCount(0);
    setRepeatCount(0);
    setReviewedCount(0);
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
        const insertAt = Math.min(taskIdx + 4, nextQueue.length);
        nextQueue.splice(insertAt, 0, { kind: 'recall', item: requeueItem });
      }
      if (taskIdx + 2 >= nextQueue.length) {
        nextQueue = [...nextQueue, ...buildSmartQueue(pool, srsMap, useSRSOrder)];
      }
      return nextQueue;
    });

    setTaskIdx((i) => i + 1);
  };

  const handleRecallRate = (item: PhraseItem, rating: SRSRating) => {
    onRecordSRSReview(item.id, rating);
    setReviewedCount((c) => c + 1);
    advanceTask(rating === 'again' ? item : undefined);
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
    const now = Date.now();
    return (
      <div className="space-y-6 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F5D4A] bg-[#EDF4F0] px-3 py-1 rounded-full mb-3">
            <Flame className="w-3.5 h-3.5" />
            Длительные занятия • Умное повторение (SRS)
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1B18]">
            Режим Интенсива
          </h1>
          <p className="text-sm text-[#6B6860] mt-1.5 max-w-2xl leading-relaxed">
            Алгоритм интервального повторения сам поднимает наверх то, что пора освежить сегодня, и подмешивает новые конструкции. Уже знакомые карточки сразу идут в активную практику без лишнего чтения.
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
                const itemsInTopic =
                  t === 'month'
                    ? CURATED_PHRASES.filter((p) => p.month === currentMonth)
                    : t === 'all'
                    ? CURATED_PHRASES
                    : CURATED_PHRASES.filter((p) => p.category === t);
                const dueInTopic = itemsInTopic.filter(
                  (p) => getMasteryLevel(srsMap[p.id], now) === 'due'
                ).length;
                const newInTopic = itemsInTopic.filter(
                  (p) => getMasteryLevel(srsMap[p.id], now) === 'new'
                ).length;
                const title =
                  t === 'month'
                    ? `Текущий месяц: М${currentMonth}`
                    : t === 'all'
                    ? 'Всё подряд (микс)'
                    : CATEGORY_INFO[t].label;

                return (
                  <button
                    key={t}
                    onClick={() => {
                      setTopic(t);
                      setCoreGroup('all');
                    }}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#EDF4F0]/70 border-[#2F5D4A] ring-1 ring-[#2F5D4A]/20'
                        : 'bg-[#FAF9F6] border-[#EAE7E1] hover:border-[#CFCAC0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1C1B18]">{title}</span>
                      <span className="text-[11px] text-[#6B6860]">{itemsInTopic.length}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px]">
                      {dueInTopic > 0 && (
                        <span className="font-medium text-[#7D5A1C] bg-[#FDF8EE] px-2 py-0.5 rounded-md">
                          К повтору: {dueInTopic}
                        </span>
                      )}
                      <span className="text-[#6B6860]">Новых: {newInTopic}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {topic === 'core' && (
              <div className="pt-2 space-y-2">
                <div className="text-[11px] font-medium text-[#6B6860]">
                  Уточнить блок внутри «Разговорного клея» (или качать все 90):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCoreGroup('all')}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      coreGroup === 'all'
                        ? 'bg-[#2F5D4A] text-white'
                        : 'bg-[#F2F0EA] text-[#5A574F] hover:text-[#1C1B18]'
                    }`}
                  >
                    Все 90 фраз
                  </button>
                  {CORE_GROUPS.map((grp) => (
                    <button
                      type="button"
                      key={grp}
                      onClick={() => setCoreGroup(grp)}
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        coreGroup === grp
                          ? 'bg-[#2F5D4A] text-white'
                          : 'bg-[#F2F0EA] text-[#5A574F] hover:text-[#1C1B18]'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Duration */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B6860] block">
              2. Сколько занимаемся?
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

            {topic === 'core' && (
              <div className="pt-2 space-y-2">
                <div className="text-[11px] font-medium text-[#6B6860]">
                  Уточнить блок внутри «Разговорного клея» (или качать все 90):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCoreGroup('all')}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      coreGroup === 'all'
                        ? 'bg-[#2F5D4A] text-white'
                        : 'bg-[#F2F0EA] text-[#5A574F] hover:text-[#1C1B18]'
                    }`}
                  >
                    Все 90 фраз
                  </button>
                  {CORE_GROUPS.map((grp) => (
                    <button
                      type="button"
                      key={grp}
                      onClick={() => setCoreGroup(grp)}
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        coreGroup === grp
                          ? 'bg-[#2F5D4A] text-white'
                          : 'bg-[#F2F0EA] text-[#5A574F] hover:text-[#1C1B18]'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Smart SRS Toggle */}
          <label className="flex items-center justify-between gap-4 bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-4 cursor-pointer">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#EAE7E1] flex items-center justify-center shrink-0 mt-0.5">
                <Brain className="w-4 h-4 text-[#2F5D4A]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#1C1B18]">
                  Умный порядок повторения (SRS)
                </div>
                <div className="text-xs text-[#6B6860] mt-0.5">
                  Сначала забытые и карточки к повтору сегодня, затем новые, затем закрепление.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={useSRSOrder}
              onChange={(e) => setUseSRSOrder(e.target.checked)}
              className="w-4 h-4 accent-[#2F5D4A] cursor-pointer shrink-0"
            />
          </label>

          {/* Start CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="text-xs text-[#6B6860]">
              Новые: Разбор → Тест → Перевод вслух. Повторение: сразу Тест → Перевод вслух.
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
      SCENARIOS.find((s) =>
        topic === 'month' ? s.month === currentMonth : topic === 'all' || s.category === topic
      ) ?? SCENARIOS[0];

    return (
      <div className="max-w-2xl mx-auto py-4">
        <div className="bg-white border border-[#EAE7E1] rounded-3xl p-8 text-center space-y-6 shadow-[0_2px_16px_rgba(28,27,24,0.03)]">
          <div className="w-14 h-14 rounded-2xl bg-[#EDF4F0] text-[#2F5D4A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-editorial text-3xl font-medium text-[#1C1B18]">Мощная сессия!</h2>
            <p className="text-sm text-[#6B6860]">
              Интервалы повторения обновлены: алгоритм сам напомнит, когда освежить каждую конструкцию.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-3.5">
              <div className="text-xl font-semibold text-[#1C1B18]">{loggedMin} мин</div>
              <div className="text-[11px] text-[#6B6860]">В фокусе</div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-3.5">
              <div className="text-xl font-semibold text-[#2F5D4A]">{reviewedCount || completedCount}</div>
              <div className="text-[11px] text-[#6B6860]">Оценено в SRS</div>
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

  const cardState = srsMap[currentTask.item.id];
  const srsBadge = formatCardStatusBadge(cardState);

  const stageMeta: Record<DrillKind, { label: string; color: string }> = {
    study: { label: 'Этап 1 • Новая конструкция', color: 'text-[#3B4B7C] bg-[#EEF1FA]' },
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
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={`text-xs font-medium px-3 py-1 rounded-full ${stageMeta[currentTask.kind].color}`}>
            {stageMeta[currentTask.kind].label}
          </span>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#7D786E]">{CATEGORY_INFO[currentTask.item.category].shortLabel}</span>
            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F3EE] text-[#5A574F]">
              {srsBadge.label}
            </span>
          </div>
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
                disabled={isPhraseSaved(currentTask.item.pattern)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-[#F5F3EE] px-3.5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isPhraseSaved(currentTask.item.pattern) ? (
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
                Понял(а), к практике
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
                      if (correct) {
                        speakEnglish(currentTask.item.example, speechRate);
                      } else {
                        onRecordSRSReview(currentTask.item.id, 'again');
                      }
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
                    : `Верно: «${currentTask.item.quizAnswer}» — SRS запланировал повтор.`}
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

        {/* STAGE 3: ACTIVE RECALL + 3-TIER SRS RATING */}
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
                Проверить себя
              </button>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#FDF8EE] border border-[#EFE2C6] rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#7D5A1C]">
                      Конструкция: {currentTask.item.pattern}
                    </span>
                    <button
                      onClick={() => speakEnglish(currentTask.item.example, speechRate)}
                      className="text-[#7D5A1C] hover:text-[#523A10] cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm sm:text-[15px] font-medium text-[#1C1B18]">
                    “{currentTask.item.example}”
                  </p>
                </div>

                {/* 3-Tier SM-2 SRS Rating Buttons */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#7D786E] text-center">
                    Насколько легко вспомнил(а)? Алгоритм подстроит следующий повтор:
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'again')}
                      className="flex flex-col items-center justify-center bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200 text-rose-900 py-2.5 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold">Снова</span>
                      <span className="text-[11px] opacity-75">
                        {previewIntervalLabel(cardState, currentTask.item.id, 'again')}
                      </span>
                    </button>

                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'good')}
                      className="flex flex-col items-center justify-center bg-[#EDF4F0] hover:bg-[#DFECE4] border border-[#C6DFD1] text-[#1F4233] py-2.5 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold">Вспомнил</span>
                      <span className="text-[11px] opacity-80">
                        {previewIntervalLabel(cardState, currentTask.item.id, 'good')}
                      </span>
                    </button>

                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'easy')}
                      className="flex flex-col items-center justify-center bg-[#2F5D4A] hover:bg-[#254C3C] text-white py-2.5 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold">На автомате</span>
                      <span className="text-[11px] text-white/80">
                        {previewIntervalLabel(cardState, currentTask.item.id, 'easy')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
