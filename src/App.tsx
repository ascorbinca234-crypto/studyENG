import React, { useState } from 'react';
import {
  Bookmark,
  FileText,
  Flame,
  Home,
  Layers,
  MessageSquare,
  SlidersHorizontal,
} from 'lucide-react';
import { Category, NativeUpgrade, PhraseItem, Scenario, TabId } from './types';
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
  { id: 'home', label: 'Старт', icon: <Home className="w-4 h-4" /> },
  { id: 'grind', label: 'Интенсив', icon: <Flame className="w-4 h-4" /> },
  { id: 'phrases', label: 'Конструкции', icon: <Layers className="w-4 h-4" /> },
  { id: 'roleplay', label: 'Диалоги', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'lab', label: 'Контент', icon: <FileText className="w-4 h-4" /> },
  { id: 'vault', label: 'Словарь', icon: <Bookmark className="w-4 h-4" /> },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<'all' | 'month' | Category>('month');
  const [grindInitialTopic, setGrindInitialTopic] = useState<'month' | 'all' | Category>('month');
  const [roleplayScope, setRoleplayScope] = useState<'month' | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const aiEnabled = isAIConfigured(store.settings);

  const handleStartScenario = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setActiveTab('roleplay');
  };

  const handleOpenTopic = (category: Category) => {
    setSelectedTopic(category);
    setActiveTab('phrases');
  };

  const handleOpenMonthGrind = () => {
    setGrindInitialTopic('month');
    setActiveTab('grind');
  };

  const handleOpenMonthRoleplay = () => {
    setActiveScenario(null);
    setRoleplayScope('month');
    setActiveTab('roleplay');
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
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1B18] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-[#ECE8E0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setActiveTab('home');
              setActiveScenario(null);
            }}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-[#2F5D4A] text-white font-editorial text-lg font-semibold flex items-center justify-center">
              L
            </span>
            <span className="font-semibold text-[15px] tracking-tight text-[#1C1B18]">
              Lumen English
            </span>
          </button>

          {/* Desktop Tabs */}
          <nav className="hidden md:flex items-center gap-0.5 bg-[#F2F0EA]/80 p-1 rounded-xl">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'roleplay') setActiveScenario(null);
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 lg:px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#6B6860] hover:text-[#1C1B18]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.id === 'grind' && store.srsStats.due > 0 && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-[#FDF8EE] text-[#7D5A1C] ml-0.5">
                      {store.srsStats.due}
                    </span>
                  )}
                  {item.id === 'vault' && store.vault.length > 0 && (
                    <span className="text-[10px] text-[#7D786E] ml-0.5">{store.vault.length}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] px-3 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0"
            title="Настройки и ИИ"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Настройки</span>
            {aiEnabled && <span className="w-1.5 h-1.5 rounded-full bg-[#2F5D4A]" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-10">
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
            aiEnabled={aiEnabled}
            onStartScenario={handleStartScenario}
            onOpenTopic={handleOpenTopic}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenSettings={() => setSettingsOpen(true)}
            isPhraseSaved={store.isPhraseSaved}
            onSavePhrase={handleSavePhraseItem}
          />
        )}

        {activeTab === 'grind' && (
          <GrindView
            key={`grind-${grindInitialTopic}-${store.roadmap.currentMonth}`}
            speechRate={store.settings.speechRate}
            currentMonth={store.roadmap.currentMonth}
            initialTopic={grindInitialTopic}
            srsMap={store.srsMap}
            onRecordSRSReview={store.recordSRSReview}
            isPhraseSaved={store.isPhraseSaved}
            onSavePhrase={handleSavePhraseItem}
            onLogSession={store.logSession}
            onStartScenario={handleStartScenario}
          />
        )}

        {activeTab === 'roleplay' && (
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
        )}

        {activeTab === 'phrases' && (
          <PhrasesView
            key={`ph-${selectedTopic}-${store.roadmap.currentMonth}`}
            initialCategory={selectedTopic}
            currentMonth={store.roadmap.currentMonth}
            speechRate={store.settings.speechRate}
            srsMap={store.srsMap}
            onRecordSRSReview={store.recordSRSReview}
            isPhraseSaved={store.isPhraseSaved}
            onSavePhrase={handleSavePhraseItem}
            onLogSession={store.logSession}
          />
        )}

        {activeTab === 'lab' && (
          <ContentLabView
            settings={store.settings}
            isPhraseSaved={store.isPhraseSaved}
            onSaveExtracted={handleSaveExtracted}
            onLogSession={store.logSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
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
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#ECE8E0] px-1.5 py-1.5">
        <div className="grid grid-cols-6 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'roleplay') setActiveScenario(null);
                }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[#2F5D4A] bg-[#EDF4F0]/70' : 'text-[#7D786E]'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full px-0.5">{item.label}</span>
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
