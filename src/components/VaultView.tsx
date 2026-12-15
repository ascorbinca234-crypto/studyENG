import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { SavedPhrase } from '../types';
import { speakEnglish } from '../services/speech';
import { SpeakIcon } from './MotionUI';

interface VaultViewProps {
  vault: SavedPhrase[];
  speechRate: number;
  onToggleStatus: (id: string) => void;
  onRemove: (id: string) => void;
  onAddCustom: (item: { phrase: string; meaningRu: string; example: string; source: string }) => void;
}

export const VaultView: React.FC<VaultViewProps> = ({
  vault,
  speechRate,
  onToggleStatus,
  onRemove,
  onAddCustom,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'active'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newPhrase, setNewPhrase] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vault.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.phrase.toLowerCase().includes(q) ||
        item.meaningRu.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q)
      );
    });
  }, [vault, query, statusFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhrase.trim() || !newMeaning.trim()) return;
    onAddCustom({
      phrase: newPhrase.trim(),
      meaningRu: newMeaning.trim(),
      example: newExample.trim() || newPhrase.trim(),
      source: 'Добавлено вручную',
    });
    setNewPhrase('');
    setNewMeaning('');
    setNewExample('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Мой словарь
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Фразы, которые реально зацепили. Отмечай «В активе», когда начнёшь использовать их в речи.
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 self-start text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Добавить фразу
        </button>
      </div>

      {/* Inline Add Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="card-surface rounded-2xl p-5 space-y-3 animate-pop-in">
          <div className="text-sm font-semibold text-[var(--text-primary)]">Новая фраза</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newPhrase}
              onChange={(e) => setNewPhrase(e.target.value)}
              placeholder="Фраза на английском (напр. Sounds like a plan)"
              className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              required
            />
            <input
              type="text"
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="Перевод (напр. Договорились / звучит отлично)"
              className="bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              required
            />
          </div>
          <input
            type="text"
            value={newExample}
            onChange={(e) => setNewExample(e.target.value)}
            placeholder="Пример в предложении (необязательно)"
            className="w-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2 cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-xl cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по фразам и переводу..."
            className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="inline-flex bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]/70 self-start">
          {(
            [
              ['all', `Все (${vault.length})`],
              ['new', `Учу (${vault.filter((v) => v.status === 'new').length})`],
              ['active', `В активе (${vault.filter((v) => v.status === 'active').length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                statusFilter === id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Vault List */}
      {filtered.length === 0 ? (
        <div className="card-surface rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          Пока пусто. Сохраняй понравившиеся фразы из диалогов, карточек или разбора текста.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="card-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {item.phrase}
                  </h3>
                  <button
                    onClick={() => speakEnglish(item.phrase, speechRate)}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    title="Послушать"
                  >
                    <SpeakIcon text={item.phrase} className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-muted)] px-2 py-0.5 rounded-md">
                    {item.source}
                  </span>
                </div>

                <p className="text-sm font-medium text-[var(--accent-text)]">{item.meaningRu}</p>
                {item.example && item.example !== item.phrase && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.example}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onToggleStatus(item.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                    item.status === 'active'
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {item.status === 'active' ? 'В активе' : 'Отметить активной'}
                </button>

                <button
                  onClick={() => onRemove(item.id)}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Удалить"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
