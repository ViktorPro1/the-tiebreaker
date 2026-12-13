import { useState } from 'react';
import {
  Check,
  Copy,
  HelpCircle,
  Loader2,
  Send,
  Scale,
} from 'lucide-react';
import { AnalysisMode, DecisionRecord } from '../types/decision';
import { ProsConsView } from './ProsConsView';
import { ComparisonMatrixView } from './ComparisonMatrixView';
import { SwotView } from './SwotView';

interface AnalysisWorkspaceProps {
  record: DecisionRecord | null;
  activeTab: AnalysisMode;
  isLoading: boolean;
  isRefining: boolean;
  refineError: string | null;
  onSelectTab: (tab: AnalysisMode) => void;
  onUpdateProConWeight: (side: 'pros' | 'cons', id: string, weight: number) => void;
  onAddProConItem: (
    side: 'pros' | 'cons',
    title: string,
    detail: string,
    optionName?: string,
  ) => void;
  onRemoveProConItem: (side: 'pros' | 'cons', id: string) => void;
  onUpdateCriterionImportance: (criterionId: string, importance: number) => void;
  onUpdateCriterionScore: (
    criterionId: string,
    optionName: string,
    score: number,
  ) => void;
  onSubmitRefinement: (question: string) => Promise<boolean>;
  onSaveVerdict: (chosenOption: string, note: string) => void;
  onClearVerdict: () => void;
}

const VIEW_TABS: { id: AnalysisMode; label: string }[] = [
  { id: 'pros-cons', label: 'За і проти' },
  { id: 'matrix', label: 'Порівняльна таблиця' },
  { id: 'swot', label: 'SWOT-аналіз' },
  { id: 'all', label: 'Усі формати' },
];

function formatFullDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AnalysisWorkspace({
  record,
  activeTab,
  isLoading,
  isRefining,
  refineError,
  onSelectTab,
  onUpdateProConWeight,
  onAddProConItem,
  onRemoveProConItem,
  onUpdateCriterionImportance,
  onUpdateCriterionScore,
  onSubmitRefinement,
  onSaveVerdict,
  onClearVerdict,
}: AnalysisWorkspaceProps) {
  const [refineInput, setRefineInput] = useState('');
  const [verdictOption, setVerdictOption] = useState('');
  const [verdictNote, setVerdictNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return (
      <section
        id="analysis-workspace"
        aria-busy="true"
        className="mx-auto max-w-4xl px-4 py-10 sm:px-8"
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-16 w-full animate-pulse rounded bg-slate-200" />
          </div>
          <div className="h-24 w-full animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </div>
      </section>
    );
  }

  if (!record) {
    return (
      <section
        id="analysis-workspace"
        className="mx-auto max-w-4xl px-4 py-12 sm:px-8"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Scale className="h-5 w-5 text-blue-700" />
            <h2 className="font-serif text-xl font-bold">
              Як працює The Tiebreaker
            </h2>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Введіть вашу ситуацію вище або оберіть готовий сценарій ліворуч, щоб отримати
            тривимірний розбір дилеми:
          </p>

          <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-3">
            <div>
              <div className="text-xs font-semibold text-slate-500">01. Баланс</div>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                Зважені «За і проти»
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Список сильних аргументів і ризиків із можливістю міняти їхню вагу під ваші цінності.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">02. Порівняння</div>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                Матриця критеріїв
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Оцінка кожного варіанту за ключовими факторами з автоматичним підрахунком індексу.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">03. Стратегія</div>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                SWOT-розбір
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Сильні й слабкі сторони, зовнішні можливості та загрози для тверезої оцінки ризиків.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { analysis } = record;
  const effectiveVerdictOption =
    verdictOption || record.finalVerdict?.chosenOption || analysis.options[0] || '';

  const handleCopyMarkdown = async () => {
    const lines: string[] = [
      `# ${analysis.title}`,
      '',
      `**Ситуація:** ${record.situation}`,
      '',
      `**Резюме:** ${analysis.summary}`,
      `**Вирішальний фактор:** ${analysis.decisiveFactor}`,
      '',
      '## Аргументи «За»',
      ...analysis.prosCons.pros.map(
        (p) => `- **${p.title}** (вага ${p.weight}/5): ${p.detail}`,
      ),
      '',
      '## Аргументи «Проти»',
      ...analysis.prosCons.cons.map(
        (c) => `- **${c.title}** (вага ${c.weight}/5): ${c.detail}`,
      ),
      '',
      '## Контрольні запитання',
      ...analysis.reflectiveQuestions.map((q, i) => `${i + 1}. ${q}`),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleRefineFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refineInput.trim() || isRefining) return;
    const ok = await onSubmitRefinement(refineInput.trim());
    if (ok) {
      setRefineInput('');
    }
  };

  return (
    <section
      id="analysis-workspace"
      className="mx-auto max-w-4xl px-4 py-8 sm:px-8 lg:py-10 space-y-8"
    >
      {/* Executive Header & Decisive Factor */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>{formatFullDate(record.updatedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.options.join(' vs ')}</span>
            {record.finalVerdict ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700">
                  Обрано: {record.finalVerdict.chosenOption}
                </span>
              </>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span>Скопійовано</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                <span>Копіювати розбір</span>
              </>
            )}
          </button>
        </div>

        <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
          {analysis.title}
        </h2>

        <p className="text-base leading-relaxed text-slate-700">{analysis.summary}</p>

        {/* Decisive Factor Box (1px hairline border, no border-l-4) */}
        <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 px-5 py-4">
          <div className="text-xs font-semibold text-blue-900">
            Що схилить шальки терезів
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">
            {analysis.decisiveFactor}
          </p>
        </div>
      </header>

      {/* Format Switcher Tabs */}
      <div className="border-b border-slate-200 pb-4">
        <div
          role="tablist"
          aria-label="Формат відображення аналізу"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {VIEW_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => onSelectTab(tab.id)}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Analysis Views */}
      <div className="space-y-10">
        {activeTab === 'pros-cons' || activeTab === 'all' ? (
          <ProsConsView
            pros={analysis.prosCons.pros}
            cons={analysis.prosCons.cons}
            options={analysis.options}
            onUpdateWeight={onUpdateProConWeight}
            onAddItem={onAddProConItem}
            onRemoveItem={onRemoveProConItem}
          />
        ) : null}

        {activeTab === 'matrix' || activeTab === 'all' ? (
          <ComparisonMatrixView
            options={analysis.options}
            criteria={analysis.comparisonMatrix.criteria}
            onUpdateImportance={onUpdateCriterionImportance}
            onUpdateScore={onUpdateCriterionScore}
          />
        ) : null}

        {activeTab === 'swot' || activeTab === 'all' ? (
          <SwotView swotList={analysis.swot} />
        ) : null}
      </div>

      {/* Reflective Questions */}
      {analysis.reflectiveQuestions.length > 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-slate-900">
            <HelpCircle className="h-4 w-4 text-blue-700" />
            <h3 className="text-sm font-semibold">
              3 запитання для перевірки інтуїції
            </h3>
          </div>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
            {analysis.reflectiveQuestions.map((q, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-slate-400 pt-0.5 tabular-nums">
                  0{idx + 1}.
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* Interactive "What If" Stress-Test / Refinement */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Перевірити умову або сценарій «А що як...»
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Задайте додаткове обмеження чи запитання до цієї ситуації, щоб перевірити, як зміниться баланс.
          </p>
        </div>

        <form onSubmit={handleRefineFormSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={refineInput}
            onChange={(e) => setRefineInput(e.target.value)}
            placeholder="Наприклад: А що, якщо додати умову переїзду через 6 місяців?"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={isRefining || !refineInput.trim()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isRefining ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Перевіряємо...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Запитати</span>
              </>
            )}
          </button>
        </form>

        {refineError ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
            {refineError}
          </div>
        ) : null}

        {record.refinements.length > 0 ? (
          <div className="divide-y divide-slate-100 border-t border-slate-200 pt-2">
            {record.refinements.map((ref) => (
              <div key={ref.id} className="py-4 space-y-1.5">
                <div className="text-xs font-semibold text-slate-900">
                  Запитання: {ref.question}
                </div>
                <p className="text-sm leading-relaxed text-slate-700">{ref.answer}</p>
                <p className="text-xs font-medium text-blue-800">
                  Вплив на баланс: {ref.shiftedBalance}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Final Decision Lock-in */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        {record.finalVerdict ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="text-xs font-semibold text-emerald-800">
                Зафіксоване рішення
              </div>
              <div className="mt-1 font-serif text-xl font-bold text-slate-900">
                {record.finalVerdict.chosenOption}
              </div>
              {record.finalVerdict.note ? (
                <p className="mt-1.5 text-sm text-slate-600">
                  {record.finalVerdict.note}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClearVerdict}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Переглянути вибір
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!effectiveVerdictOption) return;
              onSaveVerdict(effectiveVerdictOption, verdictNote.trim());
              setVerdictNote('');
            }}
            className="space-y-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Зафіксувати остаточний вибір у журналі
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Збережіть ваше рішення та коротку причину — це допоможе оцінювати результати з часом.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={effectiveVerdictOption}
                onChange={(e) => setVerdictOption(e.target.value)}
                aria-label="Обраний варіант"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                {analysis.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={verdictNote}
                onChange={(e) => setVerdictNote(e.target.value)}
                placeholder="Чому саме це рішення? (необовʼязково)"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Зафіксувати рішення</span>
            </button>
          </form>
        )}
      </section>
    </section>
  );
}
