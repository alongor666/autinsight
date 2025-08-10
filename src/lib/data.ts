// src/lib/data.ts

import { KPIS, PREMIUM_TARGET_2025 } from "./kpi-config";
import type { RawBusinessData, KpiValues, DashboardData, AnalysisMode, TrendData, ProcessedBusinessData, KpiKey, PeriodSummary } from "./types";

export const safeDivide = (numerator: number, denominator: number): number => {
  if (denominator === 0 || !isFinite(denominator) || isNaN(denominator)) {
    return 0;
  }
  return numerator / denominator;
};

export const getEndDateFromPeriodId = (periodId: string): string => {
  try {
      const [year, week] = periodId.split('-W').map(Number);
      if (isNaN(year) || isNaN(week) || week < 1 || week > 53) return periodId;

      // Using UTC to avoid timezone issues. Jan 4th is always in week 1 of any year.
      const d = new Date(Date.UTC(year, 0, 4));

      // Set date to the Saturday of the target week.
      // Go to the first day of week 1 (Sunday) and add weeks.
      d.setUTCDate(d.getUTCDate() - d.getUTCDay() + ((week -1) * 7) + 6);
      
      return d.toISOString().split('T')[0];
  } catch (e) {
      console.error(`Error parsing periodId: ${periodId}`, e);
      return "N/A";
  }
};

/**
 * Calculates the time progress for the year 2025.
 * @param periodId - The period ID, e.g., '2025-W26'.
 * @returns A percentage (0-100) of the year that has passed.
 */
export const calculateTimeProgress = (periodId: string): number => {
    try {
        const [yearStr] = periodId.split('-W');
        const year = parseInt(yearStr, 10);
        if (year !== 2025) {
            return year < 2025 ? 0 : 100;
        }
        
        const endDate = new Date(getEndDateFromPeriodId(periodId));
        const startOfYear = new Date(Date.UTC(2025, 0, 1));
        const endOfYear = new Date(Date.UTC(2026, 0, 1));

        const totalMillisecondsInYear = endOfYear.getTime() - startOfYear.getTime();
        const elapsedMilliseconds = endDate.getTime() - startOfYear.getTime();

        return safeDivide(elapsedMilliseconds, totalMillisecondsInYear) * 100;
    } catch {
        return 0;
    }
};


export const calculateKpis = (data: RawBusinessData, totalPremiumWrittenInScope: number = 0): KpiValues => {
  const p = { ...data };
  
  const policy_count = safeDivide(p.premium_written * 10000, p.avg_premium_per_policy);
  const premium_earned_ratio = safeDivide(p.premium_earned, p.premium_written) * 100;
  const expense_amount = p.premium_written * (p.expense_ratio / 100);
  const loss_ratio = safeDivide(p.total_loss_amount, p.premium_earned) * 100;
  const avg_loss_per_case = safeDivide(p.total_loss_amount * 10000, p.claim_count);
  
  const effectivePoliciesForFreq = policy_count * (premium_earned_ratio / 100);
  const claim_frequency = safeDivide(p.claim_count, effectivePoliciesForFreq) * 100;
  
  const variable_cost_ratio = loss_ratio + p.expense_ratio;
  const marginal_contribution_ratio = 100 - variable_cost_ratio;
  const marginal_contribution_amount = p.premium_earned * (marginal_contribution_ratio / 100);

  const premium_share = safeDivide(p.premium_written, totalPremiumWrittenInScope) * 100;
  
  // New combined KPI
  const premium_achievement_rate = safeDivide(p.premium_written, PREMIUM_TARGET_2025) * 100;
  const time_progress = calculateTimeProgress(p.period_id);
  const premium_time_progress_achievement_rate = safeDivide(premium_achievement_rate, time_progress) * 100;


  return {
    premium_written: p.premium_written,
    premium_earned: p.premium_earned,
    total_loss_amount: p.total_loss_amount,
    claim_count: p.claim_count,
    expense_amount,
    avg_premium_per_policy: p.avg_premium_per_policy,
    policy_count,
    premium_earned_ratio,
    expense_ratio: p.expense_ratio,
    loss_ratio,
    avg_loss_per_case,
    claim_frequency,
    variable_cost_ratio,
    marginal_contribution_ratio,
    marginal_contribution_amount,
    premium_share,
    premium_time_progress_achievement_rate,
    avg_commercial_index: p.avg_commercial_index,
  };
};

