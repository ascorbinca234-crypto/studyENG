import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  FileText,
  Flame,
  Home,
  Layers,
  MessageSquare,
  Moon,
  SlidersHorizontal,
  Sun,
  Zap,
} from 'lucide-react';
import {
  Category,
  LearnMode,
  NativeUpgrade,
  PhraseItem,
  PracticeMode,
  Scenario,
  TabId,
} from './types';
import { useAppStore } from './store/useAppStore';
import { isAIConfigured, ExtractedPhrase } from './services/ai';
import { HomeView } from './components/HomeView';
import { GrindView } from './components/GrindView';
import { RoleplayView } from './components/RoleplayView';
import { PhrasesView } from './components/PhrasesView';
import { ContentLabView } from './components/ContentLabView';
import { VaultView } from './components/VaultView';
import { SettingsModal } from './components/SettingsModal';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Сегодня', icon: <Home className="w-4 h-4" /> },
  { id: 'learn', label: 'Учить', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'practice', label: 'Практика', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'vault', label: 'Словарь', icon: <Bookmark className="w-4 h-4" /> },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [learnMode, setLearnMode] = useState<LearnMode>('grind');
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('roleplay');

  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<'all' | 'month' | Category>('month');
  const [grindInitialTopic, setGrindInitialTopic] = useState<'month' | 'all' | Category>('month');
  const [grindInitialMinutes, setGrindInitialMinutes] = useState<number>(20);
  const [roleplayScope, setRoleplayScope] = useState<'month' | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const aiEnabled = isAIConfigured(store.settings);
  const isDark = store.settings.theme === 'dark';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, learnMode, practiceMode, activeScenario]);

  const toggleTheme = () => {
    store.setSettings({
      ...store.settings,
      theme: isDark ? 'light' : 'dark',
    });
  };

  const handleStartScenario = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setPracticeMode('roleplay');
    setActiveTab('practice');
  };

  const handleOpenTopic = (category: Category | 'all' | 'month') => {
    setSelectedTopic(category);
    setLearnMode('phrases');
    setActiveTab('learn');
  };

  const handleOpenMonthGrind = (minutes = 20, topic: 'month' | 'all' | Category = 'month') => {
    setGrindInitialMinutes(minutes);
    setGrindInitialTopic(topic);
    setLearnMode('grind');
    setActiveTab('learn');
  };

  const handleOpenMonthRoleplay = () => {
    setActiveScenario(null);
    setRoleplayScope('month');
    setPracticeMode('roleplay');
    setActiveTab('practice');
  };

  const handleSavePhraseItem = (p: PhraseItem) => {
    store.savePhrase({
      phrase: p.pattern || p.phrase,
      meaningRu: p.meaningRu,
      example: p.example,
      exampleRu: p.exampleRu,
      insteadOf: p.insteadOf,
      source: p.vibe,
    });
  };

  const handleSaveUpgrade = (upgrade: NativeUpgrade, source: string) => {
    store.savePhrase({
      phrase: upgrade.nativeWay,
      meaningRu: upgrade.whyRu,
      example: upgrade.nativeWay,
      source: `Диалог: ${source}`,
    });
  };

  const handleSaveExtracted = (item: ExtractedPhrase) => {
    store.savePhrase({
      phrase: item.phrase,
      meaningRu: item.meaningRu,
      example: item.example,
      exampleRu: item.exampleRu,
      insteadOf: item.insteadOf,
      source: 'Из моего контента',
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[var(--bg-canvas)]/85 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setActiveTab('home');
              setActiveScenario(null);
            }}
            className="flex items-center gap-2.5 cursor-pointer shrink-0 group"
          >
            <span className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white font-display text-base font-bold flex items-center justify-center shadow-xs group-hover:bg-[var(--accent-hover)] transition-colors">
              L
            </span>
            <span className="font-display font-bold text-[15px] tracking-tight text-[var(--text-primary)]">
              Lumen <span className="font-medium text-[var(--text-muted)]">English</span>
            </span>
          </button>

          {/* Desktop 4-Tab Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]/70">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'practice') setActiveScenario(null);
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.id === 'learn' && store.srsStats.due > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 ml-0.5 tabular-nums">
                      {store.srsStats.due}
                    </span>
                  )}
                  {item.id === 'vault' && store.vault.length > 0 && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] ml-0.5 tabular-nums">
                      {store.vault.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme + Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 inline-flex items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isDark ? 'Светлая тема' : 'Тёмная тема'}
              aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            >
              <span key={isDark ? 'sun' : 'moon'} className="animate-theme-spin inline-flex">
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-3 py-1.5 h-8 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Настройки и ИИ"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Настройки</span>
              {aiEnabled && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        <div key={activeTab} className="animate-view-enter">
        {activeTab === 'home' && (
          <HomeView
            todayMinutes={store.todayLog.minutes}
            weeklyMinutes={store.weeklyMinutes}
            activePhrasesCount={store.activePhrasesCount}
            vaultCount={store.vault.length}
            srsMap={store.srsMap}
            srsStats={store.srsStats}
            roadmap={store.roadmap}
            onSetCurrentMonth={store.setCurrentMonth}
            onToggleCheckpoint={store.toggleCheckpoint}
            onOpenMonthGrind={handleOpenMonthGrind}
            onOpenMonthRoleplay={handleOpenMonthRoleplay}
            speechRate={store.settings.speechRate}
            onStartScenario={handleStartScenario}
            onOpenTopic={handleOpenTopic}
            onOpenLab={() => {
              setPracticeMode('lab');
              setActiveTab('practice');
            }}
            isPhraseSaved={store.isPhraseSaved}
            onSavePhrase={handleSavePhraseItem}
          />
        )}

        {activeTab === 'learn' && (
          <div className="space-y-6">
            {/* Sub-mode switcher for Learn */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="inline-flex items-center bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]/70">
                <button
                  onClick={() => setLearnMode('grind')}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    learnMode === 'grind'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  Интенсив
                </button>
                <button
                  onClick={() => setLearnMode('phrases')}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    learnMode === 'phrases'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Карточки
                </button>
                <button
                  onClick={() => setLearnMode('quiz')}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    learnMode === 'quiz'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Быстрый тест
                </button>
              </div>
            </div>

            {learnMode === 'grind' && (
              <GrindView
                key={`grind-${grindInitialTopic}-${grindInitialMinutes}-${store.roadmap.currentMonth}`}
                speechRate={store.settings.speechRate}
                currentMonth={store.roadmap.currentMonth}
                initialTopic={grindInitialTopic}
                initialMinutes={grindInitialMinutes}
                srsMap={store.srsMap}
                onRecordSRSReview={store.recordSRSReview}
                isPhraseSaved={store.isPhraseSaved}
                onSavePhrase={handleSavePhraseItem}
                onLogSession={store.logSession}
                onStartScenario={handleStartScenario}
              />
            )}

            {(learnMode === 'phrases' || learnMode === 'quiz') && (
              <PhrasesView
                key={`ph-${selectedTopic}-${learnMode}-${store.roadmap.currentMonth}`}
                initialCategory={selectedTopic}
                mode={learnMode === 'quiz' ? 'quiz' : 'cards'}
                currentMonth={store.roadmap.currentMonth}
                speechRate={store.settings.speechRate}
                srsMap={store.srsMap}
                onRecordSRSReview={store.recordSRSReview}
                isPhraseSaved={store.isPhraseSaved}
                onSavePhrase={handleSavePhraseItem}
                onLogSession={store.logSession}
              />
            )}
          </div>
        )}

        {activeTab === 'practice' && (
          <div className="space-y-6">
            {!activeScenario && (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex items-center bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]/70">
                  <button
                    onClick={() => setPracticeMode('roleplay')}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      practiceMode === 'roleplay'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Диалоги
                  </button>
                  <button
                    onClick={() => setPracticeMode('lab')}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      practiceMode === 'lab'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Разбор текста
                  </button>
                </div>
              </div>
            )}

            {practiceMode === 'roleplay' ? (
              <RoleplayView
                key={`rp-${roleplayScope}-${store.roadmap.currentMonth}`}
                activeScenario={activeScenario}
                onSelectScenario={setActiveScenario}
                currentMonth={store.roadmap.currentMonth}
                initialScope={roleplayScope}
                settings={store.settings}
                onLogSession={store.logSession}
                isPhraseSaved={store.isPhraseSaved}
                onSaveUpgrade={handleSaveUpgrade}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            ) : (
              <ContentLabView
                settings={store.settings}
                isPhraseSaved={store.isPhraseSaved}
                onSaveExtracted={handleSaveExtracted}
                onLogSession={store.logSession}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}
          </div>
        )}

        {activeTab === 'vault' && (
          <VaultView
            vault={store.vault}
            speechRate={store.settings.speechRate}
            onToggleStatus={store.togglePhraseStatus}
            onRemove={store.removePhrase}
            onAddCustom={store.savePhrase}
          />
        )}
        </div>
      </main>

      {/* Mobile 4-Tab Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-2 py-1.5">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'practice') setActiveScenario(null);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.id === 'vault' && store.vault.length > 0 && (
                  <span className="absolute top-1 right-3.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {store.vault.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        settings={store.settings}
        onClose={() => setSettingsOpen(false)}
        onSave={store.setSettings}
      />
    </div>
  );
}
