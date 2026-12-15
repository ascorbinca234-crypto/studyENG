import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  MessageSquare,
  Play,
} from 'lucide-react';
import { Category, PhraseItem, RoadmapProgress, Scenario, SRSCardState } from '../types';
import { CATEGORY_INFO, CURATED_PHRASES } from '../data/phrases';
import { SCENARIOS } from '../data/scenarios';
import { getMonthPlan } from '../data/roadmap';
import { speakEnglish } from '../services/speech';
import { pluralizeRu, renderPattern } from '../utils/format';
import { SpeakIcon } from './MotionUI';

interface HomeViewProps {
  todayMinutes: number;
  weeklyMinutes: number;
  activePhrasesCount: number;
  vaultCount: number;
  srsMap: Record<string, SRSCardState>;
  srsStats: {
    due: number;
    learning: number;
    mastered: number;
    unseen: number;
    total: number;
  };
  roadmap: RoadmapProgress;
  onSetCurrentMonth: (month: number) => void;
  onToggleCheckpoint: (month: number) => void;
  onOpenMonthGrind: (minutes?: number, topic?: 'month' | 'all' | Category) => void;
  onOpenMonthRoleplay: () => void;
  speechRate: number;
  onStartScenario: (scenario: Scenario) => void;
  onOpenTopic: (category: Category | 'all' | 'month') => void;
  onOpenLab: () => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSavePhrase: (p: PhraseItem) => void;
}

const TOPIC_ICONS: Record<Category, React.ReactNode> = {
  core: <Layers className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />,
  science: <GraduationCap className="w-4 h-4 text-sky-500 dark:text-sky-400" />,
  life: <Coffee className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
  work: <Briefcase className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />,
  content: <Compass className="w-4 h-4 text-violet-500 dark:text-violet-400" />,
};

