import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Coffee,
  Compass,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Category, PhraseItem, Scenario, TabId } from '../types';
import { CURATED_PHRASES } from '../data/phrases';
import { SCENARIOS } from '../data/scenarios';
import { speakEnglish } from '../services/speech';

interface HomeViewProps {
  todayMinutes: number;
  activePhrasesCount: number;
  vaultCount: number;
  speechRate: number;
  aiEnabled: boolean;
  onStartScenario: (scenario: Scenario) => void;
  onNavigate: (tab: TabId) => void;
  onOpenSettings: () => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
}

const CATEGORY_META: Record<Category, { label: string; desc: string; icon: React.ReactNode }> = {
  work: {
    label: 'Работа и созвоны',
    desc: 'Slack, Zoom, перенос дедлайнов',
    icon: <Briefcase className="w-4 h-4 text-[#2F5D4A]" />,
  },
  life: {
    label: 'Жизнь и поездки',
    desc: 'Кофейни, отели, живой small talk',
    icon: <Coffee className="w-4 h-4 text-[#2F5D4A]" />,
  },
  content: {
    label: 'YouTube и сериалы',
    desc: 'Фразы из видео, подкастов и статей',
    icon: <Compass className="w-4 h-4 text-[#2F5D4A]" />,
  },
};

