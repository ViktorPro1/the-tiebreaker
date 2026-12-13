export type AnalysisMode = 'all' | 'pros-cons' | 'matrix' | 'swot';

export interface ProConItem {
  id: string;
  title: string;
  detail: string;
  weight: number; // 1 to 5
  optionName?: string;
  isCustom?: boolean;
}

export interface CriterionOptionScore {
  optionName: string;
  score: number; // 1 to 10
  note: string;
}

export interface ComparisonCriterion {
  id: string;
  name: string;
  importance: number; // 1 to 5
  rationale: string;
  scores: CriterionOptionScore[];
}

export interface SwotPoint {
  title: string;
  detail: string;
}

export interface SwotAnalysisBlock {
  targetName: string;
  strengths: SwotPoint[];
  weaknesses: SwotPoint[];
  opportunities: SwotPoint[];
  threats: SwotPoint[];
}

export interface RefinementNote {
  id: string;
  question: string;
  answer: string;
  shiftedBalance: string;
  createdAt: string;
}

export interface DecisionAnalysis {
  title: string;
  summary: string;
  decisiveFactor: string;
  options: string[];
  prosCons: {
    pros: ProConItem[];
    cons: ProConItem[];
  };
  comparisonMatrix: {
    criteria: ComparisonCriterion[];
  };
  swot: SwotAnalysisBlock[];
  reflectiveQuestions: string[];
}

export interface DecisionRecord {
  id: string;
  situation: string;
  context: string;
  inputOptions: string[];
  preferredMode: AnalysisMode;
  analysis: DecisionAnalysis;
  refinements: RefinementNote[];
  finalVerdict?: {
    chosenOption: string;
    note: string;
    decidedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}
