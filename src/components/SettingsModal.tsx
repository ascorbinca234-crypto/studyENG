import React, { useEffect, useState } from 'react';
import { KeyRound, Moon, Sparkles, Sun, Volume2, X } from 'lucide-react';
import { AIProvider, AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">
              Настройки
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Theme */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
              Оформление
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, theme: 'light' }))}
                className={`inline-flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-xl border transition-all cursor-pointer ${
                  draft.theme !== 'dark'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Светлая
              </button>
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, theme: 'dark' }))}
                className={`inline-flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-xl border transition-all cursor-pointer ${
                  draft.theme === 'dark'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Тёмная
              </button>
            </div>
          </div>

          {/* AI Provider */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
              ИИ-режим (по желанию)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['none', 'Офлайн'],
                  ['gemini', 'Gemini'],
                  ['openai', 'OpenAI'],
                ] as [AIProvider, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, aiProvider: id }))}
                  className={`text-xs font-semibold py-2.5 rounded-xl border transition-all cursor-pointer ${
                    draft.aiProvider === id
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Без ключа всё работает на готовых сценариях. С ключом{' '}
              <strong className="font-medium text-[var(--text-primary)]">Google Gemini</strong> или{' '}
              <strong className="font-medium text-[var(--text-primary)]">OpenAI</strong> собеседник отвечает свободно на любые фразы.
            </p>
          </div>

          {draft.aiProvider !== 'none' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
                API-ключ ({draft.aiProvider === 'gemini' ? 'Gemini 2.5 Flash' : 'OpenAI gpt-4o-mini'})
              </label>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                placeholder={draft.aiProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                className="w-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Ключ хранится только локально в твоём браузере (localStorage).
              </p>
            </div>
          )}

          {/* Speech Speed */}
          <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              Скорость озвучки
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { rate: 0.82, label: 'Спокойная (0.82x)' },
                { rate: 0.95, label: 'Естественная (0.95x)' },
              ].map((opt) => (
                <button
                  key={opt.rate}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, speechRate: opt.rate }))}
                  className={`text-xs font-semibold py-2 rounded-xl border transition-colors cursor-pointer ${
                    Math.abs(draft.speechRate - opt.rate) < 0.05
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hints default */}
          <label className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Сразу показывать перевод реплик
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                Если выключено — перевод открывается по клику.
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.showHintsByDefault}
              onChange={(e) => setDraft((d) => ({ ...d, showHintsByDefault: e.target.checked }))}
              className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-4 py-2 rounded-xl cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
