import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Brain,
  Clock,
  Eye,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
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
import { renderPattern } from '../utils/format';
import { AnimatedCheck, SpeakIcon } from './MotionUI';

interface GrindViewProps {
  speechRate: number;
  currentMonth: number;
  initialTopic?: 'month' | 'all' | Category;
  initialMinutes?: number;
  srsMap: Record<string, SRSCardState>;
  onRecordSRSReview: (itemId: string, rating: SRSRating) => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
  onLogSession: (minutes?: number) => void;
  onStartScenario: (scenario: Scenario) => void;
}

type DurationChoice = 10 | 15 | 30 | 0; // 0 = unlimited
type DrillKind = 'study' | 'quiz' | 'recall';

interface DrillTask {
  kind: DrillKind;
  item: PhraseItem;
  options?: string[];
}

const TOPICS: ('month' | 'all' | Category)[] = ['month', 'all', 'core', 'science', 'life', 'work', 'content'];
const DURATIONS: { value: DurationChoice; label: string; sub: string }[] = [
  { value: 10, label: '10 мин', sub: 'Бодрый спринт' },
  { value: 15, label: '15 мин', sub: 'Оптимальный блок' },
  { value: 30, label: '30 мин', sub: 'Глубокая прокачка' },
  { value: 0, label: 'Безлимит', sub: 'В своём темпе' },
];

