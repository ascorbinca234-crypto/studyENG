import React, { useState } from 'react';
import { KeyRound, Sparkles, Volume2, X } from 'lucide-react';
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

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1B18]/30 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[#FAF9F6] border border-[#E5E1D8] rounded-3xl max-w-lg w-full shadow-xl overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-[#EFECE6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#2F5D4A]" />
            <h2 className="font-semibold text-base text-[#1C1B18]">Настройки и ИИ-режим</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#6B6860] hover:text-[#1C1B18] hover:bg-[#F5F3EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* AI Provider */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B6860] block">
              Мозги приложения (по желанию)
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
                  className={`text-xs font-medium py-2.5 rounded-xl border transition-all cursor-pointer ${
                    draft.aiProvider === id
                      ? 'bg-[#2F5D4A] border-[#2F5D4A] text-white'
                      : 'bg-white border-[#E6E2D9] text-[#5A574F] hover:text-[#1C1B18]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#6B6860] leading-relaxed">
              Без ключа всё работает сразу на готовых сценариях. Если вставить ключ{' '}
              <strong className="font-medium text-[#1C1B18]">Google Gemini</strong> или{' '}
              <strong className="font-medium text-[#1C1B18]">OpenAI</strong>, собеседник начнёт отвечать свободно на любые твои фразы и разбирать любые тексты.
            </p>
          </div>

          {draft.aiProvider !== 'none' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#1C1B18] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#2F5D4A]" />
                API-ключ ({draft.aiProvider === 'gemini' ? 'Gemini 2.5 Flash' : 'OpenAI gpt-4o-mini'})
              </label>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                placeholder={draft.aiProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                className="w-full bg-white border border-[#E6E2D9] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm"
              />
              <p className="text-[11px] text-[#7D786E]">
                Ключ хранится только локально в твоём браузере (localStorage).
              </p>
            </div>
          )}

          {/* Speech Speed */}
          <div className="space-y-2 pt-2 border-t border-[#EFECE6]">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B6860] flex items-center gap-1.5">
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
                  className={`text-xs font-medium py-2 rounded-xl border transition-colors cursor-pointer ${
                    Math.abs(draft.speechRate - opt.rate) < 0.05
                      ? 'bg-white border-[#2F5D4A] text-[#2F5D4A]'
                      : 'bg-white border-[#E6E2D9] text-[#6B6860]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hints default */}
          <label className="flex items-center justify-between gap-3 pt-2 border-t border-[#EFECE6] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#1C1B18]">Сразу показывать перевод реплик</div>
              <div className="text-xs text-[#6B6860]">
                Если выключено — перевод открывается по клику (лучше для тренировки).
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.showHintsByDefault}
              onChange={(e) => setDraft((d) => ({ ...d, showHintsByDefault: e.target.checked }))}
              className="w-4 h-4 accent-[#2F5D4A] cursor-pointer"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-medium text-[#6B6860] hover:text-[#1C1B18] px-4 py-2 rounded-xl cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="text-sm font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
