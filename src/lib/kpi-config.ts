// src/lib/kpi-config.ts
import type { Kpi, KpiKey } from './types';

// =================================================================
// 布局定义 (Layout Definitions) - CRITICAL: DEFINE INDEPENDENTLY
// =================================================================

// 定义预测结果表格要展示的列。
// KEY FIX: This is now defined explicitly and independently to break the dependency cycle.
// It contains only the specific columns required for the forecast view.
export const FORECAST_COLUMNS: (KpiKey | 'business_type')[] = [
    'business_type',
    'premium_time_progress_achievement_rate',
    'marginal_contribution_ratio',
    'loss_ratio',
    'expense_ratio',
    'premium_written',
    'marginal_contribution_amount',
    'expense_amount_display',
    'total_loss_amount',
    'policy_count',
    'avg_premium_per_policy',
    'avg_loss_per_case',
];

// =================================================================
// 指标定义 (KPI Dictionary) - The single source of truth for all KPI metadata.
// =================================================================
export const KPIS: Record<KpiKey | string, Kpi> = {
  // 核心KPIs
  premium_written: { id: 'premium_written', name: '签单保费', shortName: '签单保费', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '统计周期内承保的保费总额。' },
  premium_earned: { id: 'premium_earned', name: '满期保费', shortName: '满期保费', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '已赚取的保费部分，反映真实收入。' },
  total_loss_amount: { id: 'total_loss_amount', name: '已报告赔款', shortName: '已报告赔款', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '已发生的赔款总额。' },
  claim_count: { id: 'claim_count', name: '赔案件数', shortName: '赔案件数', unit: '件', type: 'count', positiveChangeIs: 'decrease', description: '已报案的案件数量。' },
  
  expense_amount_display: { id: 'expense_amount_display', name: '费用额', shortName: '费用额', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '统计周期内发生的费用总额。计算方式: 原始费用额(万元)。' },
  expense_amount_raw: { id: 'expense_amount_raw', name: '原始费用额', shortName: '原始费用额', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '从源数据获取的以“万元”为单位的费用总额。' },
  
  avg_premium_per_policy: { id: 'avg_premium_per_policy', name: '单均保费', shortName: '单均保费', unit: '元', type: 'average', positiveChangeIs: 'increase', description: '每张保单的平均保费。' },
  policy_count: { id: 'policy_count', name: '保单件数', shortName: '保单件数', unit: '件', type: 'count', positiveChangeIs: 'increase', description: '承保的保单总数量。' },
  
  premium_earned_ratio: { id: 'premium_earned_ratio', name: '满期率', shortName: '满期率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '满期保费占签单保费的比例。' },
  expense_ratio: { id: 'expense_ratio', name: '费用率', shortName: '费用率', unit: '%', type: 'ratio', positiveChangeIs: 'decrease', description: '计算方式: (原始费用额(万元) / 签单保费(万元)) * 100。' },
  loss_ratio: { id: 'loss_ratio', name: '满期赔付率', shortName: '赔付率', unit: '%', type: 'ratio', positiveChangeIs: 'decrease', description: '已报告赔款占满期保费的比例，核心亏损指标。' },
  
  avg_loss_per_case: { id: 'avg_loss_per_case', name: '案均赔款', shortName: '案均赔款', unit: '元', type: 'average', positiveChangeIs: 'decrease', description: '平均每起案件的赔付金额。' },
  claim_frequency: { id: 'claim_frequency', name: '满期出险率', shortName: '出险率', unit: '%', type: 'ratio', positiveChangeIs: 'decrease', description: '赔案数量相对于风险单位的比率。' },
  
  variable_cost_ratio: { id: 'variable_cost_ratio', name: '变动成本率', shortName: '变动成本率', unit: '%', type: 'ratio', positiveChangeIs: 'decrease', description: '满期赔付率与费用率之和，衡量业务直接成本。' },
  marginal_contribution_ratio: { id: 'marginal_contribution_ratio', name: '满期边贡率', shortName: '边贡率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '1 - 变动成本率，衡量业务盈利空间。' },
  marginal_contribution_amount: { id: 'marginal_contribution_amount', name: '满期边贡额', shortName: '边贡额', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '满期保费乘以满期边贡率，核心利润指标。' },
  
  avg_expense_per_policy: { id: 'avg_expense_per_policy', name: '单均费用', shortName: '单均费用', unit: '元', type: 'average', positiveChangeIs: 'decrease', description: '平均每张保单的费用额。计算方式: (原始费用额(万元) * 10000) / 保单件数。' },
  avg_marginal_contribution_per_policy: { id: 'avg_marginal_contribution_per_policy', name: '单均边贡额', shortName: '单均边贡', unit: '元', type: 'average', positiveChangeIs: 'increase', description: '平均每张保单的边际贡献额。' },
  
  // 动态/内部 KPIs
  premium_share: { id: 'premium_share', name: '保费占比', shortName: '保费占比', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '当前业务范围签单保费占总保费的比例。' },
  
  // 核心战略KPI
  premium_time_progress_achievement_rate: { 
    id: 'premium_time_progress_achievement_rate', 
    name: '保费时间进度达成率', 
    shortName: '时间进度达成率', 
    unit: '%', 
    type: 'ratio', 
    positiveChangeIs: 'increase', 
    description: 'YTD模式: (年度保费达成率 / 年度时间进度) * 100； PoP模式: (当周增量 / (年度目标/52)) * 100'
  },
   policy_count_time_progress_achievement_rate: {
    id: 'policy_count_time_progress_achievement_rate',
    name: '件数时间进度达成率',
    shortName: '件数进度达成率',
    unit: '%',
    type: 'ratio',
    positiveChangeIs: 'increase',
    description: '衡量保单件数增长速度与时间流逝速度的对比。计算逻辑同保费时间进度达成率。'
  },

  // 过程因子指标 (用于表格展示)
  time_progress: { id: 'time_progress', name: '时间进度', shortName: '时间进度', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '年度时间流逝百分比，基于精确的周结束日计算。' },
  annual_premium_target: { id: 'annual_premium_target', name: '年度保费目标', shortName: '年度目标', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '设定的年度签单保费目标。' },
  premium_achievement_rate_ytd: { id: 'premium_achievement_rate_ytd', name: '年度保费达成率', shortName: '年度达成率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '累计签单保费占年度目标的百分比。' },
  annual_policy_count_target: { id: 'annual_policy_count_target', name: '年度件数目标', shortName: '年度件数目标', unit: '件', type: 'count', positiveChangeIs: 'increase', description: '根据保费目标和最新单均保费动态计算出的年度保单件数目标。' },
  policy_count_achievement_rate_ytd: { id: 'policy_count_achievement_rate_ytd', name: '年度件数达成率', shortName: '年度件数达成率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '累计保单件数占年度件数目标的百分比。' },
  premium_gap: { id: 'premium_gap', name: '保费缺口', shortName: '缺口', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '目标值与达成值之间的差距。' },
  latest_week_policy_count: { id: 'latest_week_policy_count', name: '最新周件数', shortName: '最新周件数', unit: '件', type: 'count', positiveChangeIs: 'increase', description: '用于计算年度单均保费目标的基准值。' },
  latest_week_avg_premium: { id: 'latest_week_avg_premium', name: '最新周单均', shortName: '最新周单均', unit: '元', type: 'average', positiveChangeIs: 'increase', description: '用于计算年度件数目标的基准值。' },
  
  // 新增：年初目标相关KPI
  initial_annual_premium_target: { id: 'initial_annual_premium_target', name: '年初保费目标', shortName: '年初目标', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '年初设定的、不可变的年度签单保费目标。' },
  initial_premium_achievement_rate_ytd: { id: 'initial_premium_achievement_rate_ytd', name: '年初目标达成率', shortName: '年初达成率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '累计签单保费占年初目标的百分比。' },
  initial_premium_gap: { id: 'initial_premium_gap', name: '年初目标缺口', shortName: '年初缺口', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '年初目标值与当前达成值之间的差距。' },


  // 不再展示的 KPI
  avg_commercial_index: { id: 'avg_commercial_index', name: '商业险平均自主系数', shortName: '自主系数', unit: '-', type: 'index', positiveChangeIs: 'decrease', description: '反映定价折扣力度，越低说明折扣越大。' },
};

// =================================================================
// 布局定义 (Layout Definitions)
// =================================================================

// 新的、基于业务逻辑联动的战略性KPI看板布局
export const KPI_GRID_LAYOUT: (KpiKey | null)[] = [
  // --- 第一行: 核心战略与盈利能力 (一级指标) ---
  'marginal_contribution_ratio', 'premium_time_progress_achievement_rate', 'loss_ratio', 'expense_ratio',
  
  // --- 第二行: 盈利能力诊断 (边贡的构成) ---
  'marginal_contribution_amount', 'premium_written', 'total_loss_amount', 'expense_amount_display',

  // --- 第三行: 成本结构诊断 (变动成本的构成) ---
  'variable_cost_ratio', 'premium_earned_ratio', 'claim_frequency', 'policy_count',

  // --- 第四行: 赔付与定价诊断 (赔付率的构成) ---
  'avg_loss_per_case', 'avg_premium_per_policy', 'avg_expense_per_policy', 'claim_count',
];


export const CHARTABLE_KPI_IDS: KpiKey[] = Object.values(KPIS)
  .filter(k => ['amount', 'count', 'average', 'ratio', 'index'].includes(k.type))
  .map(k => k.id as KpiKey);

export const DONUT_PARETO_KPI_IDS: KpiKey[] = Object.values(KPIS).filter(k => k.type === 'amount' || k.type === 'count').map(k => k.id as KpiKey);
