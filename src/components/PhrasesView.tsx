import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { Category, PhraseItem, SRSCardState, SRSRating } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { CORE_GROUPS } from '../data/corePhrases';
import { formatCardStatusBadge, previewIntervalLabel } from '../services/srs';
import { speakEnglish } from '../services/speech';

interface PhrasesViewProps {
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
  muted: 'bg-[#F5F3EE] text-[#6B6860]',
  amber: 'bg-[#FDF8EE] text-[#7D5A1C] border border-[#EFE2C6]',
  sage: 'bg-[#EDF4F0] text-[#2F5D4A]',
  indigo: 'bg-[#EEF1FA] text-[#3B4B7C]',
};

function renderPatternWithSlots(pattern: string) {
  const parts = pattern.split(/(\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span
          key={i}
          className="inline-block bg-[#EDF4F0] text-[#2F5D4A] border border-[#CFE3D8] font-sans text-sm sm:text-base font-medium px-2 py-0.5 rounded-lg mx-0.5 align-baseline"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export const PhrasesView: React.FC<PhrasesViewProps> = ({
  speechRate,
  currentMonth,
  srsMap,
  onRecordSRSReview,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
  initialCategory = 'month',
}) => {
  const [mode, setMode] = useState<'cards' | 'quiz'>('cards');
  const [category, setCategory] = useState<'all' | 'month' | Category>(initialCategory);
  const [coreGroup, setCoreGroup] = useState<string>('all');
  const [cardIndex, setCardIndex] = useState(0);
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

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-[#1C1B18]">Готовые конструкции</h1>
          <p className="text-sm text-[#6B6860] mt-1">
            Не одиночные слова, а рабочие шаблоны, которые можно сразу вставить в доклад, созвон или живой разговор.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex bg-[#F2F0EA] p-1 rounded-xl self-start">
          <button
            onClick={() => setMode('cards')}
            className={`text-xs font-medium px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              mode === 'cards' ? 'bg-white text-[#1C1B18] shadow-xs' : 'text-[#6B6860] hover:text-[#1C1B18]'
            }`}
          >
            Конструктор
          </button>
          <button
            onClick={() => {
              setMode('quiz');
              restartQuiz();
            }}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              mode === 'quiz' ? 'bg-white text-[#1C1B18] shadow-xs' : 'text-[#6B6860] hover:text-[#1C1B18]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-[#2F5D4A]" />
            Быстрый тест
          </button>
        </div>
      </div>

      {/* Topic Filter Pills */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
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
            return (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`text-xs font-medium px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#1C1B18] text-white'
                    : 'bg-white border border-[#EAE7E1] text-[#6B6860] hover:text-[#1C1B18]'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* 10 Sub-block Filter for Core Conversation */}
        {category === 'core' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              onClick={() => handleCoreGroupChange('all')}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                coreGroup === 'all'
                  ? 'bg-[#2F5D4A] text-white'
                  : 'bg-[#F2F0EA] text-[#5A574F] hover:text-[#1C1B18]'
              }`}
            >
              Все 10 блоков (90)
            </button>
            {CORE_GROUPS.map((grp) => (
              <button
                key={grp}
                onClick={() => handleCoreGroupChange(grp)}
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
        )}
      </div>

      {/* Empty state if future month not populated yet */}
      {filtered.length === 0 && (
        <div className="max-w-2xl mx-auto bg-white border border-[#EAE7E1] rounded-3xl p-8 text-center space-y-3">
          <p className="text-sm text-[#6B6860]">
            Конструкции для Месяца {currentMonth} будут добавлены в Спринте 2. Пока можно тренировать Месяцы 1–3 или 90 фраз «Разговорного клея».
          </p>
          <button
            onClick={() => handleCategoryChange('core')}
            className="text-xs font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-4 py-2 rounded-xl cursor-pointer"
          >
            Открыть «Разговорный клей (90)»
          </button>
        </div>
      )}

      {/* CARDS / CONSTRUCTOR MODE */}
      {mode === 'cards' && currentCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 shadow-[0_2px_16px_rgba(28,27,24,0.03)] space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#6B6860]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-medium px-2.5 py-1 rounded-md ${CATEGORY_INFO[currentCard.category].badgeClass}`}>
                  {CATEGORY_INFO[currentCard.category].label}
                </span>
                <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${BADGE_STYLES[srsBadge.tone]}`}>
                  {srsBadge.label}
                </span>
              </div>
              <span>
                {safeIndex + 1} / {filtered.length}
              </span>
            </div>

            {/* Situation Cue */}
            <div className="text-xs font-medium text-[#6B6860] bg-[#FAF9F6] border border-[#EFECE6] rounded-xl px-3.5 py-2.5">
              <span className="text-[#1C1B18] font-semibold">Когда применять:</span> {currentCard.whenToUseRu}
            </div>

            {/* Reusable Construction Formula */}
            <div className="space-y-2 py-1">
              <div className="text-[11px] uppercase tracking-wider text-[#9B968B]">
                Рабочая конструкция
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1C1B18] leading-snug">
                {renderPatternWithSlots(currentCard.pattern)}
              </h2>
              <p className="text-sm sm:text-[15px] font-medium text-[#2F5D4A]">{currentCard.meaningRu}</p>
            </div>

            {/* Interactive Slot Builder */}
            {currentCard.slotOptions && currentCard.slotOptions.length > 0 && (
              <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#1C1B18]">
                  <Sparkles className="w-3.5 h-3.5 text-[#2F5D4A]" />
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
                      className={`text-left text-xs px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        selectedSlotIdx === idx
                          ? 'bg-[#EDF4F0] border-[#2F5D4A] text-[#1F4233] font-medium'
                          : 'bg-white border-[#E5E1D8] text-[#5A574F] hover:border-[#2F5D4A]/40'
                      }`}
                    >
                      + {slot}
                    </button>
                  ))}
                </div>
                {builtSentence && (
                  <div className="pt-2 border-t border-[#EAE7E1] flex items-center justify-between gap-2">
                    <p className="text-sm text-[#1C1B18] font-medium">“{builtSentence}”</p>
                    <button
                      onClick={() => speakEnglish(builtSentence, speechRate)}
                      className="p-1.5 rounded-lg text-[#2F5D4A] hover:bg-[#EDF4F0] cursor-pointer shrink-0"
                      title="Озвучить собранную фразу"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Contrast & Example */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">
                  Вместо «школьного»
                </div>
                <div className="text-sm text-[#6B6860] line-through decoration-[#CFCAC0]">
                  {currentCard.insteadOf}
                </div>
              </div>

              <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#9B968B]">
                    Готовый пример
                  </span>
                  <button
                    onClick={() => speakEnglish(currentCard.example, speechRate)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2F5D4A] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Слушать
                  </button>
                </div>
                <p className="text-sm text-[#1C1B18] leading-relaxed">{currentCard.example}</p>
                <p className="text-xs text-[#6B6860]">{currentCard.exampleRu}</p>
              </div>
            </div>

            {/* Quick SRS Mark Bar */}
            <div className="pt-2 border-t border-[#F2F0EA] space-y-2">
              <div className="text-[11px] text-[#7D786E]">
                Отметить для умного повторения (и перейти к следующей):
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleQuickRate('again')}
                  className="text-xs font-medium bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200 text-rose-900 py-2 rounded-xl cursor-pointer"
                >
                  Повторить ({previewIntervalLabel(cardState, currentCard.id, 'again')})
                </button>
                <button
                  onClick={() => handleQuickRate('good')}
                  className="text-xs font-medium bg-[#EDF4F0] hover:bg-[#DFECE4] border border-[#C6DFD1] text-[#1F4233] py-2 rounded-xl cursor-pointer"
                >
                  Помню ({previewIntervalLabel(cardState, currentCard.id, 'good')})
                </button>
                <button
                  onClick={() => handleQuickRate('easy')}
                  className="text-xs font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white py-2 rounded-xl cursor-pointer"
                >
                  На автомате ({previewIntervalLabel(cardState, currentCard.id, 'easy')})
                </button>
              </div>
            </div>

            {/* Card Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => speakEnglish(currentCard.example, speechRate)}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1B18] bg-[#F5F3EE] hover:bg-[#EAE7E1] px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#2F5D4A]" />
                Послушать пример
              </button>

              <button
                onClick={() => onSavePhrase(currentCard)}
                disabled={isPhraseSaved(currentCard.pattern)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors cursor-pointer ${
                  isPhraseSaved(currentCard.pattern)
                    ? 'bg-[#EDF4F0] text-[#2F5D4A]'
                    : 'bg-[#1C1B18] hover:bg-[#33312C] text-white'
                }`}
              >
                {isPhraseSaved(currentCard.pattern) ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" /> В моём словаре
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" /> Забрать в словарь
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => handleCardStep(-1)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6860] hover:text-[#1C1B18] px-3 py-2 rounded-xl hover:bg-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </button>
            <button
              onClick={() => handleCardStep(1)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B18] bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Следующая конструкция
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* QUIZ MODE */}
      {mode === 'quiz' && (
        <div className="max-w-2xl mx-auto">
          {quizDone ? (
            <div className="bg-white border border-[#EAE7E1] rounded-3xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EDF4F0] text-[#2F5D4A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-editorial text-3xl font-medium text-[#1C1B18]">
                Готово! {score} из {quizQuestions.length}
              </h2>
              <p className="text-sm text-[#6B6860] max-w-md mx-auto">
                Ответы учтены в алгоритме умного повторения. +2 минуты в твой прогресс.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={restartQuiz}
                  className="inline-flex items-center gap-2 text-sm font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ещё раунд
                </button>
                <button
                  onClick={() => setMode('cards')}
                  className="text-sm font-medium text-[#6B6860] hover:text-[#1C1B18] px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  К конструктору
                </button>
              </div>
            </div>
          ) : (
            quizQuestions[quizIndex] && (
              <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between text-xs text-[#6B6860]">
                  <span>{CATEGORY_INFO[quizQuestions[quizIndex].item.category].label}</span>
                  <span>
                    Вопрос {quizIndex + 1} / {quizQuestions.length}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="font-editorial text-2xl sm:text-[26px] text-[#1C1B18] leading-snug">
                    {quizQuestions[quizIndex].item.quizSentence}
                  </p>
                  <p className="text-xs text-[#6B6860]">
                    Ситуация: {quizQuestions[quizIndex].item.whenToUseRu}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {quizQuestions[quizIndex].options.map((opt) => {
                    const isPicked = selectedOption === opt;
                    const isCorrect = opt === quizQuestions[quizIndex].item.quizAnswer;

                    let style = 'bg-[#FAF9F6] hover:bg-[#F2F0EA] border-[#E8E4DC] text-[#1C1B18]';
                    if (selectedOption) {
                      if (isCorrect) {
                        style = 'bg-[#EDF4F0] border-[#2F5D4A] text-[#1F4233] font-medium';
                      } else if (isPicked) {
                        style = 'bg-rose-50 border-rose-300 text-rose-800';
                      } else {
                        style = 'bg-[#FAF9F6] border-[#EFECE6] text-[#9B968B]';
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
                  <div className="flex items-center justify-between pt-2 border-t border-[#F2F0EA]">
                    <div className="text-xs text-[#6B6860]">
                      {selectedOption === quizQuestions[quizIndex].item.quizAnswer
                        ? 'В точку! SRS продлил интервал повторения.'
                        : `Правильный вариант: «${quizQuestions[quizIndex].item.quizAnswer}» — вернём на повтор.`}
                    </div>
                    <button
                      onClick={handleNextQuiz}
                      className="inline-flex items-center gap-1.5 text-sm font-medium bg-[#1C1B18] hover:bg-[#33312C] text-white px-4 py-2 rounded-xl cursor-pointer"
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
