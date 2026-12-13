import { useState } from 'react';
import { Plus, X, ArrowRight, Loader2 } from 'lucide-react';
import { AnalysisMode } from '../types/decision';
import { DECISION_PRESETS, DecisionPreset } from '../data/presets';

interface DecisionComposerProps {
  situation: string;
  context: string;
  options: string[];
  preferredMode: AnalysisMode;
  isLoading: boolean;
  error: string | null;
  onChangeSituation: (val: string) => void;
  onChangeContext: (val: string) => void;
  onChangeOptions: (opts: string[]) => void;
  onChangeMode: (mode: AnalysisMode) => void;
  onSubmit: () => void;
  onApplyPreset: (preset: DecisionPreset) => void;
}

const MODE_OPTIONS: { id: AnalysisMode; label: string }[] = [
  { id: 'all', label: 'Комплексний розбір' },
  { id: 'pros-cons', label: 'За і проти' },
  { id: 'matrix', label: 'Порівняльна таблиця' },
  { id: 'swot', label: 'SWOT-аналіз' },
];

export function DecisionComposer({
  situation,
  context,
  options,
  preferredMode,
  isLoading,
  error,
  onChangeSituation,
  onChangeContext,
  onChangeOptions,
  onChangeMode,
  onSubmit,
  onApplyPreset,
}: DecisionComposerProps) {
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(context.trim() || options.some((o) => o.trim())),
  );

  const handleOptionChange = (idx: number, value: string) => {
    const next = [...options];
    next[idx] = value;
    onChangeOptions(next);
  };

  const handleAddOption = () => {
    if (options.length < 4) {
      onChangeOptions([...options, '']);
    }
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) {
      const next = [...options];
      next[idx] = '';
      onChangeOptions(next);
      return;
    }
    onChangeOptions(options.filter((_, i) => i !== idx));
  };

  return (
    <section
      id="decision-composer"
      className="border-b border-slate-200 bg-white px-4 py-8 sm:px-8 lg:py-10"
    >
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Зважений погляд на складне рішення
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Опишіть вашу ситуацію або дилему — система структурує аргументи «за» і «проти»,
            побудує порівняльну матрицю критеріїв та підготує SWOT-аналіз.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="mt-7 space-y-5"
        >
          {/* Main Dilemma Input */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-4">
              <label
                htmlFor="situation-input"
                className="text-sm font-semibold text-slate-900"
              >
                Ситуація або питання, щодо якого потрібно визначитися
              </label>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showAdvanced
                  ? 'Сховати варіанти та контекст'
                  : '+ Додати варіанти вибору та пріоритети'}
              </button>
            </div>
            <textarea
              id="situation-input"
              rows={4}
              value={situation}
              onChange={(e) => onChangeSituation(e.target.value)}
              placeholder="Наприклад: Чи варто зараз змінювати стабільну роботу в компанії на запуск власного проєкту або пропозицію від стартапу? Що для вас найважливіше?"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none transition-colors"
              required
            />
          </div>

          {/* Optional Options & Priorities */}
          {showAdvanced ? (
            <div className="grid gap-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2 sm:p-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Варіанти вибору (необовʼязково)
                  </span>
                  {options.length < 4 ? (
                    <button
                      type="button"
                      onClick={handleAddOption}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Варіант
                    </button>
                  ) : null}
                </div>
                <div className="space-y-2">
                  {options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Варіант ${idx + 1}`}
                        aria-label={`Варіант ${idx + 1}`}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                      {options.length > 2 || opt.trim() ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          aria-label={`Прибрати варіант ${idx + 1}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-rose-700 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="context-input"
                  className="mb-2 block text-xs font-semibold text-slate-700"
                >
                  Обмеження, бюджет або критерії (необовʼязково)
                </label>
                <textarea
                  id="context-input"
                  rows={3}
                  value={context}
                  onChange={(e) => onChangeContext(e.target.value)}
                  placeholder="Наприклад: фінансова подушка на 6 місяців, не готовий переїжджати, пріоритет — баланс роботи та життя."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          {/* Mode Selector + Submit Action */}
          <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Формат фокусу аналізу"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {MODE_OPTIONS.map((mode) => {
                const active = preferredMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeMode(mode.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={isLoading || !situation.trim()}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Аналізуємо ситуацію...</span>
                </>
              ) : (
                <>
                  <span>Проаналізувати рішення</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              {error}
            </div>
          ) : null}
        </form>

        {/* Quick starter scenarios */}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span className="font-medium text-slate-600">Швидкий старт:</span>
          {DECISION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setShowAdvanced(true);
                onApplyPreset(preset);
              }}
              className="text-left text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-700 hover:decoration-blue-400 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
