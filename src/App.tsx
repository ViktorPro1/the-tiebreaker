import { useEffect, useState } from 'react';
import {
  AnalysisMode,
  DecisionAnalysis,
  DecisionRecord,
} from './types/decision';
import { DECISION_PRESETS, DecisionPreset } from './data/presets';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { DecisionComposer } from './components/DecisionComposer';
import { AnalysisWorkspace } from './components/AnalysisWorkspace';

const STORAGE_KEY = 'the_tiebreaker_history_v1';

function loadInitialHistory(): DecisionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [history, setHistory] = useState<DecisionRecord[]>(loadInitialHistory);
  const [activeRecord, setActiveRecord] = useState<DecisionRecord | null>(() => {
    const saved = loadInitialHistory();
    return saved.length > 0 ? saved[0] : DECISION_PRESETS[0].sampleRecord;
  });

  // Composer form state
  const [situation, setSituation] = useState('');
  const [context, setContext] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [preferredMode, setPreferredMode] = useState<AnalysisMode>('all');
  const [activeTab, setActiveTab] = useState<AnalysisMode>('pros-cons');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const syncRecordUpdate = (updated: DecisionRecord) => {
    setActiveRecord(updated);
    setHistory((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      if (exists) {
        return prev.map((item) => (item.id === updated.id ? updated : item));
      }
      // If user edited a sample preset, promote it into personal history
      return [updated, ...prev];
    });
  };

  const handleAnalyze = async () => {
    if (!situation.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalyzeError(null);
    setRefineError(null);

    try {
      const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation: situation.trim(),
          context: context.trim(),
          options: cleanOptions,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.analysis) {
        throw new Error(data?.error || 'Не вдалося виконати аналіз рішення.');
      }

      const now = new Date().toISOString();
      const newRecord: DecisionRecord = {
        id: `dec-${Date.now()}`,
        situation: situation.trim(),
        context: context.trim(),
        inputOptions: cleanOptions,
        preferredMode,
        analysis: data.analysis as DecisionAnalysis,
        refinements: [],
        createdAt: now,
        updatedAt: now,
      };

      setActiveRecord(newRecord);
      setHistory((prev) => [newRecord, ...prev]);
      setActiveTab(preferredMode === 'all' ? 'pros-cons' : preferredMode);

      setTimeout(() => {
        const el = document.getElementById('analysis-workspace');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Сталася помилка під час запиту.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectPreset = (preset: DecisionPreset) => {
    setSituation(preset.situation);
    setContext(preset.context);
    setOptions(preset.options.length >= 2 ? preset.options : [...preset.options, '']);
    setActiveRecord(preset.sampleRecord);
    setAnalyzeError(null);
    setRefineError(null);
    setActiveTab('pros-cons');
  };

  const handleSelectRecord = (record: DecisionRecord) => {
    setActiveRecord(record);
    setSituation(record.situation);
    setContext(record.context);
    setOptions(
      record.inputOptions.length >= 2
        ? record.inputOptions
        : [record.inputOptions[0] || '', record.inputOptions[1] || ''],
    );
    setAnalyzeError(null);
    setRefineError(null);
    setActiveTab(record.preferredMode === 'all' ? 'pros-cons' : record.preferredMode);
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeRecord?.id === id) {
      setActiveRecord(null);
    }
  };

  const handleNewDecision = () => {
    setSituation('');
    setContext('');
    setOptions(['', '']);
    setAnalyzeError(null);
    setRefineError(null);
    const el = document.getElementById('decision-composer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      document.getElementById('situation-input')?.focus();
    }, 250);
  };

  const handleUpdateProConWeight = (
    side: 'pros' | 'cons',
    id: string,
    weight: number,
  ) => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...activeRecord.analysis,
        prosCons: {
          ...activeRecord.analysis.prosCons,
          [side]: activeRecord.analysis.prosCons[side].map((item) =>
            item.id === id ? { ...item, weight } : item,
          ),
        },
      },
    };
    syncRecordUpdate(updated);
  };

  const handleAddProConItem = (
    side: 'pros' | 'cons',
    title: string,
    detail: string,
    optionName?: string,
  ) => {
    if (!activeRecord) return;
    const newItem = {
      id: `custom-${Date.now()}`,
      title,
      detail,
      weight: 3,
      optionName,
      isCustom: true,
    };
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...activeRecord.analysis,
        prosCons: {
          ...activeRecord.analysis.prosCons,
          [side]: [...activeRecord.analysis.prosCons[side], newItem],
        },
      },
    };
    syncRecordUpdate(updated);
  };

  const handleRemoveProConItem = (side: 'pros' | 'cons', id: string) => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...activeRecord.analysis,
        prosCons: {
          ...activeRecord.analysis.prosCons,
          [side]: activeRecord.analysis.prosCons[side].filter(
            (item) => item.id !== id,
          ),
        },
      },
    };
    syncRecordUpdate(updated);
  };

  const handleUpdateCriterionImportance = (
    criterionId: string,
    importance: number,
  ) => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...activeRecord.analysis,
        comparisonMatrix: {
          criteria: activeRecord.analysis.comparisonMatrix.criteria.map((c) =>
            c.id === criterionId ? { ...c, importance } : c,
          ),
        },
      },
    };
    syncRecordUpdate(updated);
  };

  const handleUpdateCriterionScore = (
    criterionId: string,
    optionName: string,
    score: number,
  ) => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...activeRecord.analysis,
        comparisonMatrix: {
          criteria: activeRecord.analysis.comparisonMatrix.criteria.map((c) => {
            if (c.id !== criterionId) return c;
            const hasOption = c.scores.some((s) => s.optionName === optionName);
            const nextScores = hasOption
              ? c.scores.map((s) =>
                  s.optionName === optionName ? { ...s, score } : s,
                )
              : [...c.scores, { optionName, score, note: '' }];
            return { ...c, scores: nextScores };
          }),
        },
      },
    };
    syncRecordUpdate(updated);
  };

  const handleSubmitRefinement = async (question: string): Promise<boolean> => {
    if (!activeRecord) return false;
    setIsRefining(true);
    setRefineError(null);

    try {
      const res = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation: activeRecord.situation,
          options: activeRecord.analysis.options,
          summary: activeRecord.analysis.summary,
          question,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.refinement) {
        throw new Error(data?.error || 'Не вдалося опрацювати уточнення.');
      }

      const newNote = {
        id: `ref-${Date.now()}`,
        question,
        answer: data.refinement.answer as string,
        shiftedBalance: data.refinement.shiftedBalance as string,
        createdAt: new Date().toISOString(),
      };

      const updated: DecisionRecord = {
        ...activeRecord,
        updatedAt: new Date().toISOString(),
        refinements: [newNote, ...activeRecord.refinements],
      };
      syncRecordUpdate(updated);
      return true;
    } catch (err) {
      setRefineError(
        err instanceof Error ? err.message : 'Помилка під час перевірки умови.',
      );
      return false;
    } finally {
      setIsRefining(false);
    }
  };

  const handleSaveVerdict = (chosenOption: string, note: string) => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      finalVerdict: {
        chosenOption,
        note,
        decidedAt: new Date().toISOString(),
      },
    };
    syncRecordUpdate(updated);
  };

  const handleClearVerdict = () => {
    if (!activeRecord) return;
    const updated: DecisionRecord = {
      ...activeRecord,
      updatedAt: new Date().toISOString(),
      finalVerdict: undefined,
    };
    syncRecordUpdate(updated);
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        hasActiveDecision={Boolean(activeRecord)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewDecision={handleNewDecision}
        onOpenHistoryDrawer={() => setMobileDrawerOpen(true)}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        <Sidebar
          history={history}
          activeRecordId={activeRecord?.id ?? null}
          onSelectRecord={handleSelectRecord}
          onDeleteRecord={handleDeleteRecord}
          onSelectPreset={handleSelectPreset}
          mobileOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />

        <main className="min-w-0 flex-1 pb-16">
          <DecisionComposer
            situation={situation}
            context={context}
            options={options}
            preferredMode={preferredMode}
            isLoading={isAnalyzing}
            error={analyzeError}
            onChangeSituation={setSituation}
            onChangeContext={setContext}
            onChangeOptions={setOptions}
            onChangeMode={(mode) => {
              setPreferredMode(mode);
              if (mode !== 'all') setActiveTab(mode);
            }}
            onSubmit={handleAnalyze}
            onApplyPreset={handleSelectPreset}
          />

          <AnalysisWorkspace
            record={activeRecord}
            activeTab={activeTab}
            isLoading={isAnalyzing}
            isRefining={isRefining}
            refineError={refineError}
            onSelectTab={setActiveTab}
            onUpdateProConWeight={handleUpdateProConWeight}
            onAddProConItem={handleAddProConItem}
            onRemoveProConItem={handleRemoveProConItem}
            onUpdateCriterionImportance={handleUpdateCriterionImportance}
            onUpdateCriterionScore={handleUpdateCriterionScore}
            onSubmitRefinement={handleSubmitRefinement}
            onSaveVerdict={handleSaveVerdict}
            onClearVerdict={handleClearVerdict}
          />
        </main>
      </div>
    </div>
  );
}
