import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2, Volume2 } from 'lucide-react';
import { SavedPhrase } from '../types';
import { speakEnglish } from '../services/speech';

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
    <div className="space-y-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-[#1C1B18]">Мой словарь</h1>
          <p className="text-sm text-[#6B6860] mt-1">
            Только те живые фразы, которые реально зацепили. Отмечай «В активе», когда начнёшь их использовать.
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 self-start text-xs font-medium bg-[#1C1B18] hover:bg-[#33312C] text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Добавить фразу
        </button>
      </div>

      {/* Inline Add Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-3"
        >
          <div className="text-sm font-medium text-[#1C1B18]">Новая фраза в копилку</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newPhrase}
              onChange={(e) => setNewPhrase(e.target.value)}
              placeholder="Фраза на английском (напр. Sounds like a plan)"
              className="bg-[#FAF9F6] border border-[#E6E2D9] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm"
              required
            />
            <input
              type="text"
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="Что значит по-русски (напр. Договорились / звучит отлично)"
              className="bg-[#FAF9F6] border border-[#E6E2D9] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm"
              required
            />
          </div>
          <input
            type="text"
            value={newExample}
            onChange={(e) => setNewExample(e.target.value)}
            placeholder="Пример в предложении (необязательно)"
            className="w-full bg-[#FAF9F6] border border-[#E6E2D9] focus:border-[#2F5D4A] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-xs font-medium text-[#6B6860] px-3 py-2 cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="text-xs font-medium bg-[#2F5D4A] hover:bg-[#254C3C] text-white px-4 py-2 rounded-xl cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9B968B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по фразам и переводу..."
            className="w-full bg-white border border-[#EAE7E1] focus:border-[#2F5D4A] focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        <div className="inline-flex bg-[#F2F0EA] p-1 rounded-xl self-start">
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
              className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === id
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#6B6860] hover:text-[#1C1B18]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Vault List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#EAE7E1] rounded-2xl p-10 text-center text-sm text-[#6B6860]">
          Пока пусто. Сохраняй понравившиеся фразы из диалогов, карточек или разбора контента.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#EAE7E1] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-editorial text-xl font-medium text-[#1C1B18]">
                    {item.phrase}
                  </h3>
                  <button
                    onClick={() => speakEnglish(item.phrase, speechRate)}
                    className="p-1 rounded-lg text-[#6B6860] hover:text-[#1C1B18] hover:bg-[#F5F3EE] cursor-pointer"
                    title="Послушать"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] text-[#9B968B] bg-[#FAF9F6] border border-[#EFECE6] px-2 py-0.5 rounded-md">
                    {item.source}
                  </span>
                </div>

                <p className="text-sm font-medium text-[#2F5D4A]">{item.meaningRu}</p>
                {item.example && item.example !== item.phrase && (
                  <p className="text-xs text-[#6B6860] leading-relaxed">{item.example}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onToggleStatus(item.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-xl border transition-colors cursor-pointer ${
                    item.status === 'active'
                      ? 'bg-[#EDF4F0] border-[#CFE3D8] text-[#2F5D4A]'
                      : 'bg-[#FAF9F6] border-[#E6E2D9] text-[#5A574F] hover:text-[#1C1B18]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {item.status === 'active' ? 'В активе' : 'Отметить активной'}
                </button>

                <button
                  onClick={() => onRemove(item.id)}
                  className="p-2 rounded-xl text-[#9B968B] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
