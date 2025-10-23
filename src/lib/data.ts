// src/lib/data.ts

import { KPIS } from "./kpi-config";
import type { RawBusinessData, KpiValues, DashboardData, AnalysisMode, TrendData, ProcessedBusinessData, KpiKey, PeriodSummary, PremiumTarget, PremiumTargetState, TargetVersion, ForecastResult } from "./types";
import { v4 as uuidv4 } from 'uuid';
import { differenceInDays, getDayOfYear, parseISO } from 'date-fns';

// =================================================================
// LVL 4: 核心指标计算 (Core KPI Calculation)
// =================================================================

export const calculateKpis = (
    data: RawBusinessData, 
    totalPremiumWrittenInScope: number = 0, 
    premiumTarget: PremiumTarget = {},
    initialPremiumTarget: PremiumTarget = {}
): KpiValues => {
  const p = { ...data };
  
  const annualPremiumTarget = premiumTarget[data.business_type] || 0;
  const initialAnnualPremiumTarget = initialPremiumTarget[data.business_type] || 0;
  
  // Authoritative calculation based on expense_amount_raw being in '万元'
  const expense_amount_display = p.expense_amount_raw; // Direct use, unit is '万元'
  const expense_ratio = safeDivide(p.expense_amount_raw, p.premium_written) * 100; // (万元 / 万元) * 100
  
  const policy_count = safeDivide(p.premium_written * 10000, p.avg_premium_per_policy);
  const premium_earned_ratio = safeDivide(p.premium_earned, p.premium_written) * 100;
  
  const loss_ratio = safeDivide(p.total_loss_amount, p.premium_earned) * 100;
  const avg_loss_per_case = safeDivide(p.total_loss_amount * 10000, p.claim_count);
  
  const effectivePoliciesForFreq = policy_count * (premium_earned_ratio / 100);
  const claim_frequency = safeDivide(p.claim_count, effectivePoliciesForFreq) * 100;
  
  const variable_cost_ratio = loss_ratio + expense_ratio;
  const marginal_contribution_ratio = 100 - variable_cost_ratio;
  const marginal_contribution_amount = p.premium_earned * (marginal_contribution_ratio / 100);
  const avg_marginal_contribution_per_policy = safeDivide(marginal_contribution_amount * 10000, policy_count);

  const premium_share = safeDivide(p.premium_written, totalPremiumWrittenInScope) * 100;
  const avg_expense_per_policy = safeDivide(p.expense_amount_raw * 10000, policy_count); // (万元 * 10000) / 件数 = 元

  const time_progress = calculateTimeProgress(p.period_id);
  
  const premium_achievement_rate_ytd = safeDivide(p.premium_written, annualPremiumTarget) * 100;
  const premium_time_progress_achievement_rate = safeDivide(premium_achievement_rate_ytd, time_progress) * 100;
  const premium_gap = annualPremiumTarget - p.premium_written;

  const initial_premium_achievement_rate_ytd = safeDivide(p.premium_written, initialAnnualPremiumTarget) * 100;
  const initial_premium_gap = initialAnnualPremiumTarget - p.premium_written;

  const annual_policy_count_target = safeDivide(annualPremiumTarget * 10000, p.avg_premium_per_policy);
  const policy_count_achievement_rate_ytd = safeDivide(policy_count, annual_policy_count_target) * 100;
  const policy_count_time_progress_achievement_rate = safeDivide(policy_count_achievement_rate_ytd, time_progress) * 100;

  return {
    premium_written: p.premium_written,
    premium_earned: p.premium_earned,
    total_loss_amount: p.total_loss_amount,
    claim_count: p.claim_count,
    avg_premium_per_policy: p.avg_premium_per_policy,
    policy_count,
    premium_earned_ratio,
    expense_ratio, // Correctly calculated
    expense_amount_display, // Correctly calculated for UI in 万
    loss_ratio,
    avg_loss_per_case,
    claim_frequency,
    variable_cost_ratio,
    marginal_contribution_ratio,
    marginal_contribution_amount,
    avg_marginal_contribution_per_policy,
    premium_share,
    avg_commercial_index: p.avg_commercial_index,
    avg_expense_per_policy,
    premium_time_progress_achievement_rate,
    policy_count_time_progress_achievement_rate,
    time_progress,
    annual_premium_target: annualPremiumTarget,
    premium_achievement_rate_ytd,
    annual_policy_count_target,
    policy_count_achievement_rate_ytd,
    premium_gap,
    initial_annual_premium_target: initialAnnualPremiumTarget,
    initial_premium_achievement_rate_ytd,
    initial_premium_gap,
    latest_week_policy_count: 0,
    latest_week_avg_premium: 0,
    expense_amount_raw: p.expense_amount_raw,
  };
};

