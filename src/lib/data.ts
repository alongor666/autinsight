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
            popKpis[kpiKey] = current[kpiKey] - (previous[kpiKey] || 0);
        } else {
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

const processPeriodData = (rawData: RawBusinessData[], totalPremiumInScope: number, dynamicKpiId: KpiKey): PeriodSummary => {
    const byBusinessType = rawData.map(d => {
        const kpis = calculateKpis(d, totalPremiumInScope);
        return {
            businessType: d.business_type,
            kpis,
            vcr: kpis.variable_cost_ratio,
        };
    });

    const summaryData = aggregateRawData(rawData);
    const summaryKpis = calculateKpis(summaryData, totalPremiumInScope);
    
    return {
        periodId: rawData.length > 0 ? rawData[0].period_id : '',
        kpis: summaryKpis,
        dynamicKpiId: dynamicKpiId,
        byBusinessType: byBusinessType
    };
};


const getProcessedPeriodData = (
    allRawData: RawBusinessData[], 
    periodId: string | undefined, 
    businessTypeFilter: (d: RawBusinessData) => boolean, 
    totalPremiumAllTypesForScope: number,
    dynamicKpiId: KpiKey
): PeriodSummary => {
    const zeroKpis = Object.values(KPIS).reduce((acc, kpi) => ({ ...acc, [kpi.id]: 0 }), {} as KpiValues);
    if (!periodId) {
        return { periodId: '', kpis: zeroKpis, dynamicKpiId: 'premium_share', byBusinessType: [] };
    }
    const rawDataForPeriod = allRawData.filter(d => d.period_id === periodId && businessTypeFilter(d));
    return processPeriodData(rawDataForPeriod, totalPremiumAllTypesForScope, dynamicKpiId);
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
    
    const { businessTypes } = extractFilterOptions(allRawData);
    const isOverallSelection = selectedBusinessTypes.length === 0 || selectedBusinessTypes.length === businessTypes.length;
    const dynamicKpiId: KpiKey = isOverallSelection ? 'premium_time_progress_achievement_rate' : 'premium_share';

    const totalPremiumAllTypesCurrentPeriod = allRawData
        .filter(d => d.period_id === currentPeriodId)
        .reduce((sum, d) => sum + d.premium_written, 0);

    if (analysisMode === 'pop') {
        const { periods } = extractFilterOptions(allRawData);
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        const prevPeriodId = periods[currentIdx + 1]?.id;
        const prev2PeriodId = periods[currentIdx + 2]?.id;

        const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, totalPremiumAllTypesCurrentPeriod, dynamicKpiId);
        const prevYtdSummary = getProcessedPeriodData(allRawData, prevPeriodId, businessTypeFilter, totalPremiumAllTypesCurrentPeriod, dynamicKpiId);
        
        // This calculates the absolute PoP values for each KPI
        const calculateAbsolutePop = (current: PeriodSummary, previous: PeriodSummary): PeriodSummary => {
            const popKpis = {} as KpiValues;
             for (const key in current.kpis) {
                const kpiKey = key as KpiKey;
                const kpiDef = KPIS[kpiKey];
                 if (kpiDef.type === 'amount' || kpiDef.type === 'count') {
                    popKpis[kpiKey] = current.kpis[kpiKey] - (previous.kpis[kpiKey] || 0);
                } else {
                    popKpis[kpiKey] = current.kpis[kpiKey];
                }
            }
            const byBusinessType = current.byBusinessType.map(b => {
                const prevBusiness = previous.byBusinessType.find(pb => pb.businessType === b.businessType);
                const popBusinessKpis = {} as KpiValues;
                for (const key in b.kpis) {
                     const kpiKey = key as KpiKey;
                     const kpiDef = KPIS[kpiKey];
                     if (kpiDef.type === 'amount' || kpiDef.type === 'count') {
                        popBusinessKpis[kpiKey] = b.kpis[kpiKey] - (prevBusiness?.kpis[kpiKey] || 0);
                     } else {
                        popBusinessKpis[kpiKey] = b.kpis[kpiKey];
                     }
                }
                return { ...b, kpis: popBusinessKpis };
            });
            return { ...current, kpis: popKpis, byBusinessType };
        };
        
        const currentPopSummary = calculateAbsolutePop(currentYtdSummary, prevYtdSummary);
        
        const prev2YtdSummary = getProcessedPeriodData(allRawData, prev2PeriodId, businessTypeFilter, totalPremiumAllTypesCurrentPeriod, dynamicKpiId);
        const comparePopSummary = calculateAbsolutePop(prevYtdSummary, prev2YtdSummary);


        return {
            byBusinessType: currentPopSummary.byBusinessType,
            summary: currentYtdSummary,
            compareSummary: prevYtdSummary,
            popSummary: currentPopSummary,
            comparePopSummary: comparePopSummary,
        };
    }
  
    const currentDataSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, totalPremiumAllTypesCurrentPeriod, dynamicKpiId);
    const compareDataSummary = getProcessedPeriodData(allRawData, comparePeriodId, businessTypeFilter, totalPremiumAllTypesCurrentPeriod, dynamicKpiId);

    return {
        byBusinessType: currentDataSummary.byBusinessType,
        summary: currentDataSummary,
        compareSummary: compareDataSummary,
        popSummary: null,
        comparePopSummary: null,
    };
};