export const aggregateRawData = (data: RawBusinessData[]): RawBusinessData => {
  if (data.length === 0) {
    const zeroData: Partial<RawBusinessData> = {};
    Object.keys(KPIS).forEach(key => {
        if(key !== 'totals_for_period' && key !== 'period_id' && key !== 'period_label' && key !== 'business_type'){
            (zeroData as any)[key] = 0;
        }
    });
    return zeroData as RawBusinessData;
  }

  const total = data.reduce((acc, item) => {
    acc.premium_written += item.premium_written;
    acc.premium_earned += item.premium_earned;
    acc.total_loss_amount += item.total_loss_amount;
    acc.claim_count += item.claim_count;
    acc.expense_amount_raw += item.expense_amount_raw;
    return acc;
  }, { premium_written: 0, premium_earned: 0, total_loss_amount: 0, claim_count: 0, expense_amount_raw: 0 });

  const total_policy_count = data.reduce((sum, d) => sum + safeDivide(d.premium_written * 10000, d.avg_premium_per_policy), 0);
  const avg_premium_per_policy = safeDivide(total.premium_written * 10000, total_policy_count);
  const expense_ratio = safeDivide(total.expense_amount_raw, total.premium_written) * 100;
  const avg_commercial_index = safeDivide(data.reduce((sum, d) => sum + d.avg_commercial_index * d.premium_written, 0), total.premium_written);

  return {
    period_id: data[0].period_id,
    period_label: data[0].period_label,
    business_type: 'ALL',
    premium_written: total.premium_written,
    premium_earned: total.premium_earned,
    total_loss_amount: total.total_loss_amount,
    claim_count: total.claim_count,
    expense_amount_raw: total.expense_amount_raw,
    avg_premium_per_policy: isNaN(avg_premium_per_policy) ? 0 : avg_premium_per_policy,
    expense_ratio: isNaN(expense_ratio) ? 0 : expense_ratio,
    avg_commercial_index: isNaN(avg_commercial_index) ? 0 : avg_commercial_index,
    claim_frequency: 0, loss_ratio: 0, variable_cost_ratio: 0, avg_loss_per_case: 0,
  };
};

