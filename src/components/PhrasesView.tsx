import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Category, PhraseItem, SRSCardState, SRSRating } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { CORE_GROUPS } from '../data/corePhrases';
import { formatCardStatusBadge, previewIntervalLabel } from '../services/srs';
import { speakEnglish } from '../services/speech';
import { renderPattern } from '../utils/format';
import { AnimatedCheck, SpeakIcon } from './MotionUI';

interface PhrasesViewProps {
  mode: 'cards' | 'quiz';
  speechRate: number;
  currentMonth: number;
  srsMap: Record<string, SRSCardState>;
  onRecordSRSReview: (itemId: string, rating: SRSRating) => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
  onLogSession: (minutes?: number) => void;
  initialCategory?: 'all' | 'month' | Category;
}

const TOPICS: ('month' | 'all' | Category)[] = ['month', 'all', 'core', 'science', 'life', 'work', 'content'];

const BADGE_STYLES: Record<'muted' | 'amber' | 'sage' | 'indigo', string> = {
  muted: 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  sage: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  indigo: 'bg-[var(--accent-soft)] text-[var(--accent-text)]',
};

export const PhrasesView: React.FC<PhrasesViewProps> = ({
  mode,
  speechRate,
  currentMonth,
  srsMap,
  onRecordSRSReview,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
  initialCategory = 'month',
}) => {
  const [category, setCategory] = useState<'all' | 'month' | Category>(initialCategory);
  const [coreGroup, setCoreGroup] = useState<string>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const filtered = useMemo(() => {
    if (category === 'month') {
      return CURATED_PHRASES.filter((p) => p.month === currentMonth);
    }
    const byCat =
      category === 'all' ? CURATED_PHRASES : CURATED_PHRASES.filter((p) => p.category === category);
    if (category === 'core' && coreGroup !== 'all') {
      return byCat.filter((p) => p.group === coreGroup);
    }
    return byCat;
  }, [category, coreGroup, currentMonth]);

  const safeIndex = filtered.length > 0 ? cardIndex % filtered.length : 0;
  const currentCard = filtered[safeIndex];

  const quizQuestions = useMemo(() => {
    const slice = filtered.slice(0, Math.min(6, filtered.length));
    return slice.map((item) => {
      const options = [item.quizAnswer, ...item.distractors].sort((a, b) => a.localeCompare(b));
      return { item, options };
    });
  }, [filtered]);

  const handleCategoryChange = (next: 'all' | 'month' | Category) => {
    setCategory(next);
    setCoreGroup('all');
    setCardIndex(0);
    setSelectedSlotIdx(null);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizDone(false);
  };

  const handleCoreGroupChange = (nextGroup: string) => {
    setCoreGroup(nextGroup);
    setCardIndex(0);
    setSelectedSlotIdx(null);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizDone(false);
  };

  const handleCardStep = (delta: number) => {
    setSlideDir(delta >= 0 ? 'next' : 'prev');
    setCardIndex((i) => (i + delta + filtered.length) % filtered.length);
    setSelectedSlotIdx(null);
  };

  const handleQuickRate = (rating: SRSRating) => {
    if (!currentCard) return;
    onRecordSRSReview(currentCard.id, rating);
    handleCardStep(1);
  };

  const handleQuizPick = (option: string) => {
    if (selectedOption) return;
    const current = quizQuestions[quizIndex];
    setSelectedOption(option);
    if (option === current.item.quizAnswer) {
      setScore((s) => s + 1);
      onRecordSRSReview(current.item.id, 'good');
      speakEnglish(current.item.example, speechRate);
    } else {
      onRecordSRSReview(current.item.id, 'again');
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizDone(true);
      onLogSession(2);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const restartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizDone(false);
  };

  const builtSentence =
    currentCard?.slotOptions && selectedSlotIdx !== null
      ? currentCard.pattern.replace(/\[[^\]]+\].*/, currentCard.slotOptions[selectedSlotIdx])
      : null;

  const cardState = currentCard ? srsMap[currentCard.id] : undefined;
  const srsBadge = formatCardStatusBadge(cardState);
  const isSaved = currentCard ? isPhraseSaved(currentCard.pattern) : false;

  return (
    <div className="space-y-5 pb-6">
      {/* Topic Filter Pills */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((cat) => {
            const count =
              cat === 'month'
                ? CURATED_PHRASES.filter((p) => p.month === currentMonth).length
                : cat === 'all'
                ? CURATED_PHRASES.length
                : CURATED_PHRASES.filter((p) => p.category === cat).length;
            const label =
              cat === 'month'
                ? `Месяц ${currentMonth}`
                : cat === 'all'
                ? 'Все темы'
                : CATEGORY_INFO[cat].label;
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {label} <span className={active ? 'opacity-80' : 'text-[var(--text-muted)]'}>({count})</span>
              </button>
            );
          })}
        </div>

        {/* 10 Sub-block Filter for Core Conversation */}
        {category === 'core' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              onClick={() => handleCoreGroupChange('all')}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                coreGroup === 'all'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Все 10 блоков (90)
            </button>
            {CORE_GROUPS.map((grp) => (
              <button
                key={grp}
                onClick={() => handleCoreGroupChange(grp)}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  coreGroup === grp
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty state if future month not populated yet */}
      {filtered.length === 0 && (
        <div className="max-w-2xl mx-auto card-surface rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            Конструкции для Месяца {currentMonth} появятся позже. Пока можно тренировать Месяцы 1–3 или 90 фраз «Разговорного клея».
          </p>
          <button
            onClick={() => handleCategoryChange('core')}
            className="text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-xl cursor-pointer"
          >
            Открыть «Разговорный клей (90)»
          </button>
        </div>
      )}

      {/* CARDS MODE */}
      {mode === 'cards' && currentCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div
            key={currentCard.id}
            className={`card-surface rounded-2xl p-6 sm:p-7 space-y-5 ${
              slideDir === 'next' ? 'animate-card-next' : 'animate-card-prev'
            }`}
          >
            {/* Top Meta Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2.5 py-1 rounded-lg">
                  {CATEGORY_INFO[currentCard.category].label}
                </span>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${BADGE_STYLES[srsBadge.tone]}`}>
                  {srsBadge.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                  {safeIndex + 1} / {filtered.length}
                </span>
                <button
                  onClick={() => onSavePhrase(currentCard)}
                  disabled={isSaved}
                  className={`w-8 h-8 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                  title={isSaved ? 'В словаре' : 'Сохранить в словарь'}
                >
                  {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Situation Cue */}
            <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded-xl px-3.5 py-2.5 leading-relaxed">
              <span className="font-semibold text-[var(--text-primary)]">Когда применять:</span>{' '}
              {currentCard.whenToUseRu}
            </div>

            {/* Main Construction */}
            <div className="space-y-2 py-1">
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-primary)] leading-snug tracking-tight">
                {renderPattern(currentCard.pattern)}
              </h2>
              <p className="text-base font-medium text-[var(--accent-text)]">
                {currentCard.meaningRu}
              </p>
            </div>

            {/* Interactive Slot Builder */}
            {currentCard.slotOptions && currentCard.slotOptions.length > 0 && (
              <div className="bg-[var(--bg-muted)] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Примерь в живой фразе (нажми, чтобы послушать):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {currentCard.slotOptions.map((slot, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedSlotIdx(idx);
                        const full = currentCard.pattern.replace(/\[[^\]]+\].*/, slot);
                        speakEnglish(full, speechRate);
                      }}
                      className={`text-left text-xs px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                        selectedSlotIdx === idx
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] font-semibold'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      + {slot}
                    </button>
                  ))}
                </div>
                {builtSentence && (
                  <div
                    key={builtSentence}
                    className="animate-pop-in pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <p className="text-sm text-[var(--text-primary)] font-medium">“{builtSentence}”</p>
                    <button
                      onClick={() => speakEnglish(builtSentence, speechRate)}
                      className="p-1.5 rounded-lg text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer shrink-0"
                      title="Озвучить собранную фразу"
                    >
                      <SpeakIcon text={builtSentence} className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Example + Instead-Of (Compact, High Contrast) */}
            <div className="bg-[var(--bg-muted)] rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Пример в речи
                  </div>
                  <p className="text-sm sm:text-[15px] font-medium text-[var(--text-primary)] leading-relaxed">
                    {currentCard.example}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">{currentCard.exampleRu}</p>
                </div>
                <button
                  onClick={() => speakEnglish(currentCard.example, speechRate)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-85 px-3 py-1.5 rounded-lg transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <SpeakIcon text={currentCard.example} className="w-3.5 h-3.5" />
                  Слушать
                </button>
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                <span className="text-[var(--text-muted)] font-medium">Вместо «школьного»:</span>
                <span className="text-[var(--text-secondary)] line-through decoration-[var(--text-muted)]">
                  {currentCard.insteadOf}
                </span>
              </div>
            </div>

            {/* Unified Calm SRS Rating Bar */}
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
              <div className="text-xs text-[var(--text-muted)]">
                Оцени, насколько уверенно знаешь фразу — и перейдём дальше:
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleQuickRate('again')}
                  className="flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl bg-[var(--bg-muted)] hover:bg-rose-500/10 border border-[var(--border-subtle)] hover:border-rose-400/50 transition-all cursor-pointer"
                >
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">Повторить</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {previewIntervalLabel(cardState, currentCard.id, 'again')}
                  </span>
                </button>
                <button
                  onClick={() => handleQuickRate('good')}
                  className="flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl bg-[var(--bg-muted)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[var(--accent-text)]">Помню</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {previewIntervalLabel(cardState, currentCard.id, 'good')}
                  </span>
                </button>
                <button
                  onClick={() => handleQuickRate('easy')}
                  className="flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl bg-[var(--bg-muted)] hover:bg-emerald-500/10 border border-[var(--border-subtle)] hover:border-emerald-500/50 transition-all cursor-pointer"
                >
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">На автомате</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {previewIntervalLabel(cardState, currentCard.id, 'easy')}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Clean Step Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => handleCardStep(-1)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2 rounded-xl hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </button>
            <button
              onClick={() => handleCardStep(1)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Следующая
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* QUIZ MODE */}
      {mode === 'quiz' && (
        <div className="max-w-2xl mx-auto">
          {quizDone ? (
            <div className="card-surface rounded-2xl p-8 text-center space-y-4 animate-pop-in">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <AnimatedCheck className="w-7 h-7" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                Готово! {score} из {quizQuestions.length}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                Ответы учтены в умном повторении. +2 минуты в прогресс.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={restartQuiz}
                  className="inline-flex items-center gap-2 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ещё раунд
                </button>
              </div>
            </div>
          ) : (
            quizQuestions[quizIndex] && (
              <div
                key={quizIndex}
                className="card-surface rounded-2xl p-6 sm:p-8 space-y-6 animate-card-next"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    {CATEGORY_INFO[quizQuestions[quizIndex].item.category].label}
                  </span>
                  <span className="tabular-nums font-medium">
                    Вопрос {quizIndex + 1} / {quizQuestions.length}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="font-display text-2xl sm:text-[26px] font-bold text-[var(--text-primary)] leading-snug">
                    {quizQuestions[quizIndex].item.quizSentence}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Ситуация: {quizQuestions[quizIndex].item.whenToUseRu}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {quizQuestions[quizIndex].options.map((opt) => {
                    const isPicked = selectedOption === opt;
                    const isCorrect = opt === quizQuestions[quizIndex].item.quizAnswer;

                    let style =
                      'bg-[var(--bg-muted)] hover:bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-primary)]';
                    if (selectedOption) {
                      if (isCorrect) {
                        style =
                          'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold animate-correct-pulse';
                      } else if (isPicked) {
                        style =
                          'bg-rose-500/15 border-rose-500/50 text-rose-700 dark:text-rose-300 animate-shake';
                      } else {
                        style =
                          'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)] opacity-60';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        onClick={() => handleQuizPick(opt)}
                        disabled={Boolean(selectedOption)}
                        className={`w-full text-left text-sm sm:text-[15px] border rounded-xl px-4 py-3.5 transition-all cursor-pointer ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption && (
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                    <div className="text-xs text-[var(--text-secondary)]">
                      {selectedOption === quizQuestions[quizIndex].item.quizAnswer
                        ? 'В точку! Интервал повторения продлён.'
                        : `Правильный вариант: «${quizQuestions[quizIndex].item.quizAnswer}» — вернём на повтор.`}
                    </div>
                    <button
                      onClick={handleNextQuiz}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      Дальше
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
