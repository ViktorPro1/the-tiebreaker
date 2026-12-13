import { useState } from 'react';
import { Search, Trash2, X, Check } from 'lucide-react';
import { DecisionRecord } from '../types/decision';
import { DECISION_PRESETS, DecisionPreset } from '../data/presets';

interface SidebarProps {
  history: DecisionRecord[];
  activeRecordId: string | null;
  onSelectRecord: (record: DecisionRecord) => void;
  onDeleteRecord: (id: string) => void;
  onSelectPreset: (preset: DecisionPreset) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function Sidebar({
  history,
  activeRecordId,
  onSelectRecord,
  onDeleteRecord,
  onSelectPreset,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [query, setQuery] = useState('');

  const filteredHistory = history.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.analysis.title.toLowerCase().includes(q) ||
      item.situation.toLowerCase().includes(q) ||
      item.analysis.options.some((opt) => opt.toLowerCase().includes(q))
    );
  });

  const content = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden">
        <span className="text-sm font-semibold text-slate-900">Журнал рішень</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Закрити панель"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search */}
      <div className="border-b border-slate-200 p-4">
        <label htmlFor="history-search" className="sr-only">
          Пошук у журналі рішень
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="history-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук у рішеннях..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Saved Decision History */}
        <section aria-labelledby="history-heading">
          <div className="mb-2.5 flex items-center justify-between">
            <h2
              id="history-heading"
              className="text-xs font-semibold text-slate-500"
            >
              Ваші розбори ({history.length})
            </h2>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-500">
              {history.length === 0
                ? 'Тут зберігатимуться ваші проаналізовані дилеми та зафіксовані вердикти.'
                : 'За цим запитом нічого не знайдено.'}
            </div>
          ) : (
            <ul className="space-y-1.5">
              {filteredHistory.map((item) => {
                const isActive = item.id === activeRecordId;
                return (
                  <li key={item.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRecord(item);
                        onCloseMobile();
                      }}
                      className={`w-full rounded-lg border px-3 py-2.5 pr-9 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                          : 'border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="truncate text-sm font-medium text-slate-900">
                        {item.analysis.title}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                        <span>{formatShortDate(item.updatedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.analysis.options.length} вар.</span>
                        {item.finalVerdict ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700">
                              <Check className="h-3 w-3" />
                              Вирішено
                            </span>
                          </>
                        ) : null}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRecord(item.id);
                      }}
                      aria-label={`Видалити ${item.analysis.title}`}
                      className="absolute right-2 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-700 group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Ready-to-try Presets */}
        <section aria-labelledby="presets-heading" className="border-t border-slate-200 pt-5">
          <h2
            id="presets-heading"
            className="mb-2.5 text-xs font-semibold text-slate-500"
          >
            Типові ситуації для прикладу
          </h2>
          <ul className="space-y-2">
            {DECISION_PRESETS.map((preset) => {
              const isSelected = activeRecordId === preset.sampleRecord.id;
              return (
                <li key={preset.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      onCloseMobile();
                    }}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs text-slate-500">{preset.category}</div>
                    <div className="mt-0.5 text-sm font-medium leading-snug text-slate-900">
                      {preset.label}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[280px] shrink-0 border-r border-slate-200 bg-white">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{content}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] border-r border-slate-200 bg-white">
            {content}
          </div>
        </div>
      ) : null}
    </>
  );
}
