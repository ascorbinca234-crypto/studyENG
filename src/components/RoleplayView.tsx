import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { AppSettings, Category, NativeUpgrade, Scenario } from '../types';
import { SCENARIOS } from '../data/scenarios';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  SpeechRecognitionHandle,
  startEnglishListening,
} from '../services/speech';
import { generateAIRoleplayTurn, isAIConfigured } from '../services/ai';
import { AnimatedCheck, SpeakIcon } from './MotionUI';

interface RoleplayViewProps {
  activeScenario: Scenario | null;
  onSelectScenario: (scenario: Scenario | null) => void;
  currentMonth: number;
  initialScope?: 'month' | 'all';
  settings: AppSettings;
  onLogSession: (minutes?: number) => void;
  isPhraseSaved: (phrase: string) => boolean;
  onSaveUpgrade: (upgrade: NativeUpgrade, source: string) => void;
  onOpenSettings: () => void;
}

interface ChatMessage {
  id: string;
  role: 'partner' | 'user';
  text: string;
  textRu?: string;
  upgrade?: NativeUpgrade;
}

const CATEGORY_LABELS: Record<'all' | Category, string> = {
  all: 'Все',
  core: 'Разговорный клей',
  science: 'Наука и конференции',
  life: 'Живое общение',
  work: 'Работа и созвоны',
  content: 'YouTube и статьи',
};