const recalculateAllKpisFromPopTotals = (
    popTotals: KpiValues, 
    ytdTotals: KpiValues,
    totalPremiumWrittenInScope: number, 
    periodId: string, 
    premiumTargetState: PremiumTargetState,
    businessType: string
): KpiValues => {
    const { versions, activeVersionId, initialVersionId } = premiumTargetState;
    const activeVersion = versions.find(v => v.id === activeVersionId);
    const initialVersion = versions.find(v => v.id === initialVersionId);

    const premiumTargets = activeVersion ? activeVersion.targets : {};
    const initialPremiumTargets = initialVersion ? initialVersion.targets : {};

    const p = popTotals;
    const annualPremiumTarget = premiumTargets[businessType] || 0;
    const initialAnnualPremiumTarget = initialPremiumTargets[businessType] || 0;
    
    // --- CORE FIX: Recalculate PoP ratios from their base absolute values ---
    const expense_amount_display = p.expense_amount_raw;
    const expense_ratio = safeDivide(p.expense_amount_raw, p.premium_written) * 100; // (万元 / 万元) * 100
    const avg_premium_per_policy = safeDivide(p.premium_written * 10000, p.policy_count);
    const avg_loss_per_case = safeDivide(p.total_loss_amount * 10000, p.claim_count);
    const avg_expense_per_policy = safeDivide(p.expense_amount_raw * 10000, p.policy_count);
    
    const premium_earned_ratio = safeDivide(p.premium_earned, p.premium_written) * 100;
    const loss_ratio = safeDivide(p.total_loss_amount, p.premium_earned) * 100;
    
    const effectivePoliciesForFreq = p.policy_count * (premium_earned_ratio / 100);
    const claim_frequency = safeDivide(p.claim_count, effectivePoliciesForFreq) * 100;

    const variable_cost_ratio = loss_ratio + expense_ratio;
    const marginal_contribution_ratio = 100 - variable_cost_ratio;
    const marginal_contribution_amount = p.premium_earned * (marginal_contribution_ratio / 100);
    const avg_marginal_contribution_per_policy = safeDivide(marginal_contribution_amount * 10000, p.policy_count);
    const premium_share = safeDivide(p.premium_written, totalPremiumWrittenInScope) * 100;
    
    const time_progress = calculateTimeProgress(periodId);

    const weeklyPlan = safeDivide(annualPremiumTarget, 52);
    const premium_time_progress_achievement_rate = safeDivide(p.premium_written, weeklyPlan) * 100;
    const premium_achievement_rate_ytd = safeDivide(ytdTotals.premium_written, annualPremiumTarget) * 100;
    const premium_gap = (annualPremiumTarget * (time_progress / 100)) - ytdTotals.premium_written;

    const initial_premium_achievement_rate_ytd = safeDivide(ytdTotals.premium_written, initialAnnualPremiumTarget) * 100;
    const initial_premium_gap = (initialAnnualPremiumTarget * (time_progress / 100)) - ytdTotals.premium_written;

    const annual_policy_count_target = safeDivide(annualPremiumTarget * 10000, avg_premium_per_policy);
    const weeklyPolicyPlan = safeDivide(annual_policy_count_target, 52);
    const policy_count_time_progress_achievement_rate = safeDivide(p.policy_count, weeklyPolicyPlan) * 100;
    const policy_count_achievement_rate_ytd = safeDivide(ytdTotals.policy_count, annual_policy_count_target) * 100;
    
    return {
        ...p,
        expense_amount_display,
        avg_premium_per_policy,
        avg_loss_per_case,
        avg_expense_per_policy,
        premium_earned_ratio,
        loss_ratio,
        expense_ratio,
        claim_frequency,
        variable_cost_ratio,
        marginal_contribution_ratio,
        marginal_contribution_amount,
        avg_marginal_contribution_per_policy,
        premium_share,
        premium_time_progress_achievement_rate,
        policy_count_time_progress_achievement_rate,
        time_progress,
        annual_premium_target: annualPremiumTarget,
        premium_achievement_rate_ytd,
        annual_policy_count_target,
        policy_count_achievement_rate_ytd,
        premium_gap,
        initial_annual_premium_target: initialAnnualPremiumTarget,
        initial_premium_achievement_rate_ytd,
        initial_premium_gap,
        latest_week_policy_count: p.policy_count,
        latest_week_avg_premium: avg_premium_per_policy,
    };
};

