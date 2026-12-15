import React, { useState } from 'react';
import { Bookmark, BookmarkCheck, FileText, Loader2, Sparkles } from 'lucide-react';
import { AppSettings } from '../types';
import { SAMPLE_TEXTS } from '../data/samples';
import {
  ExtractedPhrase,
  extractPhrasesOffline,
  extractPhrasesWithAI,
  isAIConfigured,
} from '../services/ai';
import { speakEnglish } from '../services/speech';
import { SpeakIcon } from './MotionUI';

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
  const [activeSampleId, setActiveSampleId] = useState<string | null>(SAMPLE_TEXTS[0].id);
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
    <div className="space-y-5 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Разбор своего текста
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Вставь кусок письма, статьи или субтитров YouTube — вытащим живые фразы без лишней воды.
          </p>
        </div>

        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-3 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
          {aiReady ? 'ИИ-разбор активен' : 'Подключить ИИ'}
        </button>
      </div>

      {/* Input Card */}
      <div className="card-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--text-muted)] mr-1">Примеры:</span>
          {SAMPLE_TEXTS.map((sample) => {
            const active = activeSampleId === sample.id;
            return (
              <button
                key={sample.id}
                onClick={() => {
                  setActiveSampleId(sample.id);
                  setText(sample.text);
                  setResults([]);
                  setStatusNote(null);
                }}
                className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActiveSampleId(null);
          }}
          rows={5}
          placeholder="Вставь сюда любой английский текст — сообщение из Slack, абзац статьи или субтитры..."
          className="w-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl p-4 text-sm text-[var(--text-primary)] leading-relaxed placeholder:text-[var(--text-muted)] resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => speakEnglish(text, settings.speechRate)}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] px-3.5 py-2 rounded-xl disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <SpeakIcon text={text} className="w-4 h-4 text-[var(--accent)]" />
            Прослушать текст
          </button>

          <button
            onClick={handleAnalyze}
            disabled={!text.trim() || isLoading}
            className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Разбираю...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Вытащить фразы
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status */}
      {statusNote && (
        <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5">
          {statusNote}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-view-enter">
          {results.map((item, idx) => {
            const saved = isPhraseSaved(item.phrase);
            return (
              <div
                key={`${item.phrase}-${idx}`}
                className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {item.phrase}
                    </h3>
                    <button
                      onClick={() => speakEnglish(item.phrase, settings.speechRate)}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer shrink-0"
                      title="Послушать"
                    >
                      <SpeakIcon text={item.phrase} className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm font-medium text-[var(--accent-text)]">{item.meaningRu}</p>

                  {item.insteadOf && (
                    <p className="text-xs text-[var(--text-muted)]">
                      Вместо: <span className="line-through">{item.insteadOf}</span>
                    </p>
                  )}

                  <div className="bg-[var(--bg-muted)] rounded-xl p-3 text-xs space-y-1">
                    <p className="text-[var(--text-primary)] leading-relaxed">{item.example}</p>
                    {item.exampleRu && <p className="text-[var(--text-secondary)]">{item.exampleRu}</p>}
                  </div>
                </div>

                <button
                  onClick={() => onSaveExtracted(item)}
                  disabled={saved}
                  className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl transition-colors cursor-pointer ${
                    saved
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {saved ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5" /> В словаре
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5" /> Сохранить в словарь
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