function normalizeDuration(min?: number): DurationChoice {
  if (min === 10 || min === 15 || min === 30 || min === 0) return min;
  return 15;
}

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
  initialMinutes = 15,
  srsMap,
  onRecordSRSReview,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
  onStartScenario,
}) => {
  const [topic, setTopic] = useState<'month' | 'all' | Category>(initialTopic);
  const [coreGroup, setCoreGroup] = useState<string>('all');
  const [durationMin, setDurationMin] = useState<DurationChoice>(normalizeDuration(initialMinutes));
  const [useSRSOrder, setUseSRSOrder] = useState(true);

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [queue, setQueue] = useState<DrillTask[]>([]);
  const [taskIdx, setTaskIdx] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [repeatCount, setRepeatCount] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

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
      <div className="space-y-5 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Режим Интенсива
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            Спокойная сессия по кругу: новая конструкция → быстрый тест → перевод вслух. Умное повторение само поднимет нужное.
          </p>
        </div>

        <div className="card-surface rounded-2xl p-5 sm:p-6 space-y-6">
          {/* 1. Topic */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
              1. Тема тренировки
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
                    ? `План: Месяц ${currentMonth}`
                    : t === 'all'
                    ? 'Все темы (микс)'
                    : CATEGORY_INFO[t].label;

                return (
                  <button
                    key={t}
                    onClick={() => {
                      setTopic(t);
                      setCoreGroup('all');
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] ring-1 ring-[var(--accent)]/20'
                        : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          selected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {title}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                        {itemsInTopic.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px]">
                      {dueInTopic > 0 && (
                        <span className="font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-md tabular-nums">
                          Повтор: {dueInTopic}
                        </span>
                      )}
                      <span className="text-[var(--text-muted)] tabular-nums">Новых: {newInTopic}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {topic === 'core' && (
              <div className="pt-1 space-y-2">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Уточнить блок внутри «Разговорного клея»:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCoreGroup('all')}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      coreGroup === 'all'
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
              2. Длительность
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DURATIONS.map((d) => {
                const selected = durationMin === d.value;
                return (
                  <button
                    key={d.value}
                    onClick={() => setDurationMin(d.value)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] ring-1 ring-[var(--accent)]/20'
                        : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      className={`text-sm font-bold ${
                        selected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {d.label}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{d.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Smart SRS Toggle */}
          <label className="flex items-center justify-between gap-4 bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl p-4 cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  Умный порядок повторения (SRS)
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  Сначала забытые и карточки на сегодня, затем новые конструкции.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={useSRSOrder}
              onChange={(e) => setUseSRSOrder(e.target.checked)}
              className="w-4 h-4 accent-[var(--accent)] cursor-pointer shrink-0"
            />
          </label>

          {/* Start CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="text-xs text-[var(--text-muted)]">
              Цикл из 3 фраз: знакомство → выбор в контексте → перевод вслух.
            </div>
            <button
              onClick={startSession}
              className="inline-flex items-center justify-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm px-6 py-3 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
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
        <div className="card-surface rounded-2xl p-8 text-center space-y-6 animate-pop-in">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <AnimatedCheck className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Отличная сессия!
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Интервалы повторения обновлены — алгоритм сам напомнит, когда освежить фразы.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="bg-[var(--bg-muted)] rounded-xl p-3.5">
              <div className="text-xl font-bold text-[var(--text-primary)] tabular-nums">{loggedMin} мин</div>
              <div className="text-[11px] text-[var(--text-muted)]">В фокусе</div>
            </div>
            <div className="bg-[var(--bg-muted)] rounded-xl p-3.5">
              <div className="text-xl font-bold text-[var(--accent-text)] tabular-nums">
                {reviewedCount || completedCount}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">Выполнено</div>
            </div>
            <div className="bg-[var(--bg-muted)] rounded-xl p-3.5">
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {repeatCount}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">На повтор</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onStartScenario(matchingScenario)}
              className="inline-flex items-center gap-2 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Закрепить в диалоге →
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-4 py-2.5 rounded-xl cursor-pointer"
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

  const nextTask = queue[taskIdx + 1];
  const remainingSec = durationMin > 0 ? Math.max(0, durationMin * 60 - elapsedSec) : elapsedSec;
  const progressPct = durationMin > 0 ? Math.min(100, (elapsedSec / (durationMin * 60)) * 100) : 100;

  const cardState = srsMap[currentTask.item.id];
  const srsBadge = formatCardStatusBadge(cardState);
  const isSaved = isPhraseSaved(currentTask.item.pattern);

  const stageMeta: Record<DrillKind, { label: string; color: string }> = {
    study: { label: 'Шаг 1 · Новая конструкция', color: 'text-[var(--accent-text)] bg-[var(--accent-soft)]' },
    quiz: { label: 'Шаг 2 · Выбор в контексте', color: 'text-amber-700 dark:text-amber-300 bg-amber-500/15' },
    recall: { label: 'Шаг 3 · Скажи сам(а)', color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15' },
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-6">
      {/* Top Timer & Controls Bar */}
      <div className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)] bg-[var(--bg-muted)] px-3 py-1 rounded-xl tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              {formatTime(remainingSec)}
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              Готово: <strong className="text-[var(--text-primary)]">{completedCount}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {paused ? 'Продолжить' : 'Пауза'}
            </button>
            <button
              onClick={finishEarly}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-rose-400/50 px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3 h-3 fill-current" />
              Завершить
            </button>
          </div>
        </div>

        {durationMin > 0 && (
          <div className="h-1.5 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Active Drill Card */}
      <div
        key={`${taskIdx}-${currentTask.kind}`}
        className="card-surface rounded-2xl p-6 sm:p-8 space-y-6 animate-card-next"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={`text-xs font-semibold px-3 py-1 rounded-lg ${stageMeta[currentTask.kind].color}`}>
            {stageMeta[currentTask.kind].label}
          </span>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--text-muted)]">
              {CATEGORY_INFO[currentTask.item.category].shortLabel}
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              {srsBadge.label}
            </span>
            <button
              onClick={() => onSavePhrase(currentTask.item)}
              disabled={isSaved}
              className={`w-7 h-7 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title={isSaved ? 'В словаре' : 'Сохранить в словарь'}
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* STAGE 1: STUDY CONSTRUCTION */}
        {currentTask.kind === 'study' && (
          <div className="space-y-5">
            <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded-xl px-3.5 py-2.5">
              <strong className="text-[var(--text-primary)]">Ситуация:</strong>{' '}
              {currentTask.item.whenToUseRu}
            </div>

            <div className="space-y-2 py-1">
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-primary)] leading-snug tracking-tight">
                {renderPattern(currentTask.item.pattern)}
              </h2>
              <p className="text-base font-medium text-[var(--accent-text)]">
                {currentTask.item.meaningRu}
              </p>
            </div>

            <div className="bg-[var(--bg-muted)] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Прослушай и повтори вслух
                </span>
                <button
                  onClick={() => speakEnglish(currentTask.item.example, speechRate)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-85 px-2.5 py-1 rounded-lg cursor-pointer"
                >
                  <SpeakIcon text={currentTask.item.example} className="w-3.5 h-3.5" />
                  Слушать
                </button>
              </div>
              <p className="text-sm sm:text-[15px] font-medium text-[var(--text-primary)] leading-relaxed">
                {currentTask.item.example}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">{currentTask.item.exampleRu}</p>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => advanceTask()}
                className="inline-flex items-center gap-2 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                {nextTask?.kind === 'study' ? 'Следующая конструкция' : 'Перейти к практике'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: SITUATIONAL QUIZ */}
        {currentTask.kind === 'quiz' && currentTask.options && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="font-display text-2xl font-bold text-[var(--text-primary)] leading-snug">
                {currentTask.item.quizSentence}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Смысл: {currentTask.item.meaningRu}
              </p>
            </div>

            <div className="space-y-2.5">
              {currentTask.options.map((opt) => {
                const picked = quizPick === opt;
                const correct = opt === currentTask.item.quizAnswer;
                let cls =
                  'bg-[var(--bg-muted)] hover:bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-primary)]';
                if (quizPick) {
                  if (correct)
                    cls =
                      'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold animate-correct-pulse';
                  else if (picked)
                    cls = 'bg-rose-500/15 border-rose-500/50 text-rose-700 dark:text-rose-300 animate-shake';
                  else
                    cls =
                      'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)] opacity-60';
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
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-secondary)]">
                  {quizPick === currentTask.item.quizAnswer
                    ? 'Отлично, конструкция села!'
                    : `Верно: «${currentTask.item.quizAnswer}» — вернём на повтор.`}
                </span>
                <button
                  onClick={() =>
                    advanceTask(quizPick === currentTask.item.quizAnswer ? undefined : currentTask.item)
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-xl cursor-pointer shrink-0"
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
              <div className="text-xs text-[var(--text-secondary)]">
                Скажи это по-английски ({currentTask.item.whenToUseRu}):
              </div>
              <p className="font-display text-2xl font-bold text-[var(--text-primary)] leading-snug">
                «{currentTask.item.exampleRu}»
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isSpeechRecognitionSupported() && (
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`relative p-3 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-400 mic-ripple'
                      : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                placeholder="Наговори в микрофон, напиши или скажи вслух..."
                className="flex-1 bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {!recallRevealed ? (
              <button
                onClick={() => {
                  setRecallRevealed(true);
                  speakEnglish(currentTask.item.example, speechRate);
                }}
                className="w-full inline-flex items-center justify-center gap-2 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white py-3 rounded-xl cursor-pointer transition-colors"
              >
                <Eye className="w-4 h-4" />
                Проверить себя
              </button>
            ) : (
              <div className="space-y-4 animate-pop-in">
                <div className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--accent-text)]">
                      {renderPattern(currentTask.item.pattern)}
                    </span>
                    <button
                      onClick={() => speakEnglish(currentTask.item.example, speechRate)}
                      className="p-1.5 rounded-lg text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer shrink-0"
                    >
                      <SpeakIcon text={currentTask.item.example} className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm sm:text-[15px] font-medium text-[var(--text-primary)]">
                    “{currentTask.item.example}”
                  </p>
                </div>

                {/* 3-Tier SM-2 SRS Rating Buttons */}
                <div className="space-y-2">
                  <div className="text-xs text-[var(--text-muted)] text-center">
                    Насколько легко вспомнил(а)?
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'again')}
                      className="flex flex-col items-center justify-center gap-0.5 bg-[var(--bg-muted)] hover:bg-rose-500/10 border border-[var(--border-subtle)] hover:border-rose-400/50 py-2.5 px-2 rounded-xl transition-all cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400">
                        Снова
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {previewIntervalLabel(cardState, currentTask.item.id, 'again')}
                      </span>
                    </button>

                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'good')}
                      className="flex flex-col items-center justify-center gap-0.5 bg-[var(--bg-muted)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] py-2.5 px-2 rounded-xl transition-all cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[var(--accent-text)]">
                        Вспомнил
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {previewIntervalLabel(cardState, currentTask.item.id, 'good')}
                      </span>
                    </button>

                    <button
                      onClick={() => handleRecallRate(currentTask.item, 'easy')}
                      className="flex flex-col items-center justify-center gap-0.5 bg-[var(--bg-muted)] hover:bg-emerald-500/10 border border-[var(--border-subtle)] hover:border-emerald-500/50 py-2.5 px-2 rounded-xl transition-all cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        На автомате
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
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