// =================================================================
// LVL 3: 数据聚合 (Aggregation)
// =================================================================

export const aggregateRawData = (data: RawBusinessData[]): RawBusinessData => {
  if (data.length === 0) {
    const zeroData: Partial<RawBusinessData> = {};
    const numericKeys: (keyof RawBusinessData)[] = [
        'premium_written', 'premium_earned', 'total_loss_amount', 
        'claim_count', 'expense_amount_raw', 'avg_premium_per_policy',
        'expense_ratio', 'avg_commercial_index'
    ];
    numericKeys.forEach(key => {
        (zeroData as any)[key] = 0;
    });
    return { ...zeroData, period_id: '', period_label: '汇总', business_type: '车险整体'} as RawBusinessData;
  }

  const totals = data.reduce((acc, item) => {
    acc.premium_written += (item.premium_written || 0);
    acc.premium_earned += (item.premium_earned || 0);
    acc.total_loss_amount += (item.total_loss_amount || 0);
    acc.claim_count += (item.claim_count || 0);
    acc.expense_amount_raw += (item.expense_amount_raw || 0);
    return acc;
  }, { premium_written: 0, premium_earned: 0, total_loss_amount: 0, claim_count: 0, expense_amount_raw: 0 });

  const total_policy_count = data.reduce((sum, d) => sum + safeDivide(d.premium_written * 10000, d.avg_premium_per_policy), 0);
  const avg_premium_per_policy = safeDivide(totals.premium_written * 10000, total_policy_count);
  
  const totalWeightedIndex = data.reduce((sum, d) => sum + (d.avg_commercial_index || 0) * (d.premium_written || 0), 0);
  const avg_commercial_index = safeDivide(totalWeightedIndex, totals.premium_written);
  
  return {
    period_id: data[0].period_id,
    period_label: data[0].period_label,
    business_type: '车险整体',
    ...totals,
    avg_premium_per_policy,
    avg_commercial_index,
    expense_ratio: 0, // Placeholder, will be correctly calculated by calculateKpis
  };
};

export const calculatePeriodOverPeriod = (current: KpiValues, previous: KpiValues): KpiValues => {
    const popKpis = {} as KpiValues;
    for (const key in current) {
        const kpiKey = key as KpiKey;
        const kpiDef = KPIS[kpiKey];
        
        if (kpiDef && (kpiDef.type === 'amount' || kpiDef.type === 'count' || kpiKey === 'expense_amount_raw')) {
             popKpis[kpiKey] = (current[kpiKey] || 0) - (previous ? (previous[kpiKey] || 0) : 0);
        } else {
            popKpis[kpiKey] = current[kpiKey];
        }
    }
    popKpis.policy_count = (current.policy_count || 0) - (previous ? (previous.policy_count || 0) : 0);

    return popKpis;
};

// =================================================================
// LVL 2: 周期数据处理 (Period Processing)
// =================================================================