export const calculatePeriodOverPeriod = (current: KpiValues, previous: KpiValues): KpiValues => {
    const popKpis = {} as KpiValues;
    for (const key in current) {
        const kpiKey = key as KpiKey;
        const kpiDef = KPIS[kpiKey];
        if (kpiDef.type === 'amount' || kpiDef.type === 'count') {
             popKpis[kpiKey] = current[kpiKey] - (previous ? previous[kpiKey] : 0);
        } else {
            // For ratios, averages, and indices, we do not subtract. They will be recalculated.
            popKpis[kpiKey] = current[kpiKey];
        }
    }
    return popKpis;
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

const getProcessedPeriodData = (
    allRawData: RawBusinessData[], 
    periodId: string, 
    businessTypeFilter: (d: RawBusinessData) => boolean, 
    totalPremiumAllTypesForScope: number,
    selectedBusinessTypes: string[]
): PeriodSummary => {
    const rawDataForPeriod = allRawData.filter(d => d.period_id === periodId);

    const { businessTypes } = extractFilterOptions(allRawData);
    const isOverallSelection = selectedBusinessTypes.length === 0 || selectedBusinessTypes.length === businessTypes.length;

    const dynamicKpiId: KpiKey = isOverallSelection ? 'premium_time_progress_achievement_rate' : 'premium_share';

    const filteredData = rawDataForPeriod.filter(businessTypeFilter);
    
    const byBusinessType = filteredData.map(d => {
        const kpis = calculateKpis(d, totalPremiumAllTypesForScope);
        return {
            businessType: d.business_type,
            kpis,
            vcr: kpis.variable_cost_ratio,
        };
    });

    const summaryData = aggregateRawData(filteredData);
    const summaryKpis = calculateKpis(summaryData, totalPremiumAllTypesForScope);
    
    return {
        periodId: periodId,
        kpis: summaryKpis,
        dynamicKpiId: dynamicKpiId,
        byBusinessType: byBusinessType
    };
};

// Recalculates all KPIs based on a set of PoP totals.
// This is crucial for correctly calculating ratios and averages for a PoP.
const recalculateAllKpisFromPopTotals = (popTotals: KpiValues, totalPremiumWrittenInScope: number): KpiValues => {
    const p = popTotals;
    
    // First, recalculate averages
    const avg_premium_per_policy = safeDivide(p.premium_written * 10000, p.policy_count);
    const avg_loss_per_case = safeDivide(p.total_loss_amount * 10000, p.claim_count);
    
    // Then, recalculate ratios based on the PoP totals
    const premium_earned_ratio = safeDivide(p.premium_earned, p.premium_written) * 100;
    const loss_ratio = safeDivide(p.total_loss_amount, p.premium_earned) * 100;
    const expense_ratio = safeDivide(p.expense_amount, p.premium_written) * 100;
    const effectivePoliciesForFreq = p.policy_count * (premium_earned_ratio / 100);
    const claim_frequency = safeDivide(p.claim_count, effectivePoliciesForFreq) * 100;

    const variable_cost_ratio = loss_ratio + expense_ratio;
    const marginal_contribution_ratio = 100 - variable_cost_ratio;
    const marginal_contribution_amount = p.premium_earned * (marginal_contribution_ratio / 100);
    const premium_share = safeDivide(p.premium_written, totalPremiumWrittenInScope) * 100;

    const premium_achievement_rate = safeDivide(p.premium_written, PREMIUM_TARGET_2025) * 100;
    const time_progress = calculateTimeProgress(new Date().getFullYear() + "-W" + new Date().getDay()); // This might need refinement
    const premium_time_progress_achievement_rate = safeDivide(premium_achievement_rate, time_progress) * 100;

    return {
        ...p,
        avg_premium_per_policy,
        avg_loss_per_case,
        premium_earned_ratio,
        loss_ratio,
        expense_ratio,
        claim_frequency,
        variable_cost_ratio,
        marginal_contribution_ratio,
        marginal_contribution_amount,
        premium_share,
        premium_time_progress_achievement_rate,
    };
};


// This calculates the absolute PoP values for each KPI
const calculateAbsolutePop = (currentYtd: PeriodSummary, previousYtd: PeriodSummary, totalPremiumAllTypesCurrentPeriod: number): PeriodSummary => {
    // Calculate PoP for all base values first
    const popBaseKpis = calculatePeriodOverPeriod(currentYtd.kpis, previousYtd.kpis);
    const popRecalculatedKpis = recalculateAllKpisFromPopTotals(popBaseKpis, totalPremiumAllTypesCurrentPeriod);

    const popByBusinessType = currentYtd.byBusinessType.map(currentBusiness => {
        const prevBusiness = previousYtd.byBusinessType.find(pb => pb.businessType === currentBusiness.businessType);
        
        const popBusinessBaseKpis = calculatePeriodOverPeriod(currentBusiness.kpis, prevBusiness?.kpis);
        const popBusinessRecalculatedKpis = recalculateAllKpisFromPopTotals(popBusinessBaseKpis, totalPremiumAllTypesCurrentPeriod);

        return { ...currentBusiness, kpis: popBusinessRecalculatedKpis, vcr: popBusinessRecalculatedKpis.variable_cost_ratio };
    });

    return { ...currentYtd, kpis: popRecalculatedKpis, byBusinessType: popByBusinessType };
};


export const processDashboardData = (
  allRawData: RawBusinessData[],
  currentPeriodId: string,
  comparePeriodId: string,
  selectedBusinessTypes: string[],
  analysisMode: AnalysisMode
): DashboardData => {
  
    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const { periods } = extractFilterOptions(allRawData);
    
    const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, 
        allRawData.filter(d => d.period_id === currentPeriodId).reduce((sum, d) => sum + d.premium_written, 0),
        selectedBusinessTypes
    );
    
    if (analysisMode === 'ytd' || analysisMode === 'comparison') {
        const compareYtdSummary = getProcessedPeriodData(allRawData, comparePeriodId, businessTypeFilter, 
            allRawData.filter(d => d.period_id === comparePeriodId).reduce((sum, d) => sum + d.premium_written, 0),
            selectedBusinessTypes
        );
        return {
            byBusinessType: currentYtdSummary.byBusinessType,
            summary: currentYtdSummary,
            compareSummary: compareYtdSummary,
            popSummary: null,
        };
    }

    // --- POP (Period-over-Period) Mode Logic ---
    const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
    
    if (currentIdx > periods.length - 2) {
         return {
            byBusinessType: currentYtdSummary.byBusinessType,
            summary: currentYtdSummary,
            compareSummary: currentYtdSummary, // Fallback to YTD
            popSummary: null, // Signal error
         };
    }

    const prevPeriodId = periods[currentIdx + 1].id;
    const prevYtdSummary = getProcessedPeriodData(allRawData, prevPeriodId, businessTypeFilter, 
         allRawData.filter(d => d.period_id === prevPeriodId).reduce((sum, d) => sum + d.premium_written, 0),
         selectedBusinessTypes
    );
    
    const currentPop = calculateAbsolutePop(currentYtdSummary, prevYtdSummary, 
        allRawData.filter(d => d.period_id === currentPeriodId).reduce((sum, d) => sum + d.premium_written, 0)
    );
    
    // For comparison, we need the PoP of the previous period.
    const prev2PeriodId = periods[currentIdx + 2]?.id;
    if (!prev2PeriodId) {
       return {
         byBusinessType: currentPop.byBusinessType,
         summary: currentYtdSummary,
         compareSummary: { ...currentPop, kpis: Object.fromEntries(Object.keys(currentPop.kpis).map(k => [k, 0])) as KpiValues }, // Zeroed out compare summary
         popSummary: currentPop,
       };
    }

    const prev2YtdSummary = getProcessedPeriodData(allRawData, prev2PeriodId, businessTypeFilter, 
         allRawData.filter(d => d.period_id === prev2PeriodId).reduce((sum, d) => sum + d.premium_written, 0),
         selectedBusinessTypes
    );
    
    const comparePop = calculateAbsolutePop(prevYtdSummary, prev2YtdSummary, 
         allRawData.filter(d => d.period_id === prevPeriodId).reduce((sum, d) => sum + d.premium_written, 0)
    );

    return {
        byBusinessType: currentPop.byBusinessType,
        summary: currentYtdSummary, // Main summary is always YTD for context
        compareSummary: comparePop, // Correct: Compare PoP with previous PoP
        popSummary: currentPop, // Correct: PoP data for cards
    };
};

