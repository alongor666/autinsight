// src/lib/types.ts

export type KpiKey = 
  | 'premium_written' | 'premium_earned' | 'total_loss_amount' | 'claim_count' 
  | 'expense_amount' | 'avg_premium_per_policy' | 'policy_count' 
  | 'premium_earned_ratio' | 'expense_ratio' | 'loss_ratio' | 'avg_loss_per_case' 
  | 'claim_frequency' | 'variable_cost_ratio' | 'marginal_contribution_ratio' 
  | 'marginal_contribution_amount' | 'premium_share' | 'avg_commercial_index'
  | 'avg_expense_per_policy'
  | 'expense_amount_raw'
  // 新增单均边贡额
  | 'avg_marginal_contribution_per_policy'

  // 主进度指标
  | 'premium_time_progress_achievement_rate'
  | 'policy_count_time_progress_achievement_rate'
  
  // 过程因子指标 (用于表格展示)
  | 'time_progress'
  | 'annual_premium_target'
  | 'premium_achievement_rate_ytd'
  | 'annual_policy_count_target'
  | 'policy_count_achievement_rate_ytd'
  | 'premium_gap'
  | 'latest_week_policy_count'
  | 'latest_week_avg_premium'

  // 年初目标相关
  | 'initial_annual_premium_target'
  | 'initial_premium_achievement_rate_ytd'
  | 'initial_premium_gap';


export type KpiType = 'amount' | 'ratio' | 'count' | 'average' | 'index';
export type KpiChangeDirection = 'positive' | 'negative';

export interface Kpi {
  id: KpiKey;
  name: string;
  shortName?: string;
  unit: '万元' | '元' | '件' | '%' | '-';
  type: KpiType;
  positiveChangeIs: 'increase' | 'decrease';
  description: string;
}

export interface RawBusinessData {
  period_id: string;
  period_label: string;
  business_type: string;
  premium_written: number;
  avg_premium_per_policy: number;
  premium_earned: number;
  // claim_frequency is no longer expected from raw data, it will be calculated
  claim_count: number;
  avg_loss_per_case: number; // This is also calculated, but keeping it for now if source provides it
  total_loss_amount: number;
  // loss_ratio is also calculated
  expense_ratio: number;
  // variable_cost_ratio is calculated
  avg_commercial_index: number;
  expense_amount_raw: number;
  totals_for_period?: string; // JSON string
}

export type KpiValues = {
  [key in KpiKey | string]: number;
};

export interface ProcessedBusinessData {
  businessType: string;
  kpis: KpiValues;
  vcr: number; // for color coding
}

export interface PeriodSummary {
  periodId: string;
  kpis: KpiValues;
  dynamicKpiId: KpiKey; 
  byBusinessType: ProcessedBusinessData[];
}

export interface DashboardData {
  byBusinessType: ProcessedBusinessData[];
  summary: PeriodSummary;
  compareSummary: PeriodSummary;
  popSummary: PeriodSummary | null;
}

export interface TrendData {
  periodId: string;
  periodLabel: string;
  endDate: string;
  ytd_kpis: KpiValues;
  pop_kpis: KpiValues;
  ytd_byBusinessType: ProcessedBusinessData[];
  pop_byBusinessType: ProcessedBusinessData[];
  vcr: number; // For color coding bars in trend chart
}

export type AnalysisMode = 'ytd' | 'pop' | 'comparison';
export type ActiveView = 'kpi' | 'thematic' | 'multi-dimensional' | 'targets' | 'forecast' | 'upload';
export type ActiveSubView = 'settings' | 'forecast';


export interface DashboardState {
  status: 'initial' | 'ready' | 'loading' | 'error';
  rawData: RawBusinessData[] | null;
  error: string | null;
  periods: { id: string, label: string }[];
  businessTypes: string[];
  currentPeriodId: string | null;
  comparePeriodId: string | null;
  analysisMode: AnalysisMode;
  selectedBusinessTypes: string[];
  processedData: DashboardData | null;
  trendData: TrendData[] | null;
  fullYearTrendData: TrendData[] | null;
  activeView: ActiveView;
  activeSubView: ActiveSubView;
  premiumTargetState: PremiumTargetState;
  forecastAssumptions?: ForecastAssumptions;
}