const getProcessedPeriodData = (
    allRawData: RawBusinessData[], 
    periodId: string, 
    businessTypeFilter: (d: RawBusinessData) => boolean,
    selectedBusinessTypes: string[],
    premiumTargetState: PremiumTargetState
): PeriodSummary => {
    const { versions, activeVersionId, initialVersionId } = premiumTargetState;
    const activeVersion = versions.find(v => v.id === activeVersionId);
    const initialVersion = versions.find(v => v.id === initialVersionId);

    const premiumTargets = activeVersion ? activeVersion.targets : {};
    const initialPremiumTargets = initialVersion ? initialVersion.targets : {};
    
    const rawDataForPeriod = allRawData.filter(d => d.period_id === periodId);
    
    const totalPremiumAllTypesForPeriod = rawDataForPeriod.reduce((sum, d) => sum + d.premium_written, 0);

    const { businessTypes } = extractFilterOptions(allRawData);
    const isOverallSelection = selectedBusinessTypes.length === 0 || selectedBusinessTypes.length === businessTypes.length;

    let dynamicKpiId: KpiKey;
    if (isOverallSelection) {
        dynamicKpiId = 'premium_time_progress_achievement_rate';
    } else {
        const selectedScopeTarget = selectedBusinessTypes.reduce((sum, bt) => sum + (premiumTargets[bt] || 0), 0);
        dynamicKpiId = selectedScopeTarget > 0 ? 'premium_time_progress_achievement_rate' : 'premium_share';
    }
    
    const filteredData = rawDataForPeriod.filter(businessTypeFilter);
    
    const byBusinessType = filteredData.map(d => {
        const kpis = calculateKpis(d, totalPremiumAllTypesForPeriod, premiumTargets, initialPremiumTargets);
        return {
            businessType: d.business_type,
            kpis,
            vcr: kpis.variable_cost_ratio,
        };
    });

    const summaryData = aggregateRawData(filteredData);
    const summaryKpis = calculateKpis(summaryData, totalPremiumAllTypesForPeriod, premiumTargets, initialPremiumTargets);
    
    return {
        periodId: periodId,
        kpis: summaryKpis,
        dynamicKpiId: dynamicKpiId,
        byBusinessType: byBusinessType
    };
};

const calculateAbsolutePop = (
    currentYtd: PeriodSummary, 
    previousYtd: PeriodSummary, 
    premiumTargetState: PremiumTargetState
): PeriodSummary => {
    
    const totalPremiumAllTypesCurrentPeriod = currentYtd.byBusinessType.reduce((sum, d) => sum + d.kpis['premium_written'], 0);

    const popBaseKpis = calculatePeriodOverPeriod(currentYtd.kpis, previousYtd.kpis);
    const popRecalculatedKpis = recalculateAllKpisFromPopTotals(popBaseKpis, currentYtd.kpis, totalPremiumAllTypesCurrentPeriod, currentYtd.periodId, premiumTargetState, '车险整体');

    const popByBusinessType = currentYtd.byBusinessType.map(currentBusiness => {
        const prevBusiness = previousYtd.byBusinessType.find(pb => pb.businessType === currentBusiness.businessType);
        
        const popBusinessBaseKpis = calculatePeriodOverPeriod(currentBusiness.kpis, prevBusiness?.kpis);
        const ytdBusinessKpis = currentBusiness.kpis;
        
        const popBusinessRecalculatedKpis = recalculateAllKpisFromPopTotals(popBusinessBaseKpis, ytdBusinessKpis, totalPremiumAllTypesCurrentPeriod, currentYtd.periodId, premiumTargetState, currentBusiness.businessType);

        return { 
            ...currentBusiness, 
            kpis: popBusinessRecalculatedKpis, 
            vcr: popBusinessRecalculatedKpis.variable_cost_ratio 
        };
    });

    return { ...currentYtd, kpis: popRecalculatedKpis, byBusinessType: popByBusinessType };
};


// =================================================================
// LVL 1: 主流程编排 (Orchestration)
// =================================================================

