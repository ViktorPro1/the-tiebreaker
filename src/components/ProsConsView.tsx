import { useState } from 'react';
import { Plus, Trash2, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ProConItem } from '../types/decision';

interface ProsConsViewProps {
  pros: ProConItem[];
  cons: ProConItem[];
  options: string[];
  onUpdateWeight: (side: 'pros' | 'cons', id: string, weight: number) => void;
  onAddItem: (side: 'pros' | 'cons', title: string, detail: string, optionName?: string) => void;
  onRemoveItem: (side: 'pros' | 'cons', id: string) => void;
}

export function ProsConsView({
  pros,
  cons,
  options,
  onUpdateWeight,
  onAddItem,
  onRemoveItem,
}: ProsConsViewProps) {
  const [filterOption, setFilterOption] = useState<string>('ALL');
  const [addingSide, setAddingSide] = useState<'pros' | 'cons' | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newOptionName, setNewOptionName] = useState('');

  const filteredPros =
    filterOption === 'ALL'
      ? pros
      : pros.filter((p) => !p.optionName || p.optionName === filterOption);

  const filteredCons =
    filterOption === 'ALL'
      ? cons
      : cons.filter((c) => !c.optionName || c.optionName === filterOption);

  const prosTotal = filteredPros.reduce((sum, item) => sum + item.weight, 0);
  const consTotal = filteredCons.reduce((sum, item) => sum + item.weight, 0);
  const grandTotal = prosTotal + consTotal;
  const prosShare = grandTotal > 0 ? Math.round((prosTotal / grandTotal) * 100) : 50;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingSide || !newTitle.trim()) return;
    onAddItem(
      addingSide,
      newTitle.trim(),
      newDetail.trim() || 'Додано користувачем для уточнення балансу.',
      newOptionName || undefined,
    );
    setNewTitle('');
    setNewDetail('');
    setNewOptionName('');
    setAddingSide(null);
  };

  const renderWeightSelector = (
    side: 'pros' | 'cons',
    item: ProConItem,
  ) => (
    <div className="flex items-center gap-1" aria-label={`Вага аргументу: ${item.weight} з 5`}>
      {[1, 2, 3, 4, 5].map((level) => {
        const filled = level <= item.weight;
        return (
          <button
            key={level}
            type="button"
            onClick={() => onUpdateWeight(side, item.id, level)}
            title={`Важливість: ${level} з 5`}
            className={`h-5 w-4 rounded-xs transition-colors cursor-pointer ${
              filled
                ? side === 'pros'
                  ? 'bg-emerald-600'
                  : 'bg-rose-600'
                : 'bg-slate-200 hover:bg-slate-300'
            }`}
          />
        );
      })}
      <span className="ml-1.5 font-mono text-xs text-slate-500 tabular-nums">
        {item.weight}/5
      </span>
    </div>
  );

  const renderColumn = (
    side: 'pros' | 'cons',
    items: ProConItem[],
    totalScore: number,
  ) => {
    const isPro = side === 'pros';
    return (
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            {isPro ? (
              <ThumbsUp className="h-4 w-4 text-emerald-700" />
            ) : (
              <ThumbsDown className="h-4 w-4 text-rose-700" />
            )}
            <h3 className="text-base font-semibold text-slate-900">
              {isPro ? 'Аргументи «За»' : 'Аргументи «Проти»'}
            </h3>
          </div>
          <div className="font-mono text-xs font-medium text-slate-600 tabular-nums">
            {items.length} п. · вага {totalScore}
          </div>
        </div>

        <ul className="divide-y divide-slate-100">
          {items.length === 0 ? (
            <li className="px-5 py-8 text-center text-sm text-slate-500">
              Немає пунктів для вибраного фільтра.
            </li>
          ) : (
            items.map((item) => (
              <li key={item.id} className="group px-5 py-4 transition-colors hover:bg-slate-50/70">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {item.optionName ? (
                      <div className="mb-1 text-xs text-slate-500">
                        {item.optionName}
                        {item.isCustom ? ' · Ваш аргумент' : ''}
                      </div>
                    ) : item.isCustom ? (
                      <div className="mb-1 text-xs text-slate-500">Ваш аргумент</div>
                    ) : null}
                    <p className="text-sm font-semibold leading-snug text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(side, item.id)}
                    aria-label={`Видалити: ${item.title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Особиста вага:</span>
                  {renderWeightSelector(side, item)}
                </div>
              </li>
            ))
          )}
        </ul>

        <div className="border-t border-slate-200 px-5 py-3">
          {addingSide === side ? (
            <form onSubmit={handleCreate} className="space-y-2.5 py-1">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isPro ? 'Коротка теза «за»...' : 'Короткий ризик або мінус...'}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                required
              />
              <input
                type="text"
                value={newDetail}
                onChange={(e) => setNewDetail(e.target.value)}
                placeholder="Коротке пояснення (необовʼязково)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              {options.length > 0 ? (
                <select
                  value={newOptionName}
                  onChange={(e) => setNewOptionName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="">Загальний аргумент</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : null}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                >
                  Зберегти
                </button>
                <button
                  type="button"
                  onClick={() => setAddingSide(null)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Скасувати
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingSide(side)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isPro ? 'Додати свій аргумент «за»' : 'Додати свій аргумент «проти»'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Live Balance Summary & Option Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Зважений баланс аргументів
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Налаштовуйте вагу кожного пункту від 1 до 5, щоб побачити, куди схиляються шальки терезів.
            </p>
          </div>

          {options.length > 1 ? (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setFilterOption('ALL')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterOption === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Усі пункти
              </button>
              {options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilterOption(opt)}
                  className={`max-w-[160px] truncate rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterOption === opt
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Balance Meter */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium tabular-nums">
            <span className="text-emerald-800">
              За: {prosTotal} балів ({prosShare}%)
            </span>
            <span className="text-rose-800">
              Проти: {consTotal} балів ({100 - prosShare}%)
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-rose-100">
            <div
              className="bg-emerald-600 transition-all duration-200"
              style={{ width: `${prosShare}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2-Column Pros and Cons */}
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        {renderColumn('pros', filteredPros, prosTotal)}
        {renderColumn('cons', filteredCons, consTotal)}
      </div>
    </div>
  );
}
