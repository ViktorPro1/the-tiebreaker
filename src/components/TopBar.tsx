import { Menu } from 'lucide-react';
import { AnalysisMode } from '../types/decision';

interface TopBarProps {
  hasActiveDecision: boolean;
  activeTab: AnalysisMode;
  onSelectTab: (tab: AnalysisMode) => void;
  onNewDecision: () => void;
  onOpenHistoryDrawer: () => void;
}

export function TopBar({
  hasActiveDecision,
  activeTab,
  onSelectTab,
  onNewDecision,
  onOpenHistoryDrawer,
}: TopBarProps) {
  const scrollToComposer = () => {
    const el = document.getElementById('decision-composer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavClick = (tab: AnalysisMode | 'composer') => {
    if (tab === 'composer') {
      scrollToComposer();
      return;
    }
    if (hasActiveDecision) {
      onSelectTab(tab);
      const workspace = document.getElementById('analysis-workspace');
      if (workspace) {
        workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      onSelectTab(tab);
      scrollToComposer();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark (single text element) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenHistoryDrawer}
            aria-label="Відкрити історію рішень"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            The Tiebreaker
          </a>
        </div>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Навігація по форматах аналізу"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleNavClick('composer')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            Нова дилема
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('pros-cons')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
              hasActiveDecision && activeTab === 'pros-cons'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            За і проти
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('matrix')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
              hasActiveDecision && activeTab === 'matrix'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            Матриця
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('swot')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
              hasActiveDecision && activeTab === 'swot'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            SWOT-аналіз
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewDecision}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Очистити форму
          </button>
        </div>
      </div>
    </header>
  );
}