export const HomeView: React.FC<HomeViewProps> = ({
  todayMinutes,
  activePhrasesCount,
  vaultCount,
  speechRate,
  aiEnabled,
  onStartScenario,
  onNavigate,
  onOpenSettings,
  isPhraseSaved,
  onSavePhrase,
}) => {
  // Deterministic daily pick so it feels fresh without jumping around on every render
  const dailyIndex = useMemo(() => {
    const day = Math.floor(Date.now() / 86400000);
    return day % SCENARIOS.length;
  }, []);

  const featuredScenario = SCENARIOS[dailyIndex];
  const featuredPhrase = CURATED_PHRASES[dailyIndex % CURATED_PHRASES.length];
  const saved = isPhraseSaved(featuredPhrase.phrase);

  const handleQuickStart = () => {
    const randomScenario = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
    onStartScenario(randomScenario);
  };

  return (
    <div className="space-y-8 pb-6">
      {/* Calm Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6860] bg-[#F2F0EA] px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F5D4A]" />
            Сегодня: {todayMinutes} мин • В словаре: {vaultCount} ({activePhrasesCount} в активе)
          </span>

          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-white border border-[#EAE7E1] hover:border-[#D5D0C6] px-3 py-1 rounded-full transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2F5D4A]" />
            {aiEnabled ? 'ИИ-режим включён' : 'Подключить ИИ (по желанию)'}
          </button>
        </div>

        <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1B18]">
          Никаких часовых уроков.
          <br />
          <span className="text-[#6B6860]">Просто две минуты живого английского.</span>
        </h1>
      </header>

      {/* Hero Zero-Friction Card */}
      <section className="bg-white border border-[#EAE7E1] rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(28,27,24,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-lg">
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#2F5D4A]">
              Быстрый старт • ~2 минуты
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1C1B18] tracking-tight">
              У меня есть 2 минуты
            </h2>
            <p className="text-sm sm:text-[15px] text-[#6B6860] leading-relaxed">
              Сразу откроем короткую ситуацию из работы или жизни — можно отвечать голосом, текстом или выбирать подсказку. Без оценок и духоты.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 shrink-0">
            <button
              onClick={() => onStartScenario(featuredScenario)}
              className="inline-flex items-center justify-center gap-2.5 bg-[#2F5D4A] hover:bg-[#254C3C] text-white font-medium text-sm sm:text-[15px] px-6 py-3.5 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Начать: {featuredScenario.title}
            </button>
            <button
              onClick={handleQuickStart}
              className="text-xs font-medium text-[#6B6860] hover:text-[#1C1B18] py-1 transition-colors cursor-pointer"
            >
              Или подкинь случайную ситуацию →
            </button>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          onClick={() => onNavigate('roleplay')}
          className="group text-left bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] rounded-2xl p-5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#2F5D4A] bg-[#EDF4F0] px-2.5 py-0.5 rounded-md">
              Диалоги
            </span>
            <ArrowRight className="w-4 h-4 text-[#9B968B] group-hover:text-[#1C1B18] group-hover:translate-x-0.5 transition-all" />
          </div>
          <h3 className="font-semibold text-[#1C1B18] mb-1">Спаси ситуацию</h3>
          <p className="text-xs text-[#6B6860] leading-relaxed">
            Короткие мини-ролёвки на 3–4 реплики с апгрейдом «как сказал бы носитель».
          </p>
        </button>

        <button
          onClick={() => onNavigate('phrases')}
          className="group text-left bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] rounded-2xl p-5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#7D5A1C] bg-[#FDF8EE] px-2.5 py-0.5 rounded-md">
              60 секунд
            </span>
            <ArrowRight className="w-4 h-4 text-[#9B968B] group-hover:text-[#1C1B18] group-hover:translate-x-0.5 transition-all" />
          </div>
          <h3 className="font-semibold text-[#1C1B18] mb-1">Живые фразы</h3>
          <p className="text-xs text-[#6B6860] leading-relaxed">
            Разговорные связки вместо скучных слов + быстрый квиз без зубрёжки.
          </p>
        </button>

        <button
          onClick={() => onNavigate('lab')}
          className="group text-left bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] rounded-2xl p-5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#464F73] bg-[#F0F2FA] px-2.5 py-0.5 rounded-md">
              Твой контент
            </span>
            <ArrowRight className="w-4 h-4 text-[#9B968B] group-hover:text-[#1C1B18] group-hover:translate-x-0.5 transition-all" />
          </div>
          <h3 className="font-semibold text-[#1C1B18] mb-1">Из моего контента</h3>
          <p className="text-xs text-[#6B6860] leading-relaxed">
            Вставь кусок Slack, статьи или субтитров YouTube — вытащим полезные фразы.
          </p>
        </button>
      </section>

      {/* Phrase of the Moment */}
      <section className="bg-white border border-[#EAE7E1] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#6B6860]">Фраза дня • {featuredPhrase.vibe}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => speakEnglish(`${featuredPhrase.phrase}. ${featuredPhrase.example}`, speechRate)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-[#F5F3EE] hover:bg-[#EAE7E1] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Послушать
            </button>
            <button
              onClick={() => onSavePhrase(featuredPhrase)}
              disabled={saved}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                saved
                  ? 'bg-[#EDF4F0] text-[#2F5D4A]'
                  : 'bg-[#1C1B18] hover:bg-[#33312C] text-white'
              }`}
            >
              {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              {saved ? 'В словаре' : 'Сохранить'}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-editorial text-2xl font-medium text-[#1C1B18]">
            “{featuredPhrase.phrase}”
          </div>
          <div className="text-sm font-medium text-[#2F5D4A]">{featuredPhrase.meaningRu}</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">
              Вместо учебникового
            </div>
            <div className="text-sm text-[#6B6860] line-through decoration-[#CFCAC0]">
              {featuredPhrase.insteadOf}
            </div>
          </div>
          <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">В реальной речи</div>
            <div className="text-sm text-[#1C1B18]">{featuredPhrase.example}</div>
            <div className="text-xs text-[#6B6860] mt-1">{featuredPhrase.exampleRu}</div>
          </div>
        </div>
      </section>

      {/* Scenarios by Topic */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1C1B18]">Выбрать по настроению</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['work', 'life', 'content'] as Category[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const firstScenario = SCENARIOS.find((s) => s.category === cat);
            return (
              <button
                key={cat}
                onClick={() => (firstScenario ? onStartScenario(firstScenario) : onNavigate('roleplay'))}
                className="flex items-start gap-3 text-left bg-[#F5F3EE]/70 hover:bg-white border border-transparent hover:border-[#EAE7E1] rounded-xl p-4 transition-all cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-[#EAE7E1] flex items-center justify-center shrink-0 mt-0.5">
                  {meta.icon}
                </div>
                <div>
                  <div className="text-sm font-medium text-[#1C1B18]">{meta.label}</div>
                  <div className="text-xs text-[#6B6860] mt-0.5">{meta.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