export const processTrendData = (
  allRawData: RawBusinessData[],
  endPeriodId: string,
  selectedBusinessTypes: string[],
  count: number = 15
): TrendData[] => {
    const { periods } = extractFilterOptions(allRawData);
    const endIdx = periods.findIndex(p => p.id === endPeriodId);
    if (endIdx === -1) return [];

    const trendPeriods = periods.slice(endIdx, endIdx + count + 1).reverse();

    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const ytdData = trendPeriods.map(period => {
        const totalPremiumAllTypesForPeriod = allRawData
            .filter(d => d.period_id === period.id)
            .reduce((sum, d) => sum + d.premium_written, 0);

        const periodData = allRawData.filter(d => d.period_id === period.id && businessTypeFilter(d));
        const aggregated = aggregateRawData(periodData);
        const kpis = calculateKpis(aggregated, totalPremiumAllTypesForPeriod);

        return {
            periodId: period.id,
            periodLabel: period.label,
            kpis: kpis,
            vcr: kpis.variable_cost_ratio,
            byBusinessType: periodData.map(d => ({
                businessType: d.business_type,
                kpis: calculateKpis(d, totalPremiumAllTypesForPeriod),
                vcr: calculateKpis(d, totalPremiumAllTypesForPeriod).variable_cost_ratio
            }))
        };
    });

    return ytdData.slice(1).map((current, index) => {
        const previous = ytdData[index];
        const totalPremiumAllTypesCurrentPeriod = allRawData
            .filter(d => d.period_id === current.periodId)
            .reduce((sum, d) => sum + d.premium_written, 0);
        
        const popSummary = calculateAbsolutePop(
            { periodId: current.periodId, byBusinessType: current.byBusinessType, kpis: current.kpis, dynamicKpiId: 'premium_written'}, 
            { periodId: previous.periodId, byBusinessType: previous.byBusinessType, kpis: previous.kpis, dynamicKpiId: 'premium_written'},
            totalPremiumAllTypesCurrentPeriod
        );
        
        return {
            periodId: current.periodId,
            periodLabel: current.periodLabel,
            endDate: getEndDateFromPeriodId(current.periodId),
            ytd_kpis: current.kpis,
            pop_kpis: popSummary.kpis,
            ytd_byBusinessType: current.byBusinessType,
            pop_byBusinessType: popSummary.byBusinessType,
            vcr: popSummary.kpis.variable_cost_ratio, 
        };
    }).filter(Boolean) as TrendData[];
};