export interface DashboardActions {
  setPeriod: (periodId: string) => void;
  setComparePeriod: (periodId: string) => void;
  setAnalysisMode: (mode: AnalysisMode) => void;
  setSelectedBusinessTypes: (types: string[]) => void;
  setActiveView: (view: ActiveView, options?: { subView?: ActiveSubView }) => void;
  setActiveSubView: (subView: ActiveSubView) => void;
  setForecastAssumptions: (assumptions: ForecastAssumptions) => void;
  reset: () => void;
  setPremiumTargetState: (state: PremiumTargetState) => void;
  setRawData: (data: RawBusinessData[], fileName: string) => void;
  // This is now exposed for the initializer to perform its one-time setup
  setState: React.Dispatch<React.SetStateAction<DashboardState>>;
}

// =================================================================
// Types for Structured AI Diagnostic Report
// =================================================================

export interface DiagnosticFinding {
  kpiId: KpiKey;
  finding: string; // e.g., "满期赔付率恶化"
  changeDescription: string; // e.g., "+5.2 p.p. (+8.1%)"
}

export interface Contributor {
  businessType: string;
  currentValue: number;
  previousValue: number;
  diff: number;
  changeDescription: string;
  premiumDriverAnalysis?: PremiumDriverAnalysis;
}

export interface PremiumDriverAnalysis {
    insight: string;
    details: ContributorDetail[];
}

export interface ContributorDetail {
    kpiId: KpiKey;
    change: string;
    changePerc: string;
    isBetter: boolean | null;
    diff: number;
}


export interface AnalysisStep {
  kpiId: KpiKey;
  insight: string; // e.g., "恶化的主因在于总赔款（分子）增长过快"
  contributors?: Contributor[];
  subAnalysis?: AnalysisStep; // For "5-Why" style drill-down
  premiumDriverAnalysis?: boolean; // Flag to trigger 3rd level analysis
}

export interface DiagnosticReport {
  primaryFinding: DiagnosticFinding;
  rootCauseAnalysis: AnalysisStep;
  nextSteps: {
      title: string;
      suggestions: string[];
  };
}


// =================================================================
// Types for Thematic Analysis Section
// =================================================================

export type LossRatioStatus = 'excellent' | 'healthy' | 'warning' | 'danger' | 'high_danger' | 'neutral';

export interface LossRatioByBiz {
  businessType: string;
  lossRatio: number;
  status: LossRatioStatus;
  isWorsened: boolean | null;
}

export type PremiumProgressStatus = 'excellent' | 'healthy' | 'warning' | 'danger' | 'high_danger' | 'neutral';


// =================================================================
// Types for Premium Target Management
// =================================================================
export interface PremiumTarget {
  [businessType: string]: number;
}

export interface TargetVersion {
  id: string;
  name: string;
  createdAt: string; // ISO date string
  targets: PremiumTarget;
}

export interface PremiumTargetState {
  versions: TargetVersion[];
  activeVersionId: string | null;
  initialVersionId: string | null; // ID of the locked "initial" version
}

// =================================================================
// Types for Forecast Section
// =================================================================
export type PremiumForecastLogic = 'continue_progress' | 'daily_platform' | 'achieve_initial' | 'achieve_adjusted';
export type PremiumBreakdownLogic = 'ytd_share' | 'pop_share' | 'adjusted_target_share' | 'initial_target_share';

export type EarnedPremiumForecastLogic = 'current_rate' | 'user_defined' | undefined;
export type ExpenseForecastLogic = 'current_rate' | 'user_defined' | undefined;
export type LossForecastLogic = 'current_rate' | 'user_defined' | undefined;

export interface ForecastAssumptions {
  // Step 1: Premium Written
  targetDate: Date | undefined;
  premiumForecastLogic: PremiumForecastLogic;
  dailyPlatformPremium: number;
  premiumBreakdownLogic: PremiumBreakdownLogic;
  // Step 2: Earned Premium
  earnedPremiumForecastLogic: EarnedPremiumForecastLogic;
  userDefinedEarnedByBiz: { [businessType: string]: number };
  // Step 3: Expense
  expenseForecastLogic: ExpenseForecastLogic;
  userDefinedExpenseByBiz: { [businessType: string]: number };
  // Step 4: Loss
  lossForecastLogic: LossForecastLogic;
  userDefinedLossByBiz: { [businessType: string]: number };
}


export interface ForecastResult {
    summary: PeriodSummary;
    byBusinessType: ProcessedBusinessData[];
    basePeriodId: string;
    baseSummary: PeriodSummary;
}
