import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  RotateCcw,
  Volume2,
  Zap,
} from 'lucide-react';
import { Category, PhraseItem } from '../types';
import { CURATED_PHRASES } from '../data/phrases';
import { speakEnglish } from '../services/speech';

interface PhrasesViewProps {
  speechRate: number;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
  onLogSession: (minutes?: number) => void;
}

const CAT_LABELS: Record<'all' | Category, string> = {
  all: 'Все',
  work: 'Работа',
  life: 'Жизнь',
  content: 'YouTube и сериалы',
};

export const PhrasesView: React.FC<PhrasesViewProps> = ({
  speechRate,
  isPhraseSaved,
  onSavePhrase,
  onLogSession,
}) => {
  const [mode, setMode] = useState<'cards' | 'quiz'>('cards');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [cardIndex, setCardIndex] = useState(0);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const filtered = useMemo(
    () => (category === 'all' ? CURATED_PHRASES : CURATED_PHRASES.filter((p) => p.category === category)),
    [category]
  );

  const safeIndex = cardIndex % filtered.length;
  const currentCard = filtered[safeIndex];

  // Build 5-question quiz from filtered phrases
  const quizQuestions = useMemo(() => {
    const slice = filtered.slice(0, Math.min(5, filtered.length));
    return slice.map((item) => {
      const options = [item.quizAnswer, ...item.distractors].sort((a, b) => a.localeCompare(b));
      return { item, options };
    });
  }, [filtered]);

  const handleCategoryChange = (next: 'all' | Category) => {
    setCategory(next);
    setCardIndex(0);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizDone(false);
  };

  const handleQuizPick = (option: string) => {
    if (selectedOption) return;
    const current = quizQuestions[quizIndex];
    setSelectedOption(option);
    if (option === current.item.quizAnswer) {
      setScore((s) => s + 1);
      speakEnglish(current.item.phrase, speechRate);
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

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-[#1C1B18]">Живые фразы</h1>
          <p className="text-sm text-[#6B6860] mt-1">
            Учим готовые связки из реальной речи, а не скучные одиночные слова.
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
            Карточки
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
            60-сек квиз
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'work', 'life', 'content'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryChange(cat)}
            className={`text-xs font-medium px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
              category === cat
                ? 'bg-[#1C1B18] text-white'
                : 'bg-white border border-[#EAE7E1] text-[#6B6860] hover:text-[#1C1B18]'
            }`}
          >
            {CAT_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* CARDS MODE */}
      {mode === 'cards' && currentCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 shadow-[0_2px_16px_rgba(28,27,24,0.03)] space-y-6">
            <div className="flex items-center justify-between text-xs text-[#6B6860]">
              <span className="font-medium text-[#2F5D4A] bg-[#EDF4F0] px-2.5 py-1 rounded-md">
                {currentCard.vibe}
              </span>
              <span>
                {safeIndex + 1} / {filtered.length}
              </span>
            </div>

            <div className="space-y-2 py-2">
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1B18] leading-tight">
                {currentCard.phrase}
              </h2>
              <p className="text-base font-medium text-[#2F5D4A]">{currentCard.meaningRu}</p>
            </div>

            <div className="space-y-3">
              <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">
                  Вместо «школьного»
                </div>
                <div className="text-sm text-[#6B6860] line-through decoration-[#CFCAC0]">
                  {currentCard.insteadOf}
                </div>
              </div>

              <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#9B968B]">
                    Как звучит в жизни
                  </span>
                  <button
                    onClick={() => speakEnglish(currentCard.example, speechRate)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2F5D4A] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Пример
                  </button>
                </div>
                <p className="text-sm sm:text-[15px] text-[#1C1B18] leading-relaxed">
                  {currentCard.example}
                </p>
                <p className="text-xs text-[#6B6860]">{currentCard.exampleRu}</p>
              </div>
            </div>

            {/* Card Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => speakEnglish(currentCard.phrase, speechRate)}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#1C1B18] bg-[#F5F3EE] hover:bg-[#EAE7E1] px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#2F5D4A]" />
                Послушать
              </button>

              <button
                onClick={() => onSavePhrase(currentCard)}
                disabled={isPhraseSaved(currentCard.phrase)}
                className={`inline-flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-xl transition-colors cursor-pointer ${
                  isPhraseSaved(currentCard.phrase)
                    ? 'bg-[#EDF4F0] text-[#2F5D4A]'
                    : 'bg-[#2F5D4A] hover:bg-[#254C3C] text-white'
                }`}
              >
                {isPhraseSaved(currentCard.phrase) ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" /> В моём словаре
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" /> Хочу использовать
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCardIndex((i) => (i - 1 + filtered.length) % filtered.length)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6860] hover:text-[#1C1B18] px-3 py-2 rounded-xl hover:bg-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </button>
            <button
              onClick={() => setCardIndex((i) => (i + 1) % filtered.length)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B18] bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] px-4 py-2 rounded-xl transition-colors cursor-pointer"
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
            <div className="bg-white border border-[#EAE7E1] rounded-3xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EDF4F0] text-[#2F5D4A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-editorial text-3xl font-medium text-[#1C1B18]">
                Готово! {score} из {quizQuestions.length}
              </h2>
              <p className="text-sm text-[#6B6860] max-w-md mx-auto">
                Даже 1 минута такого мини-квиза закрепляет фразы в памяти лучше, чем час зубрёжки списков. +2 минуты в твой спокойный прогресс.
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
                  К карточкам
                </button>
              </div>
            </div>
          ) : (
            quizQuestions[quizIndex] && (
              <div className="bg-white border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between text-xs text-[#6B6860]">
                  <span>Вставь естественную фразу</span>
                  <span>
                    Вопрос {quizIndex + 1} / {quizQuestions.length}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="font-editorial text-2xl sm:text-[26px] text-[#1C1B18] leading-snug">
                    {quizQuestions[quizIndex].item.quizSentence}
                  </p>
                  <p className="text-xs text-[#6B6860]">
                    Подсказка по смыслу: {quizQuestions[quizIndex].item.meaningRu}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {quizQuestions[quizIndex].options.map((opt) => {
                    const isPicked = selectedOption === opt;
                    const isCorrect = opt === quizQuestions[quizIndex].item.quizAnswer;

                    let style =
                      'bg-[#FAF9F6] hover:bg-[#F2F0EA] border-[#E8E4DC] text-[#1C1B18]';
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
                        ? 'В точку! Именно так говорят носители.'
                        : `Правильный вариант: «${quizQuestions[quizIndex].item.quizAnswer}»`}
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