export const formatKpiValue = (value: number, kpiId: KpiKey, compact: boolean = false): string => {
    if (value == null || !isFinite(value)) return "N/A";
    const kpi = KPIS[kpiId];
    if (!kpi) return String(value);

    const options: Intl.NumberFormatOptions = {};

    switch (kpi.type) {
        case 'amount':
        case 'count':
            options.maximumFractionDigits = 0; 
            return new Intl.NumberFormat('zh-CN', options).format(value);
        case 'average':
             options.maximumFractionDigits = 0; 
             if (compact) {
                options.notation = 'compact';
                options.minimumFractionDigits = (value > 1000 && value % 1000 !== 0) ? 1 : 0;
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
    const emptyReturn = { change: 'N/A', changePerc: '', isBetter: null, diff: 0 };
    
    if (current == null || !isFinite(current)) return emptyReturn;
    if (previous == null || !isFinite(previous)) {
        if (current > 0) {
            return { change: '新增', changePerc: '', isBetter: kpi.positiveChangeIs === 'increase', diff: current };
        }
        return emptyReturn;
    }

    const diff = current - previous;

    if (Math.abs(diff) < 1e-6) return { change: '无变化', changePerc: '', isBetter: null, diff: 0 };

    const diffPerc = safeDivide(diff, Math.abs(previous)) * 100;
    
    let isBetter: boolean | null = null;
    if (Math.abs(diff) > 1e-6) {
        isBetter = kpi.positiveChangeIs === 'increase' ? diff > 0 : diff < 0;
    }

    const changePrefix = diff > 0 ? '+' : '';
    let changeText = `${changePrefix}${formatKpiValue(diff, kpiId)}`;
    if (kpi.unit === '%' && kpiId !== 'premium_time_progress_achievement_rate') {
      changeText = `${changePrefix}${diff.toFixed(1)} p.p.`
    }
    
    return {
        diff,
        change: changeText,
        changePerc: previous !== 0 && isFinite(diffPerc) ? `(${changePrefix}${diffPerc.toFixed(1)}%)` : '',
        isBetter: isBetter,
    };
};