export const processTrendData = (
  allRawData: RawBusinessData[],
  endPeriodId: string,
  selectedBusinessTypes: string[],
  count: number = 15
): TrendData[] => {
    const periods = extractFilterOptions(allRawData).periods;
    const endIdx = periods.findIndex(p => p.id === endPeriodId);
    if (endIdx === -1) return [];

    const trendPeriods = periods.slice(endIdx, endIdx + count + 1).reverse();

    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const totalPremiumAllTypes = allRawData.reduce((sum, d) => sum + d.premium_written, 0);

    const ytdData = trendPeriods.map(period => {
        const periodData = allRawData.filter(d => d.period_id === period.id && businessTypeFilter(d));
        const aggregated = aggregateRawData(periodData);
        return {
            periodId: period.id,
            periodLabel: period.label,
            kpis: calculateKpis(aggregated, totalPremiumAllTypes),
            byBusinessType: periodData.map(d => ({
                businessType: d.business_type,
                kpis: calculateKpis(d, totalPremiumAllTypes),
                vcr: 0 // vcr is calculated inside calculateKpis
            }))
        };
    });

    return ytdData.map((current, index) => {
        const previous = ytdData[index - 1];
        if (!previous) return null; // Skip the first (earliest) period as it has no prior for PoP
        
        const pop_kpis = calculatePeriodOverPeriod(current.kpis, previous.kpis);
        
        const pop_byBusinessType = current.byBusinessType.map(b => {
            const prevBusiness = previous.byBusinessType.find(pb => pb.businessType === b.businessType);
            const popBusinessKpis = prevBusiness ? calculatePeriodOverPeriod(b.kpis, prevBusiness.kpis) : b.kpis;
            return {
                businessType: b.businessType,
                kpis: popBusinessKpis,
                vcr: popBusinessKpis.variable_cost_ratio
            };
        });
        
        return {
            periodId: current.periodId,
            periodLabel: current.periodLabel,
            endDate: getEndDateFromPeriodId(current.periodId),
            ytd_kpis: current.kpis,
            pop_kpis: pop_kpis,
            ytd_byBusinessType: current.byBusinessType,
            pop_byBusinessType: pop_byBusinessType,
            vcr: current.kpis.variable_cost_ratio,
        };
    }).filter(Boolean) as TrendData[];
};

export const formatKpiValue = (value: number, kpiId: KpiKey, compact: boolean = false): string => {
    if (value == null || !isFinite(value)) return "N/A";
    const kpi = KPIS[kpiId];
    if (!kpi) return String(value);

    const options: Intl.NumberFormatOptions = {};
    if (compact) {
        options.notation = 'compact';
        options.minimumFractionDigits = 1;
        options.maximumFractionDigits = 1;
    }

    switch (kpi.unit) {
        case '万元':
        case '元':
        case '件':
            if (!compact) options.maximumFractionDigits = 0;
            return new Intl.NumberFormat('zh-CN', options).format(value);
        case '%':
            return `${value.toFixed(1)}%`;
        case '-':
            return value.toFixed(3);
        default:
            return String(value);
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

    if (previous === 0 && current > 0) return { change: '新增', changePerc: '', isBetter: kpi.positiveChangeIs === 'increase', diff };
    if (previous === 0 && current === 0) return { change: '无变化', changePerc: '', isBetter: null, diff };

    const diffPerc = safeDivide(diff, Math.abs(previous)) * 100;
    
    let isBetter: boolean | null = null;
    if (Math.abs(diff) > 1e-6) { // Check for non-trivial change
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
        changePerc: previous !== 0 ? `(${changePrefix}${diffPerc.toFixed(1)}%)` : '',
        isBetter: isBetter,
    };
};
