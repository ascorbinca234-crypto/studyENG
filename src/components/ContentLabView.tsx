import React, { useState } from 'react';
import { Bookmark, BookmarkCheck, FileText, Loader2, Sparkles, Volume2 } from 'lucide-react';
import { AppSettings } from '../types';
import { SAMPLE_TEXTS } from '../data/samples';
import { ExtractedPhrase, extractPhrasesOffline, extractPhrasesWithAI, isAIConfigured } from '../services/ai';
import { speakEnglish } from '../services/speech';

interface ContentLabViewProps {
  settings: AppSettings;
  isPhraseSaved: (phrase: string) => boolean;
  onSaveExtracted: (item: ExtractedPhrase) => void;
  onLogSession: (minutes?: number) => void;
  onOpenSettings: () => void;
}

export const ContentLabView: React.FC<ContentLabViewProps> = ({
  settings,
  isPhraseSaved,
  onSaveExtracted,
  onLogSession,
  onOpenSettings,
}) => {
  const [text, setText] = useState(SAMPLE_TEXTS[0].text);
  const [results, setResults] = useState<ExtractedPhrase[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const aiReady = isAIConfigured(settings);

  const handleAnalyze = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setStatusNote(null);

    try {
      if (aiReady) {
        const extracted = await extractPhrasesWithAI(settings, trimmed);
        setResults(extracted);
        setStatusNote('Разобрано через ИИ: вытащили самые полезные разговорные связки.');
      } else {
        const extracted = extractPhrasesOffline(trimmed);
        setResults(extracted);
        setStatusNote(
          'Локальный разбор (офлайн). Для произвольных текстов с YouTube или статей можно подключить Gemini/OpenAI в настройках.'
        );
      }
      onLogSession(2);
    } catch (err) {
      const fallback = extractPhrasesOffline(trimmed);
      setResults(fallback);
      setStatusNote(
        `ИИ не ответил (${err instanceof Error ? err.message : 'ошибка'}), показан локальный разбор.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-[#1C1B18]">Из моего контента</h1>
          <p className="text-sm text-[#6B6860] mt-1">
            Вставь кусок рабочего письма, статьи или субтитров YouTube — вытащим живые фразы без лишней воды.
          </p>
        </div>

        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-[#5A574F] bg-white border border-[#EAE7E1] hover:border-[#CFCAC0] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2F5D4A]" />
          {aiReady ? 'Умный ИИ-разбор активен' : 'Локальный режим (подключить ИИ)'}
        </button>
      </div>

      {/* Input Card */}
      <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6B6860] mr-1">Попробовать готовый отрывок:</span>
          {SAMPLE_TEXTS.map((sample) => (
            <button
              key={sample.id}
              onClick={() => {
                setText(sample.text);
                setResults([]);
                setStatusNote(null);
              }}
              className="text-xs font-medium text-[#5A574F] hover:text-[#1C1B18] bg-[#F5F3EE] hover:bg-[#EAE7E1] px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="Вставь сюда любой английский текст — сообщение из Slack, абзац статьи или субтитры с YouTube..."
          className="w-full bg-[#FAF9F6] border border-[#E6E2D9] focus:border-[#2F5D4A] focus:outline-none rounded-xl p-4 text-sm text-[#1C1B18] leading-relaxed placeholder:text-[#9B968B] resize-y"
        />

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => speakEnglish(text, settings.speechRate)}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6860] hover:text-[#1C1B18] disabled:opacity-40 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            Прослушать весь текст
          </button>

          <button
            onClick={handleAnalyze}
            disabled={!text.trim() || isLoading}
            className="inline-flex items-center gap-2 bg-[#2F5D4A] hover:bg-[#254C3C] disabled:bg-[#CFCAC0] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Разбираю...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Вытащить полезные фразы
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results */}
      {statusNote && (
        <div className="text-xs text-[#6B6860] bg-[#F5F3EE] border border-[#EAE7E1] rounded-xl px-4 py-2.5">
          {statusNote}
        </div>
      )}

      {results.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {results.map((item, idx) => {
            const saved = isPhraseSaved(item.phrase);
            return (
              <div
                key={`${item.phrase}-${idx}`}
                className="bg-white border border-[#EAE7E1] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-editorial text-xl font-medium text-[#1C1B18]">
                      {item.phrase}
                    </h3>
                    <button
                      onClick={() => speakEnglish(item.phrase, settings.speechRate)}
                      className="p-1.5 rounded-lg text-[#6B6860] hover:text-[#1C1B18] hover:bg-[#F5F3EE] cursor-pointer shrink-0"
                      title="Послушать"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm font-medium text-[#2F5D4A]">{item.meaningRu}</p>

                  {item.insteadOf && (
                    <p className="text-xs text-[#7D786E]">
                      Вместо: <span className="line-through">{item.insteadOf}</span>
                    </p>
                  )}

                  <div className="bg-[#FAF9F6] border border-[#EFECE6] rounded-xl p-3 text-xs space-y-1">
                    <p className="text-[#1C1B18] leading-relaxed">{item.example}</p>
                    {item.exampleRu && <p className="text-[#6B6860]">{item.exampleRu}</p>}
                  </div>
                </div>

                <button
                  onClick={() => onSaveExtracted(item)}
                  disabled={saved}
                  className={`inline-flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-xl transition-colors cursor-pointer ${
                    saved
                      ? 'bg-[#EDF4F0] text-[#2F5D4A]'
                      : 'bg-[#1C1B18] hover:bg-[#33312C] text-white'
                  }`}
                >
                  {saved ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5" /> Сохранено в словарь
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5" /> В мой словарь
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