export const processDashboardData = (
  allRawData: RawBusinessData[],
  currentPeriodId: string,
  comparePeriodId: string,
  selectedBusinessTypes: string[],
  analysisMode: AnalysisMode,
  premiumTargetState: PremiumTargetState
): DashboardData => {
  
    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const { periods } = extractFilterOptions(allRawData);
    
    if (analysisMode === 'ytd' || analysisMode === 'comparison') {
        const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
        const compareYtdSummary = getProcessedPeriodData(allRawData, comparePeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
        
        return {
            byBusinessType: currentYtdSummary.byBusinessType,
            summary: currentYtdSummary,
            compareSummary: compareYtdSummary,
            popSummary: null,
        };
    }

    const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
    const prevPeriodId = periods[currentIdx + 1]?.id;

    if (!prevPeriodId) {
        const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
        return {
            byBusinessType: [],
            summary: currentYtdSummary,
            compareSummary: getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState),
            popSummary: null, 
        };
    }
    
    const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
    const prevYtdSummary = getProcessedPeriodData(allRawData, prevPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
    const currentPopSummary = calculateAbsolutePop(currentYtdSummary, prevYtdSummary, premiumTargetState);
    
    const prev2PeriodId = periods[currentIdx + 2]?.id;

    if (!prev2PeriodId) {
       const emptyKpis = Object.fromEntries(Object.keys(currentPopSummary.kpis).map(k => [k, 0])) as KpiValues;
       const emptySummary = { ...currentPopSummary, kpis: emptyKpis, byBusinessType: [] };
       return {
         byBusinessType: currentPopSummary.byBusinessType,
         summary: currentYtdSummary,
         compareSummary: emptySummary, 
         popSummary: currentPopSummary,
       };
    }

    const prev2YtdSummary = getProcessedPeriodData(allRawData, prev2PeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargetState);
    const comparePopSummary = calculateAbsolutePop(prevYtdSummary, prev2YtdSummary, premiumTargetState);

    return {
        byBusinessType: currentPopSummary.byBusinessType,
        summary: currentYtdSummary,
        compareSummary: comparePopSummary, 
        popSummary: currentPopSummary,
    };
};

export const processTrendData = (
  allRawData: RawBusinessData[],
  endPeriodId: string,
  selectedBusinessTypes: string[],
  premiumTargetState: PremiumTargetState,
  count: number | 'all' = 12
): TrendData[] => {
    const { periods } = extractFilterOptions(allRawData);
    const endIdx = periods.findIndex(p => p.id === endPeriodId);
    if (endIdx === -1) return [];

    let trendPeriods;
    if (count === 'all') {
        const year = endPeriodId.split('-W')[0];
        // Get all periods for the year, and add the last period of the previous year for PoP calculation
        const yearPeriods = periods.filter(p => p.id.startsWith(year));
        
        let allRelevantPeriods;
        // Find the index of the first period of the year
        const firstPeriodOfYearIndex = periods.findIndex(p => p.id === yearPeriods[yearPeriods.length - 1].id);
        
        // If there's a period before the first one of the year, include it
        const periodBeforeFirst = periods[firstPeriodOfYearIndex + 1];
        if (periodBeforeFirst) {
            allRelevantPeriods = periods.slice(endIdx, firstPeriodOfYearIndex + 2).reverse();
        } else {
             allRelevantPeriods = periods.slice(endIdx, firstPeriodOfYearIndex + 1).reverse();
        }
        trendPeriods = allRelevantPeriods;
    } else {
        trendPeriods = periods.slice(endIdx, endIdx + count + 1).reverse();
    }
    
    const businessTypeFilter = (d: RawBusinessData) => selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const ytdData = trendPeriods.map(period => 
        getProcessedPeriodData(allRawData, period.id, businessTypeFilter, selectedBusinessTypes, premiumTargetState)
    );

    const trendResult = ytdData.slice(1).map((currentYtd, index) => {
        const previousYtd = ytdData[index];
        if (!previousYtd) return null;
        const popSummary = calculateAbsolutePop(currentYtd, previousYtd, premiumTargetState);
        
        return {
            periodId: currentYtd.periodId,
            periodLabel: currentYtd.periodId.replace(/20\d{2}-W/, 'W'),
            endDate: getEndDateFromPeriodId(currentYtd.periodId),
            ytd_kpis: currentYtd.kpis,
            pop_kpis: popSummary.kpis,
            ytd_byBusinessType: currentYtd.byBusinessType,
            pop_byBusinessType: popSummary.byBusinessType,
            vcr: popSummary.kpis.variable_cost_ratio, 
        };
    }).filter(Boolean) as TrendData[];

    if (count === 'all') {
        const year = endPeriodId.split('-W')[0];
        return trendResult.filter(d => d.periodId.startsWith(year));
    }
    
    return trendResult;
};


// =================================================================
// 辅助工具函数 (Utilities)
// =================================================================

export const safeDivide = (numerator: number, denominator: number): number => {
  if (denominator === 0 || !isFinite(denominator) || isNaN(denominator) || numerator === 0 || !isFinite(numerator) || isNaN(numerator)) {
    return 0;
  }
  const result = numerator / denominator;
  return isNaN(result) || !isFinite(result) ? 0 : result;
};

export const extractFilterOptions = (rawData: RawBusinessData[]) => {
  const periods = new Map<string, string>();
  const businessTypes = new Set<string>();

  rawData.forEach(row => {
    if (row.period_id && row.period_label) {
      periods.set(row.period_id, row.period_label);
    }
    if (row.business_type) {
      businessTypes.add(row.business_type);
    }
  });

  const sortedPeriods = Array.from(periods.entries())
    .map(([id, label]) => ({ id, label }))
    .sort((a, b) => b.id.localeCompare(a.id)); 

  return {
    periods: sortedPeriods,
    businessTypes: Array.from(businessTypes).sort(),
  };
};

export const calculateTimeProgress = (periodId: string): number => {
    try {
        const [yearStr] = periodId.split('-W');
        const year = parseInt(yearStr, 10);
        
        const endDate = new Date(getEndDateFromPeriodId(periodId));
        const startOfYear = new Date(Date.UTC(year, 0, 1));
        const endDayOfYear = Math.floor((endDate.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;

        const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        const totalDays = isLeap ? 366 : 365;

        return (endDayOfYear / totalDays) * 100;
    } catch {
        return 0;
    }
};

export const formatKpiValue = (value: number | undefined | null, kpiId: KpiKey, compact: boolean = false): string => {
    if (value == null || !isFinite(value)) return "N/A";
    const kpi = KPIS[kpiId];
    if (!kpi) return String(value);

    const options: Intl.NumberFormatOptions = {};

    switch (kpi.type) {
        case 'amount':
            if (kpi.unit === '元') {
                 options.maximumFractionDigits = 0;
            } else if (kpi.unit !== '件') {
                 options.maximumFractionDigits = 2;
            } else {
                options.maximumFractionDigits = 0;
            }

            if (compact && Math.abs(value) >= 1000) {
                options.notation = 'compact';
                options.minimumFractionDigits = 1;
                options.maximumFractionDigits = 1;
            }
            return new Intl.NumberFormat('zh-CN', options).format(value);
        case 'count':
            return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 }).format(value);
        case 'average':
            if (kpi.unit === '元') {
                 options.maximumFractionDigits = 0;
            } else {
                 options.maximumFractionDigits = 2;
            }
            if (compact && Math.abs(value) >= 1000) {
                options.notation = 'compact';
                options.minimumFractionDigits = 1;
                options.maximumFractionDigits = 1;
            }
            return new Intl.NumberFormat('zh-CN', options).format(value);
        case 'ratio':
        case 'index':
             if (kpi.unit === '%') {
                return `${value.toFixed(1)}%`;
             }
             return value.toFixed(3);
        default:
             if (kpi.unit === '-') {
                 return value.toFixed(3);
             }
             options.maximumFractionDigits = 0;
             if (compact) {
                options.notation = 'compact';
                options.minimumFractionDigits = 1;
                options.maximumFractionDigits = 1;
            }
             return new Intl.NumberFormat('zh-CN', options).format(value);
    }
};

export const getComparisonMetrics = (current: number, previous: number, kpiId: KpiKey) => {
    const kpi = KPIS[kpiId];
    const emptyReturn = { change: 'N/A', changePerc: '', isBetter: null, diff: 0, currentValue: current, previousValue: previous, isWorsened: false };
    
    if (current == null || !isFinite(current)) return emptyReturn;
    if (previous == null || !isFinite(previous)) {
        if (current > 0) {
            const isBetter = kpi.positiveChangeIs === 'increase';
            return { change: '新增', changePerc: '', isBetter, diff: current, currentValue: current, previousValue: previous, isWorsened: !isBetter };
        }
        return emptyReturn;
    }

    const diff = current - previous;

    if (Math.abs(diff) < 1e-6) return { change: '无变化', changePerc: '', isBetter: null, diff: 0, currentValue: current, previousValue: previous, isWorsened: false };

    const diffPerc = safeDivide(diff, Math.abs(previous)) * 100;
    
    let isBetter: boolean | null = null;
    if (Math.abs(diff) > 1e-6) {
        isBetter = kpi.positiveChangeIs === 'increase' ? diff > 0 : diff < 0;
    }

    const changePrefix = diff > 0 ? '+' : '';
    let changeText = `${changePrefix}${formatKpiValue(diff, kpiId)}`;
    if (kpi.unit === '%') {
      changeText = `${changePrefix}${diff.toFixed(1)} p.p.`
    }
    
    return {
        diff,
        change: changeText,
        changePerc: previous !== 0 && isFinite(diffPerc) ? `(${changePrefix}${diffPerc.toFixed(1)}%)` : '',
        isBetter: isBetter,
        currentValue: current,
        previousValue: previous,
        isWorsened: isBetter === false,
    };
};


export const getEndDateFromPeriodId = (periodId: string): string => {
  try {
      const [year, week] = periodId.split('-W').map(Number);
      if (isNaN(year) || isNaN(week) || week < 1 || week > 53) return periodId;
      
      const firstDayOfYear = new Date(Date.UTC(year, 0, 1));
      const dayOfWeek = firstDayOfYear.getUTCDay();

      const date = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
      date.setUTCDate(date.getUTCDate() - date.getUTCDay() + 7);
      
      if (date.getUTCFullYear() > year) {
          return new Date(Date.UTC(year, 11, 31)).toISOString().split('T')[0];
      }

      return date.toISOString().split('T')[0];
  } catch (e) {
      console.error(`Error parsing periodId: ${periodId}`, e);
      return "N/A";
  }
};

export const loadPremiumTargets = (): PremiumTargetState => {
    try {
        if (typeof window !== 'undefined') {
            const storedTargets = localStorage.getItem('insurDashPremiumTargets');
            if (storedTargets) {
                const parsed = JSON.parse(storedTargets);
                if (parsed && Array.isArray(parsed.versions) && 'activeVersionId' in parsed) {
                    return parsed;
                }
            }
        }
    } catch (e) {
        console.error("Failed to load or parse premium targets from localStorage", e);
    }
    
    const initialTargets: PremiumTarget = {
      "车险整体": 43100, "10吨以上-普货": 450, "10吨以上-牵引": 2100, "1吨以上非营业货车": 1000,
      "1吨以下非营业货车": 1600, "2-9吨营业货车": 600, "2吨以下营业货车": 1500, "9-10吨营业货车": 250,
      "出租车": 100, "非营业客车旧车非过户": 27000, "非营业客车旧车过户车": 4000, "非营业客车新车": 1400,
      "摩托车": 1700, "其他": 100, "特种车": 100, "网约车": 300, "自卸": 900
    };
    
    const initialVersionId = uuidv4();
    const initialVersion: TargetVersion = {
        id: initialVersionId,
        name: `默认年初目标 (${new Date().toLocaleDateString()})`,
        createdAt: new Date().toISOString(),
        targets: initialTargets,
    };
    
    const adjustableVersionId = uuidv4();
    const adjustableVersion: TargetVersion = {
        id: adjustableVersionId,
        name: `微调版本 (副本)`,
        createdAt: new Date().toISOString(),
        targets: { ...initialTargets }, // Create a copy for editing
    };

    return {
        versions: [initialVersion, adjustableVersion],
        activeVersionId: adjustableVersionId,
        initialVersionId: initialVersionId, // Lock the initial version
    };
};
