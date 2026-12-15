import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Brain,
  Briefcase,
  Coffee,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Category, PhraseItem, Scenario, TabId } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { SCENARIOS } from '../data/scenarios';
import { speakEnglish } from '../services/speech';

interface HomeViewProps {
  todayMinutes: number;
  activePhrasesCount: number;
  vaultCount: number;
  srsStats: {
    due: number;
    learning: number;
    mastered: number;
    unseen: number;
    total: number;
  };
  speechRate: number;
  aiEnabled: boolean;
  onStartScenario: (scenario: Scenario) => void;
  onOpenTopic: (category: Category) => void;
  onNavigate: (tab: TabId) => void;
  onOpenSettings: () => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
}

const TOPIC_ICONS: Record<Category, React.ReactNode> = {
  core: <Layers className="w-4 h-4 text-[#1F4233]" />,
  science: <GraduationCap className="w-4 h-4 text-[#3B4B7C]" />,
  life: <Coffee className="w-4 h-4 text-[#7D5A1C]" />,
  work: <Briefcase className="w-4 h-4 text-[#2F5D4A]" />,
  content: <Compass className="w-4 h-4 text-[#6A456D]" />,
};

export const HomeView: React.FC<HomeViewProps> = ({
  todayMinutes,
  activePhrasesCount,
  vaultCount,
  srsStats,
  speechRate,
  aiEnabled,
  onStartScenario,
  onOpenTopic,
  onNavigate,
  onOpenSettings,
  isPhraseSaved,
  onSavePhrase,
}) => {
  const dailyIndex = useMemo(() => {
    const day = Math.floor(Date.now() / 86400000);
    return day % SCENARIOS.length;
  }, []);

  const featuredScenario = SCENARIOS[dailyIndex];
  const featuredPhrase = CURATED_PHRASES[dailyIndex % CURATED_PHRASES.length];
  const saved = isPhraseSaved(featuredPhrase.pattern);

  const handleQuickStart = () => {
    const randomScenario = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
    onStartScenario(randomScenario);
  };

  const masteredPct = (srsStats.mastered / Math.max(1, srsStats.total)) * 100;
  const learningPct = (srsStats.learning / Math.max(1, srsStats.total)) * 100;
  const duePct = (srsStats.due / Math.max(1, srsStats.total)) * 100;

  return (
    <div className="space-y-7 pb-6">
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
          Хоть 2 минуты, хоть полчаса.
          <br />
          <span className="text-[#6B6860]">Готовые конструкции для реальной жизни и науки.</span>
        </h1>
      </header>

      {/* Smart Spaced Repetition Status Bar */}
      <section className="bg-white border border-[#EAE7E1] rounded-2xl p-5 shadow-[0_2px_12px_rgba(28,27,24,0.02)] space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EDF4F0] text-[#2F5D4A] flex items-center justify-center shrink-0">
              <Brain className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#1C1B18]">
                {srsStats.due > 0
                  ? `Умное повторение: пора освежить ${srsStats.due} констр.`
                  : 'Умное повторение: на сегодня долгов нет'}
              </div>
              <div className="text-xs text-[#6B6860]">
                На автомате: {srsStats.mastered} • Закрепляю: {srsStats.learning} • Новых: {srsStats.unseen}
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('grind')}
            className={`inline-flex items-center justify-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
              srsStats.due > 0
                ? 'bg-[#2F5D4A] hover:bg-[#254C3C] text-white'
                : 'bg-[#F5F3EE] hover:bg-[#EAE7E1] text-[#1C1B18]'
            }`}
          >
            {srsStats.due > 0 ? 'Повторить сейчас' : 'Взять новые'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Memory Progress Bar */}
        <div className="h-2 bg-[#F2F0EA] rounded-full overflow-hidden flex">
          {masteredPct > 0 && (
            <div className="bg-[#2F5D4A] h-full transition-all" style={{ width: `${masteredPct}%` }} />
          )}
          {learningPct > 0 && (
            <div className="bg-[#7AA692] h-full transition-all" style={{ width: `${learningPct}%` }} />
          )}
          {duePct > 0 && (
            <div className="bg-[#D9A74A] h-full transition-all" style={{ width: `${duePct}%` }} />
          )}
        </div>
      </section>

      {/* Dual Hero: Quick 2-Min Start + Deep Grind Mode */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#EAE7E1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(28,27,24,0.03)] flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="text-xs font-medium uppercase tracking-wider text-[#2F5D4A]">
              Нет сил • ~2 минуты
            </div>
            <h2 className="text-xl font-semibold text-[#1C1B18] tracking-tight">
              У меня есть 2 минуты
            </h2>
            <p className="text-sm text-[#6B6860] leading-relaxed">
              Сразу залетаем в короткий живой диалог — отвечаешь голосом или текстом и получаешь апгрейд от носителя.
            </p>
          </div>
          <div className="space-y-2">
            <button
              onClick={() => onStartScenario(featuredScenario)}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2F5D4A] hover:bg-[#254C3C] text-white font-medium text-sm px-5 py-3 rounded-xl transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {featuredScenario.title}
            </button>
            <button
              onClick={handleQuickStart}
              className="w-full text-xs font-medium text-[#6B6860] hover:text-[#1C1B18] py-1 transition-colors cursor-pointer"
            >
              Случайная ситуация →
            </button>
          </div>
        </div>

        <div className="bg-[#1C1B18] text-white rounded-2xl p-6 shadow-[0_2px_12px_rgba(28,27,24,0.08)] flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#A8D5BE]">
              <Flame className="w-3.5 h-3.5" />
              Есть настрой • 10–30 мин / Безлимит
            </div>
            <h2 className="text-xl font-semibold tracking-tight">Режим Интенсива</h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Длительная прокачка с умным повторением: конструкции → тест → перевод вслух с микрофоном по кругу, пока не устанешь.
            </p>
          </div>
          <button
            onClick={() => onNavigate('grind')}
            className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F2F0EA] text-[#1C1B18] font-medium text-sm px-5 py-3 rounded-xl transition-all cursor-pointer"
          >
            Запустить длительную сессию
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Topics Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1C1B18]">Разделы с готовыми конструкциями</h3>
          <button
            onClick={() => onNavigate('phrases')}
            className="text-xs font-medium text-[#2F5D4A] hover:underline cursor-pointer"
          >
            Все конструкции →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['core', 'science', 'life', 'work', 'content'] as Category[]).map((cat) => {
            const info = CATEGORY_INFO[cat];
            const count = CURATED_PHRASES.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => onOpenTopic(cat)}
                className="group flex items-start gap-3.5 text-left bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] rounded-2xl p-4.5 transition-all cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#EAE7E1] flex items-center justify-center shrink-0 mt-0.5">
                  {TOPIC_ICONS[cat]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C1B18] group-hover:text-[#2F5D4A] transition-colors">
                      {info.label}
                    </span>
                    <span className="text-[11px] text-[#7D786E]">{count} шаблонов</span>
                  </div>
                  <div className="text-xs text-[#6B6860] mt-1 leading-relaxed">
                    {info.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Construction */}
      <section className="bg-white border border-[#EAE7E1] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs font-medium text-[#6B6860]">
            Конструкция дня • {CATEGORY_INFO[featuredPhrase.category].label}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => speakEnglish(featuredPhrase.example, speechRate)}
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
            {featuredPhrase.pattern}
          </div>
          <div className="text-sm font-medium text-[#2F5D4A]">{featuredPhrase.meaningRu}</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">
              Когда применять
            </div>
            <div className="text-sm text-[#1C1B18]">{featuredPhrase.whenToUseRu}</div>
          </div>
          <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9B968B] mb-1">Пример в речи</div>
            <div className="text-sm text-[#1C1B18]">{featuredPhrase.example}</div>
            <div className="text-xs text-[#6B6860] mt-1">{featuredPhrase.exampleRu}</div>
          </div>
        </div>
      </section>
    </div>
  );
};