export const HomeView: React.FC<HomeViewProps> = ({
  todayMinutes,
  weeklyMinutes,
  activePhrasesCount,
  vaultCount,
  srsMap,
  srsStats,
  roadmap,
  onSetCurrentMonth,
  onToggleCheckpoint,
  onOpenMonthGrind,
  onOpenMonthRoleplay,
  speechRate,
  onStartScenario,
  onOpenTopic,
  onOpenLab,
  isPhraseSaved,
  onSavePhrase,
}) => {
  const [tasksOpen, setTasksOpen] = useState(false);
  const [quickMinutes, setQuickMinutes] = useState<number>(15);

  const monthPlan = getMonthPlan(roadmap.currentMonth);
  const monthScenariosReady = SCENARIOS.filter((s) => s.month === monthPlan.month);
  const monthLearnedCount = monthPlan.phraseIds.filter(
    (id) => (srsMap[id]?.reps ?? 0) >= 1
  ).length;
  const isCheckpointDone = roadmap.completedCheckpoints.includes(monthPlan.month);
  const weeklyPct = Math.min(
    100,
    Math.round((weeklyMinutes / Math.max(1, monthPlan.weeklyGoalMinutes)) * 100)
  );
  const phrasesPct = Math.min(
    100,
    Math.round((monthLearnedCount / Math.max(1, monthPlan.phraseIds.length)) * 100)
  );

  const dailyIndex = useMemo(() => {
    const day = Math.floor(Date.now() / 86400000);
    return day % SCENARIOS.length;
  }, []);

  const featuredScenario = SCENARIOS[dailyIndex];
  const featuredPhrase = CURATED_PHRASES[dailyIndex % CURATED_PHRASES.length];
  const saved = isPhraseSaved(featuredPhrase.pattern);

  const handleRandomScenario = () => {
    const randomScenario = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
    onStartScenario(randomScenario);
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Compact Header & Today's Summary */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Тренировка на сегодня
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Спокойный ритм: выбери время и начни с готовых конструкций.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2 rounded-xl self-start sm:self-auto tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Сегодня: <strong className="text-[var(--text-primary)]">{todayMinutes} мин</strong>
          </span>
          <span className="text-[var(--border-strong)]">•</span>
          <span>
            В активе: <strong className="text-[var(--text-primary)]">{activePhrasesCount}</strong> / {vaultCount}
          </span>
        </div>
      </header>

      {/* Primary Focus Card: Month Plan + Launch Session */}
      <section className="card-surface rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] px-2.5 py-0.5 rounded-md">
                <Calendar className="w-3 h-3" />
                Месяц {monthPlan.month} из 12
              </span>
              <span className="text-[11px] font-medium text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded-md">
                Цель {monthPlan.levelTarget}
              </span>
              {srsStats.due > 0 && (
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md tabular-nums">
                  К повторению: {srsStats.due}
                </span>
              )}
              {isCheckpointDone && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Закрыт
                </span>
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
              {monthPlan.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {monthPlan.subtitle}
            </p>
          </div>

          {/* Month Switcher */}
          <div className="inline-flex items-center gap-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-1 shrink-0">
            <button
              onClick={() => onSetCurrentMonth(monthPlan.month - 1)}
              disabled={monthPlan.month <= 1}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-35 cursor-pointer transition-colors"
              title="Предыдущий месяц"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={monthPlan.month}
              onChange={(e) => onSetCurrentMonth(Number(e.target.value))}
              aria-label="Выбрать месяц программы"
              className="bg-transparent text-xs font-semibold text-[var(--text-primary)] px-1.5 py-1 focus:outline-none cursor-pointer"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  Месяц {m}
                </option>
              ))}
            </select>
            <button
              onClick={() => onSetCurrentMonth(monthPlan.month + 1)}
              disabled={monthPlan.month >= 12}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-35 cursor-pointer transition-colors"
              title="Следующий месяц"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Progress Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-[var(--bg-muted)] rounded-xl px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Конструкции месяца</span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {monthLearnedCount} / {monthPlan.phraseIds.length}
              </span>
            </div>
            <div className="h-1.5 bg-[var(--border-subtle)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all"
                style={{ width: `${phrasesPct}%` }}
              />
            </div>
          </div>

          <div className="bg-[var(--bg-muted)] rounded-xl px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Время за 7 дней</span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {weeklyMinutes} / {monthPlan.weeklyGoalMinutes} мин
              </span>
            </div>
            <div className="h-1.5 bg-[var(--border-subtle)] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Unified Action Row: Duration + Single Primary CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center bg-[var(--bg-subtle)] p-1 rounded-xl">
              {[10, 15, 30].map((min) => (
                <button
                  key={min}
                  onClick={() => setQuickMinutes(min)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer tabular-nums whitespace-nowrap ${
                    quickMinutes === min
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {min} мин
                </button>
              ))}
            </div>

            <button
              onClick={() => onOpenMonthGrind(quickMinutes, 'month')}
              className="inline-flex items-center justify-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              {srsStats.due > 0 ? `Повторить и учить (${srsStats.due})` : 'Начать тренировку'}
            </button>
          </div>

          <button
            onClick={() => setTasksOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] py-1 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            План недели и чекпоинт
            {tasksOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Collapsible Weekly Tasks & Checkpoint */}
        <div className="disclosure-grid" data-open={tasksOpen}>
          <div className="disclosure-inner">
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3 text-xs">
              <div className="bg-[var(--bg-muted)] rounded-xl p-3.5 text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Фокус грамматики:</strong>{' '}
                {monthPlan.grammarFocusRu}
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-[var(--text-primary)]">
                  Задания по неделям:
                </div>
                <ul className="space-y-1 text-[var(--text-secondary)] list-disc pl-4">
                  {monthPlan.labTasksRu.map((task, idx) => (
                    <li key={idx}>{task}</li>
                  ))}
                </ul>
              </div>

              <div className="text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Живая практика:</strong>{' '}
                {monthPlan.livePracticeTaskRu}
              </div>

              <label className="flex items-start gap-2.5 bg-[var(--accent-soft)] border border-[var(--accent-border)] rounded-xl p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCheckpointDone}
                  onChange={() => onToggleCheckpoint(monthPlan.month)}
                  className="w-4 h-4 mt-0.5 accent-[var(--accent)] cursor-pointer shrink-0"
                />
                <span className="text-[var(--text-primary)] leading-relaxed">
                  <strong>Чекпоинт месяца {monthPlan.month}:</strong> {monthPlan.checkpointRu}
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Row: 2-Min Dialogue + Construction of the Day */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Quick 2-Min Dialogue */}
        <div className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <MessageSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
                Быстрый диалог · ~2 мин
              </span>
              <button
                onClick={onOpenMonthRoleplay}
                className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer whitespace-nowrap"
              >
                Все ({monthScenariosReady.length}) →
              </button>
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {featuredScenario.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {featuredScenario.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => onStartScenario(featuredScenario)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Начать диалог
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRandomScenario}
              className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-3 py-2.5 rounded-xl hover:bg-[var(--bg-muted)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Случайный
            </button>
          </div>
        </div>

        {/* Construction of the Day */}
        <div className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                Фраза дня · {CATEGORY_INFO[featuredPhrase.category].label}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => speakEnglish(featuredPhrase.example, speechRate)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                  title="Послушать пример"
                >
                  <SpeakIcon text={featuredPhrase.example} className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onSavePhrase(featuredPhrase)}
                  disabled={saved}
                  className={`w-8 h-8 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    saved
                      ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                  title={saved ? 'Уже в словаре' : 'Сохранить в словарь'}
                >
                  {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="font-display text-lg font-bold text-[var(--text-primary)] leading-snug">
              {renderPattern(featuredPhrase.pattern)}
            </div>
            <div className="text-sm font-medium text-[var(--accent-text)]">
              {featuredPhrase.meaningRu}
            </div>
          </div>

          <div className="bg-[var(--bg-muted)] rounded-xl px-3.5 py-2.5 text-xs space-y-0.5">
            <div className="text-[var(--text-primary)] font-medium">{featuredPhrase.example}</div>
            <div className="text-[var(--text-muted)]">{featuredPhrase.exampleRu}</div>
          </div>
        </div>
      </section>

      {/* Balanced 6-Card Topics Grid (No Orphan Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Темы и материалы
          </h3>
          <button
            onClick={() => onOpenTopic('all')}
            className="text-xs font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
          >
            Все {srsStats.total} конструкций →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(['core', 'science', 'life', 'work', 'content'] as Category[]).map((cat) => {
            const info = CATEGORY_INFO[cat];
            const count = CURATED_PHRASES.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => onOpenTopic(cat)}
                className="group card-surface hover:border-[var(--accent-border)] rounded-2xl p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-muted)] flex items-center justify-center">
                    {TOPIC_ICONS[cat]}
                  </div>
                  <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                    {pluralizeRu(count, 'шаблон', 'шаблона', 'шаблонов')}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                    {info.label}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-relaxed">
                    {info.description}
                  </div>
                </div>
              </button>
            );
          })}

          {/* 6th Card: Custom Content Lab (keeps grid symmetric 2x3 / 3x2) */}
          <button
            onClick={onOpenLab}
            className="group card-surface hover:border-[var(--accent-border)] rounded-2xl p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center">
                <FileText className="w-4 h-4 text-[var(--accent-text)]" />
              </div>
              <span className="text-[11px] font-medium text-[var(--accent-text)]">
                Свой текст
              </span>
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                Разбор контента
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-relaxed">
                Вставь статью, субтитры или письмо — достанем живые фразы
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