export const RoleplayView: React.FC<RoleplayViewProps> = ({
  activeScenario,
  onSelectScenario,
  currentMonth,
  initialScope = 'all',
  settings,
  onLogSession,
  isPhraseSaved,
  onSaveUpgrade,
  onOpenSettings,
}) => {
  const [scope, setScope] = useState<'month' | 'all'>(initialScope);
  const [filter, setFilter] = useState<'all' | Category>('all');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const aiReady = isAIConfigured(settings);

  useEffect(() => {
    if (!activeScenario) return;
    const firstStep = activeScenario.steps[0];
    setMessages([
      {
        id: `init-${activeScenario.id}`,
        role: 'partner',
        text: firstStep.partnerLine,
        textRu: firstStep.partnerLineRu,
      },
    ]);
    setStepIndex(0);
    setInput('');
    setIsDone(false);
    setAiError(null);
    setMicError(null);
    setRevealedHints({});
    setShowSuggestions(false);
  }, [activeScenario]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, isDone]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleMic = () => {
    setMicError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const handle = startEnglishListening({
      onTranscript: (text) => setInput(text),
      onEnd: () => setIsListening(false),
      onError: (msg) => {
        setMicError(msg);
        setIsListening(false);
      },
    });

    if (handle) {
      recognitionRef.current = handle;
      setIsListening(true);
    }
  };

  const handleSend = async (overrideText?: string) => {
    if (!activeScenario || isThinking || isDone) return;
    const text = (overrideText ?? input).trim();
    if (!text) return;

    recognitionRef.current?.stop();
    setIsListening(false);
    setInput('');
    setAiError(null);
    setShowSuggestions(false);

    const userMsgId = `u-${Date.now()}`;
    const currentStep = activeScenario.steps[Math.min(stepIndex, activeScenario.steps.length - 1)];

    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text }]);

    const nextIndex = stepIndex + 1;
    const maxTurns = activeScenario.steps.length;

    if (aiReady) {
      setIsThinking(true);
      try {
        const historyForAI = [...messages.map((m) => ({ role: m.role, text: m.text }))];
        const aiResult = await generateAIRoleplayTurn({
          settings,
          scenarioPrompt: activeScenario.systemPrompt,
          history: historyForAI,
          userMessage: text,
        });

        setMessages((prev) => [
          ...prev.map((m) => (m.id === userMsgId ? { ...m, upgrade: aiResult.upgrade } : m)),
          {
            id: `p-${Date.now()}`,
            role: 'partner',
            text: aiResult.reply,
            textRu: aiResult.replyRu,
          },
        ]);

        speakEnglish(aiResult.reply, settings.speechRate);

        setStepIndex(nextIndex);
        if (nextIndex >= maxTurns) {
          setIsDone(true);
          onLogSession(activeScenario.durationMin);
        }
      } catch (err) {
        setAiError(
          err instanceof Error
            ? `ИИ не ответил (${err.message}) — продолжил в локальном режиме.`
            : 'ИИ временно недоступен — продолжил в локальном режиме.'
        );
        applyOfflineNextTurn(userMsgId, text, currentStep, nextIndex, activeScenario);
      } finally {
        setIsThinking(false);
      }
    } else {
      applyOfflineNextTurn(userMsgId, text, currentStep, nextIndex, activeScenario);
    }
  };

  const applyOfflineNextTurn = (
    userMsgId: string,
    userText: string,
    currentStep: Scenario['steps'][number],
    nextIndex: number,
    scenario: Scenario
  ) => {
    const upgrade: NativeUpgrade = {
      youSaid: userText,
      nativeWay: currentStep.nativeUpgrade.nativeWay,
      whyRu: currentStep.nativeUpgrade.whyRu,
    };

    const isLast = nextIndex >= scenario.steps.length;
    const nextPartnerText = isLast ? scenario.closingLine : scenario.steps[nextIndex].partnerLine;
    const nextPartnerRu = isLast ? scenario.closingLineRu : scenario.steps[nextIndex].partnerLineRu;

    setMessages((prev) => [
      ...prev.map((m) => (m.id === userMsgId ? { ...m, upgrade } : m)),
      {
        id: `p-${Date.now()}`,
        role: 'partner',
        text: nextPartnerText,
        textRu: nextPartnerRu,
      },
    ]);

    speakEnglish(nextPartnerText, settings.speechRate);
    setStepIndex(nextIndex);
    if (isLast) {
      setIsDone(true);
      onLogSession(scenario.durationMin);
    }
  };

  // ==================== SCENARIO LIST VIEW ====================
  if (!activeScenario) {
    const monthScenarios = SCENARIOS.filter((s) => s.month === currentMonth);
    const baseList = scope === 'month' ? monthScenarios : SCENARIOS;
    const filtered = filter === 'all' ? baseList : baseList.filter((s) => s.category === filter);

    return (
      <div className="space-y-5 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Живые диалоги
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Мини-ситуации на 2–3 минуты. Отвечай как можешь — сразу получишь естественный вариант от носителя.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start flex-wrap shrink-0">
            <div className="inline-flex bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]/70">
              <button
                onClick={() => setScope('month')}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  scope === 'month'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Месяц {currentMonth} ({monthScenarios.length})
              </button>
              <button
                onClick={() => setScope('all')}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  scope === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Все ({SCENARIOS.length})
              </button>
            </div>
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-3 py-1.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              {aiReady ? 'ИИ-собеседник' : 'Офлайн'}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'science', 'life', 'work', 'content'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                filter === cat
                  ? 'bg-[var(--accent)] text-white shadow-xs'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Scenario Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filtered.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => onSelectScenario(scenario)}
              className="group text-left card-surface hover:border-[var(--accent-border)] rounded-2xl p-5 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] px-2.5 py-0.5 rounded-md">
                      {CATEGORY_LABELS[scenario.category]}
                    </span>
                    {scenario.month && (
                      <span className="text-[11px] font-medium text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded-md">
                        М{scenario.month}
                      </span>
                    )}
                  </div>
                  <span className="text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    ~{scenario.durationMin} мин
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                  {scenario.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {scenario.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <span className="truncate pr-2">
                  <strong className="font-medium text-[var(--text-primary)]">{scenario.partnerName}</strong> · {scenario.partnerRole}
                </span>
                <span className="font-semibold text-[var(--accent-text)] shrink-0">
                  Начать →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ==================== ACTIVE CHAT VIEW ====================
  const currentSuggestions =
    !isDone && activeScenario.steps[stepIndex] ? activeScenario.steps[stepIndex].suggestions : [];

  const collectedUpgrades = messages.filter((m) => m.upgrade).map((m) => m.upgrade!);

  return (
    <div className="flex flex-col min-h-[500px] max-h-[780px] card-surface rounded-2xl overflow-hidden">
      {/* Chat Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => onSelectScenario(null)}
            className="p-2 -ml-2 rounded-xl hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title="К списку ситуаций"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-sm sm:text-base text-[var(--text-primary)] truncate">
                {activeScenario.title}
              </h2>
              <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-text)]">
                {aiReady ? 'ИИ' : 'Офлайн'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {activeScenario.partnerName} · {activeScenario.partnerRole}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            const firstStep = activeScenario.steps[0];
            setMessages([
              {
                id: `init-${Date.now()}`,
                role: 'partner',
                text: firstStep.partnerLine,
                textRu: firstStep.partnerLineRu,
              },
            ]);
            setStepIndex(0);
            setIsDone(false);
            setAiError(null);
            setShowSuggestions(false);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Заново</span>
        </button>
      </div>

      {/* Context Banner */}
      <div className="px-4 sm:px-6 py-2.5 bg-[var(--bg-muted)]/40 border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
        <strong className="font-semibold text-[var(--text-primary)]">Контекст:</strong>{' '}
        {activeScenario.contextRu}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        {messages.map((msg) => {
          const isPartner = msg.role === 'partner';
          const showRu = settings.showHintsByDefault || Boolean(revealedHints[msg.id]);

          return (
            <div
              key={msg.id}
              className={`space-y-2.5 animate-msg-in ${isPartner ? '' : 'flex flex-col items-end'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isPartner
                    ? 'bg-[var(--bg-muted)] text-[var(--text-primary)] rounded-tl-sm border border-[var(--border-subtle)]'
                    : 'bg-[var(--accent)] text-white rounded-tr-sm'
                }`}
              >
                <p>{msg.text}</p>

                {isPartner && (
                  <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => speakEnglish(msg.text, settings.speechRate)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] cursor-pointer"
                    >
                      <SpeakIcon text={msg.text} className="w-3 h-3 text-[var(--accent)]" />
                      Озвучить
                    </button>
                    <button
                      onClick={() => speakEnglish(msg.text, 0.78)}
                      className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] cursor-pointer"
                    >
                      0.8x
                    </button>
                    {msg.textRu && (
                      <button
                        onClick={() =>
                          setRevealedHints((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-auto cursor-pointer"
                      >
                        {showRu ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {showRu ? 'Скрыть' : 'Перевод'}
                      </button>
                    )}
                  </div>
                )}

                {isPartner && showRu && msg.textRu && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)] italic animate-pop-in">
                    {msg.textRu}
                  </p>
                )}
              </div>

              {/* Native Upgrade Card */}
              {msg.upgrade && (
                <div className="max-w-[92%] sm:max-w-[82%] bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3 text-xs space-y-1.5 animate-msg-in">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Как сказал бы носитель
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => speakEnglish(msg.upgrade!.nativeWay, settings.speechRate)}
                        className="text-amber-700 dark:text-amber-300 hover:opacity-80 p-1 cursor-pointer"
                        title="Послушать"
                      >
                        <SpeakIcon text={msg.upgrade.nativeWay} className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onSaveUpgrade(msg.upgrade!, activeScenario.title)}
                        disabled={isPhraseSaved(msg.upgrade.nativeWay)}
                        className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300 hover:opacity-80 disabled:opacity-60 cursor-pointer"
                      >
                        {isPhraseSaved(msg.upgrade.nativeWay) ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5" /> Сохранено
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" /> В словарь
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    “{msg.upgrade.nativeWay}”
                  </p>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{msg.upgrade.whyRu}</p>
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-muted)] px-4 py-2.5 rounded-2xl">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
            {activeScenario.partnerName} печатает...
          </div>
        )}

        {aiError && (
          <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2">
            {aiError}
          </div>
        )}

        {/* Completion Card */}
        {isDone && (
          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-5 space-y-3 animate-pop-in">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
              <AnimatedCheck className="w-5 h-5" />
              Ситуация пройдена! +{activeScenario.durationMin} мин в прогресс
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Ты провёл(а) живой мини-диалог и получил(а) {collectedUpgrades.length} разговорных апгрейда. Сохрани те, что пригодятся.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => onSelectScenario(null)}
                className="text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Другая ситуация
              </button>
              <button
                onClick={() => {
                  const others = SCENARIOS.filter((s) => s.id !== activeScenario.id);
                  onSelectScenario(others[Math.floor(Math.random() * others.length)]);
                }}
                className="text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Случайный диалог →
              </button>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input & Collapsible Hints */}
      {!isDone && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-4 sm:px-6 py-3.5 space-y-3">
          {currentSuggestions.length > 0 && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowSuggestions((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:opacity-80 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showSuggestions ? 'Скрыть варианты ответа' : 'Нужна подсказка? Показать 3 варианта (A2–Native)'}
              </button>

              <div className="disclosure-grid" data-open={showSuggestions}>
                <div className="disclosure-inner">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {currentSuggestions.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(s.text)}
                        disabled={isThinking}
                        className="text-left text-xs bg-[var(--bg-surface)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-xl px-3 py-2.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span className="text-[10px] font-semibold text-[var(--accent-text)] block mb-1">
                          {s.tag}
                        </span>
                        <span className="text-[var(--text-primary)] leading-snug block">{s.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {micError && <div className="text-xs text-rose-600 dark:text-rose-400">{micError}</div>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={toggleMic}
                className={`relative p-3 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-400 mic-ripple'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title={isListening ? 'Остановить запись' : 'Ответить голосом'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? 'Слушаю... говори на английском'
                  : 'Ответь на английском (можно просто и с ошибками)...'
              }
              className="flex-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="p-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white transition-colors cursor-pointer shrink-0"
              title="Отправить"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
