import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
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
  work: 'Работа',
  content: 'YouTube и общение',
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
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const aiReady = isAIConfigured(settings);

  // Initialize chat when scenario changes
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
      onTranscript: (text) => {
        setInput(text);
      },
      onEnd: () => {
        setIsListening(false);
      },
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

    const userMsgId = `u-${Date.now()}`;
    const currentStep = activeScenario.steps[Math.min(stepIndex, activeScenario.steps.length - 1)];

    // Add user message immediately
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text }]);

    const nextIndex = stepIndex + 1;
    const maxTurns = activeScenario.steps.length;

    if (aiReady) {
      setIsThinking(true);
      try {
        const historyForAI = [
          ...messages.map((m) => ({ role: m.role, text: m.text })),
        ];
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
        // Seamless offline fallback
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

  // Scenario List View
  if (!activeScenario) {
    const monthScenarios = SCENARIOS.filter((s) => s.month === currentMonth);
    const baseList = scope === 'month' ? monthScenarios : SCENARIOS;
    const filtered = filter === 'all' ? baseList : baseList.filter((s) => s.category === filter);

    return (
      <div className="space-y-6 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[#1C1B18]">Спаси ситуацию</h1>
            <p className="text-sm text-[#6B6860] mt-1">
              Живые мини-диалоги на 2–3 минуты. Отвечай как можешь — в конце получишь апгрейд от носителя.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start flex-wrap">
            <div className="inline-flex bg-[#F2F0EA] p-1 rounded-xl">
              <button
                onClick={() => setScope('month')}
                className={`text-xs font-medium px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  scope === 'month' ? 'bg-white text-[#1C1B18] shadow-xs' : 'text-[#6B6860] hover:text-[#1C1B18]'
                }`}
              >
                Месяц {currentMonth} ({monthScenarios.length})
              </button>
              <button
                onClick={() => setScope('all')}
                className={`text-xs font-medium px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  scope === 'all' ? 'bg-white text-[#1C1B18] shadow-xs' : 'text-[#6B6860] hover:text-[#1C1B18]'
                }`}
              >
                Все ({SCENARIOS.length})
              </button>
            </div>
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A574F] bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2F5D4A]" />
              {aiReady ? 'ИИ-собеседник' : 'Офлайн'}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {(['all', 'science', 'life', 'work', 'content'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`text-xs font-medium px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#1C1B18] text-white'
                  : 'bg-white border border-[#EAE7E1] text-[#6B6860] hover:text-[#1C1B18]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Scenario Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => onSelectScenario(scenario)}
              className="group text-left bg-white border border-[#EAE7E1] hover:border-[#2F5D4A]/40 rounded-2xl p-5 shadow-[0_1px_6px_rgba(28,27,24,0.02)] hover:shadow-[0_4px_16px_rgba(28,27,24,0.05)] transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6B6860]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-[#2F5D4A] bg-[#EDF4F0] px-2.5 py-0.5 rounded-md">
                      {CATEGORY_LABELS[scenario.category]}
                    </span>
                    {scenario.month && (
                      <span className="text-[11px] font-medium text-[#3B4B7C] bg-[#EEF1FA] px-2 py-0.5 rounded-md">
                        М{scenario.month}
                      </span>
                    )}
                  </div>
                  <span>~{scenario.durationMin} мин • {scenario.steps.length} реплики</span>
                </div>
                <h3 className="text-base font-semibold text-[#1C1B18] group-hover:text-[#2F5D4A] transition-colors">
                  {scenario.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#6B6860] leading-relaxed">
                  {scenario.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#F2F0EA] text-xs text-[#6B6860]">
                <span>
                  Собеседник: <strong className="font-medium text-[#1C1B18]">{scenario.partnerName}</strong> ({scenario.partnerRole})
                </span>
                <span className="font-medium text-[#2F5D4A] group-hover:translate-x-0.5 transition-transform">
                  Начать →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Active Chat View
  const currentSuggestions =
    !isDone && activeScenario.steps[stepIndex] ? activeScenario.steps[stepIndex].suggestions : [];

  const collectedUpgrades = messages.filter((m) => m.upgrade).map((m) => m.upgrade!);

  return (
    <div className="flex flex-col h-[calc(100vh-11rem)] sm:h-[calc(100vh-8.5rem)] max-h-[820px] bg-white border border-[#EAE7E1] rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(28,27,24,0.03)]">
      {/* Chat Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#EFECE6] bg-[#FAF9F6]/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => onSelectScenario(null)}
            className="p-2 -ml-2 rounded-xl hover:bg-[#EFECE6] text-[#5A574F] transition-colors cursor-pointer"
            title="К списку ситуаций"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm sm:text-base text-[#1C1B18] truncate">
                {activeScenario.title}
              </h2>
              <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#EDF4F0] text-[#2F5D4A]">
                {aiReady ? 'ИИ' : 'Офлайн'}
              </span>
            </div>
            <p className="text-xs text-[#6B6860] truncate">
              {activeScenario.partnerName} • {activeScenario.partnerRole}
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
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6860] hover:text-[#1C1B18] px-2.5 py-1.5 rounded-lg hover:bg-[#EFECE6] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Заново</span>
        </button>
      </div>

      {/* Context Banner */}
      <div className="px-4 sm:px-6 py-2.5 bg-[#FAF9F6] border-b border-[#F2F0EA] text-xs text-[#6B6860]">
        <strong className="font-medium text-[#1C1B18]">Контекст:</strong> {activeScenario.contextRu}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {messages.map((msg) => {
          const isPartner = msg.role === 'partner';
          const showRu = settings.showHintsByDefault || Boolean(revealedHints[msg.id]);

          return (
            <div key={msg.id} className={`space-y-2.5 ${isPartner ? '' : 'flex flex-col items-end'}`}>
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isPartner
                    ? 'bg-[#F5F3EE] text-[#1C1B18] rounded-tl-sm'
                    : 'bg-[#2F5D4A] text-white rounded-tr-sm'
                }`}
              >
                <p>{msg.text}</p>

                {isPartner && (
                  <div className="mt-2.5 pt-2 border-t border-[#E6E2D9] flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => speakEnglish(msg.text, settings.speechRate)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A574F] hover:text-[#1C1B18] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Озвучить
                    </button>
                    <button
                      onClick={() => speakEnglish(msg.text, 0.78)}
                      className="text-[11px] text-[#7D786E] hover:text-[#1C1B18] cursor-pointer"
                    >
                      Медленно
                    </button>
                    {msg.textRu && (
                      <button
                        onClick={() =>
                          setRevealedHints((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-[#7D786E] hover:text-[#1C1B18] ml-auto cursor-pointer"
                      >
                        {showRu ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {showRu ? 'Скрыть перевод' : 'Перевод'}
                      </button>
                    )}
                  </div>
                )}

                {isPartner && showRu && msg.textRu && (
                  <p className="mt-2 text-xs text-[#6B6860] italic">{msg.textRu}</p>
                )}
              </div>

              {/* Gentle Native Upgrade Card */}
              {msg.upgrade && (
                <div className="max-w-[92%] sm:max-w-[82%] bg-[#FDF8EE] border border-[#EFE2C6] rounded-xl px-4 py-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#7D5A1C] inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Как сказал бы носитель
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => speakEnglish(msg.upgrade!.nativeWay, settings.speechRate)}
                        className="text-[#7D5A1C] hover:text-[#523A10] p-1 cursor-pointer"
                        title="Послушать"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onSaveUpgrade(msg.upgrade!, activeScenario.title)}
                        disabled={isPhraseSaved(msg.upgrade.nativeWay)}
                        className="inline-flex items-center gap-1 font-medium text-[#7D5A1C] hover:text-[#523A10] disabled:opacity-60 cursor-pointer"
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
                  <p className="text-sm font-medium text-[#1C1B18]">“{msg.upgrade.nativeWay}”</p>
                  <p className="text-[#6B6860] leading-relaxed">{msg.upgrade.whyRu}</p>
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="inline-flex items-center gap-2 text-xs text-[#6B6860] bg-[#F5F3EE] px-4 py-2.5 rounded-2xl">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2F5D4A]" />
            {activeScenario.partnerName} печатает...
          </div>
        )}

        {aiError && (
          <div className="text-xs text-[#7D5A1C] bg-[#FDF8EE] border border-[#EFE2C6] rounded-xl px-3.5 py-2">
            {aiError}
          </div>
        )}

        {/* Completion Card */}
        {isDone && (
          <div className="bg-[#EDF4F0] border border-[#D4E6DC] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#2F5D4A] font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Ситуация пройдена! +{activeScenario.durationMin} минуты в копилку
            </div>
            <p className="text-xs text-[#455A50] leading-relaxed">
              Ты провёл(а) живой мини-диалог и получил(а) {collectedUpgrades.length} разговорных апгрейда. Сохрани те, которые реально хочется использовать на работе или в поездках.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => onSelectScenario(null)}
                className="text-xs font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Выбрать другую ситуацию
              </button>
              <button
                onClick={() => {
                  const others = SCENARIOS.filter((s) => s.id !== activeScenario.id);
                  onSelectScenario(others[Math.floor(Math.random() * others.length)]);
                }}
                className="text-xs font-medium bg-white border border-[#D4E6DC] text-[#2F5D4A] hover:bg-[#F7FBF9] px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Ещё 2 минуты →
              </button>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input & Starter Chips */}
      {!isDone && (
        <div className="border-t border-[#EFECE6] bg-[#FAF9F6] px-4 sm:px-6 py-3.5 space-y-3">
          {currentSuggestions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#7D786E]">
                Если ступор — выбери вариант или скажи по-своему:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentSuggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(s.text)}
                    disabled={isThinking}
                    className="text-left text-xs bg-white hover:bg-[#EDF4F0] border border-[#E5E1D8] hover:border-[#2F5D4A]/40 rounded-xl px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="text-[10px] font-medium text-[#2F5D4A] block mb-0.5">
                      {s.tag}
                    </span>
                    <span className="text-[#1C1B18]">{s.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {micError && <div className="text-xs text-rose-700">{micError}</div>}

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
                className={`p-3 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                    : 'bg-white border-[#E5E1D8] text-[#5A574F] hover:text-[#1C1B18]'
                }`}
                title={isListening ? 'Остановить запись' : 'Ответить голосом на английском'}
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
              className="flex-1 bg-white border border-[#E5E1D8] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-[#1C1B18] placeholder:text-[#9B968B]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="p-3 rounded-xl bg-[#2F5D4A] hover:bg-[#254C3C] disabled:bg-[#CFCAC0] text-white transition-colors cursor-pointer shrink-0"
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
