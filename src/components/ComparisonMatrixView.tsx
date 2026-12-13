import { Trophy } from 'lucide-react';
import { ComparisonCriterion } from '../types/decision';

interface ComparisonMatrixViewProps {
  options: string[];
  criteria: ComparisonCriterion[];
  onUpdateImportance: (criterionId: string, importance: number) => void;
  onUpdateScore: (criterionId: string, optionName: string, score: number) => void;
}

export function ComparisonMatrixView({
  options,
  criteria,
  onUpdateImportance,
  onUpdateScore,
}: ComparisonMatrixViewProps) {
  const optionTotals = options.map((opt) => {
    let weightedSum = 0;
    let maxPossible = 0;
    for (const c of criteria) {
      const match = c.scores.find((s) => s.optionName === opt);
      const val = match ? match.score : 5;
      weightedSum += val * c.importance;
      maxPossible += 10 * c.importance;
    }
    const normalized100 = maxPossible > 0 ? Math.round((weightedSum / maxPossible) * 100) : 0;
    return {
      optionName: opt,
      weightedSum,
      normalized100,
    };
  });

  const highestWeighted = Math.max(...optionTotals.map((t) => t.weightedSum), 0);
  const leaders = optionTotals.filter((t) => t.weightedSum === highestWeighted);
  const isTie = leaders.length > 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Порівняльна матриця критеріїв
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Змінюйте важливість критерію (1–5) або коригуйте оцінку варіанту (1–10) — підсумковий бал перераховується миттєво.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-700">
          {isTie ? (
            <span>Нічия за критеріями</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-emerald-800">
              <Trophy className="h-3.5 w-3.5" />
              Лідер матриці: {leaders[0]?.optionName}
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <th className="w-[30%] px-5 py-3.5">Критерій вибору</th>
              <th className="w-[14%] px-4 py-3.5 text-center">Важливість</th>
              {options.map((opt) => (
                <th key={opt} className="px-4 py-3.5">
                  {opt}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {criteria.map((criterion) => (
              <tr key={criterion.id} className="align-top transition-colors hover:bg-slate-50/50">
                <td className="px-5 py-4">
                  <div className="font-semibold text-slate-900">{criterion.name}</div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-500">
                    {criterion.rationale}
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onUpdateImportance(criterion.id, lvl)}
                        aria-label={`Важливість ${lvl} з 5`}
                        className={`h-5 w-5 rounded-xs font-mono text-xs transition-colors tabular-nums cursor-pointer ${
                          lvl === criterion.importance
                            ? 'bg-slate-900 font-semibold text-white'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </td>
                {options.map((opt) => {
                  const scoreItem = criterion.scores.find(
                    (s) => s.optionName === opt,
                  );
                  const val = scoreItem?.score ?? 5;
                  return (
                    <td key={opt} className="px-4 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-base font-semibold tabular-nums ${
                            val >= 8
                              ? 'text-emerald-700'
                              : val <= 4
                                ? 'text-rose-700'
                                : 'text-slate-900'
                          }`}
                        >
                          {val}/10
                        </span>
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={val}
                          aria-label={`Оцінка для ${opt} за критерієм ${criterion.name}`}
                          onChange={(e) =>
                            onUpdateScore(criterion.id, opt, Number(e.target.value))
                          }
                          className="h-1.5 w-20 accent-slate-900 cursor-pointer"
                        />
                      </div>
                      {scoreItem?.note ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {scoreItem.note}
                        </p>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50/90">
              <td className="px-5 py-4 text-sm font-semibold text-slate-900" colSpan={2}>
                Підсумковий зважений індекс (зі 100)
              </td>
              {optionTotals.map((tot) => {
                const isWinner = !isTie && tot.weightedSum === highestWeighted;
                return (
                  <td
                    key={tot.optionName}
                    className={`px-4 py-4 ${isWinner ? 'bg-emerald-50/60' : ''}`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums ${
                          isWinner ? 'text-emerald-800' : 'text-slate-900'
                        }`}
                      >
                        {tot.normalized100}
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        ({tot.weightedSum} зваж. б.)
                      </span>
                    </div>
                    {isWinner ? (
                      <div className="mt-0.5 text-xs font-semibold text-emerald-800">
                        Найвищий результат
                      </div>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
