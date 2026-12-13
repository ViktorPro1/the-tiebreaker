import { useState } from 'react';
import { SwotAnalysisBlock } from '../types/decision';

interface SwotViewProps {
  swotList: SwotAnalysisBlock[];
}

export function SwotView({ swotList }: SwotViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (swotList.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        SWOT-розбір для цієї ситуації недоступний.
      </div>
    );
  }

  const safeIndex = selectedIndex < swotList.length ? selectedIndex : 0;
  const activeSwot = swotList[safeIndex];

  const quadrants = [
    {
      key: 'strengths',
      title: 'Сильні сторони (Strengths)',
      subtitle: 'Внутрішні переваги та ресурси',
      headerStyle: 'bg-emerald-50/70 text-emerald-900 border-emerald-200/70',
      items: activeSwot.strengths,
    },
    {
      key: 'weaknesses',
      title: 'Слабкі сторони (Weaknesses)',
      subtitle: 'Внутрішні обмеження та вразливості',
      headerStyle: 'bg-rose-50/70 text-rose-900 border-rose-200/70',
      items: activeSwot.weaknesses,
    },
    {
      key: 'opportunities',
      title: 'Можливості (Opportunities)',
      subtitle: 'Зовнішні сприятливі фактори та ріст',
      headerStyle: 'bg-blue-50/70 text-blue-900 border-blue-200/70',
      items: activeSwot.opportunities,
    },
    {
      key: 'threats',
      title: 'Загрози (Threats)',
      subtitle: 'Зовнішні ризики та барʼєри',
      headerStyle: 'bg-amber-50/70 text-amber-950 border-amber-200/70',
      items: activeSwot.threats,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Стратегічна матриця SWOT
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Внутрішні чинники (сила та слабкості) у поєднанні із зовнішнім середовищем (можливості та загрози).
          </p>
        </div>

        {swotList.length > 1 ? (
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {swotList.map((block, idx) => (
              <button
                key={block.targetName}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`max-w-[190px] truncate rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx === safeIndex
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {block.targetName}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-xs font-medium text-slate-600">
            Обʼєкт аналізу: <span className="text-slate-900">{activeSwot.targetName}</span>
          </div>
        )}
      </div>

      {/* 2x2 SWOT Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {quadrants.map((q) => (
          <section
            key={q.key}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className={`border-b px-5 py-3.5 ${q.headerStyle}`}>
              <h3 className="text-sm font-semibold">{q.title}</h3>
              <p className="mt-0.5 text-xs opacity-80">{q.subtitle}</p>
            </div>
            <ul className="divide-y divide-slate-100">
              {q.items.map((item, idx) => (
                <li key={idx} className="px-5 py-3.5">
                  <div className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
