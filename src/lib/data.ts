// src/lib/data.ts

import { KPIS } from "./kpi-config";
import type { RawBusinessData, KpiValues, DashboardData, AnalysisMode, TrendData, ProcessedBusinessData, KpiKey, PeriodSummary } from "./types";

export const safeDivide = (numerator: number, denominator: number): number => {
  if (denominator === 0 || !isFinite(denominator)) {
    return 0;
  }
  return numerator / denominator;
};

export const calculateKpis = (data: RawBusinessData): KpiValues => {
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
    premium_share: 0, // This will be calculated later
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
    // These are placeholders as they are calculated from other fields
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
    
    // Recalculate derived PoP metrics for logical consistency.
    // The default logic calculates the delta of YTD amounts, which is incorrect for derived values.
    const pop_loss_ratio = safeDivide(popKpis.total_loss_amount, popKpis.premium_earned) * 100;
    // expense_ratio is for the period, so using the current one is correct for PoP context.
    const pop_variable_cost_ratio = pop_loss_ratio + popKpis.expense_ratio; 
    const pop_marginal_contribution_ratio = 100 - pop_variable_cost_ratio;
    const pop_marginal_contribution_amount = popKpis.premium_earned * (pop_marginal_contribution_ratio / 100);

    // Override the simple delta calculation with the correctly derived PoP values.
    popKpis.marginal_contribution_amount = pop_marginal_contribution_amount;
    popKpis.loss_ratio = pop_loss_ratio;
    popKpis.variable_cost_ratio = pop_variable_cost_ratio;
    popKpis.marginal_contribution_ratio = pop_marginal_contribution_ratio;
    // Also recalculate other derived metrics that depend on PoP amounts/counts
    popKpis.avg_loss_per_case = safeDivide(popKpis.total_loss_amount * 10000, popKpis.claim_count);
    popKpis.avg_premium_per_policy = safeDivide(popKpis.premium_written * 10000, popKpis.policy_count);
    popKpis.premium_earned_ratio = safeDivide(popKpis.premium_earned, popKpis.premium_written) * 100;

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

const processPeriodData = (rawData: RawBusinessData[], totalPremiumInScope: number): { byBusinessType: ProcessedBusinessData[], summary: PeriodSummary } => {
    const byBusinessType = rawData.map(d => {
        const kpis = calculateKpis(d);
        kpis.premium_share = safeDivide(kpis.premium_written, totalPremiumInScope) * 100;
        return {
            businessType: d.business_type,
            kpis,
            vcr: kpis.variable_cost_ratio,
        };
    });

    const summaryData = aggregateRawData(rawData);
    const summaryKpis = calculateKpis(summaryData);
    summaryKpis.premium_share = totalPremiumInScope > 0 ? 100 : 0;
    
    const summary: PeriodSummary = {
        periodId: rawData.length > 0 ? rawData[0].period_id : '',
        kpis: summaryKpis,
    };

    return { byBusinessType, summary };
};

/**
 * Handles the specific data processing logic for Period-over-Period (PoP) analysis.
 */
function processPopData(
    allRawData: RawBusinessData[],
    currentPeriodId: string,
    selectedBusinessTypes: string[],
    totalPremiumAllTypes: number
) {
    const periods = extractFilterOptions(allRawData).periods;
    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
    const prevPeriodId = periods[currentIdx + 1]?.id || '';
    const prev2PeriodId = periods[currentIdx + 2]?.id || '';

    const currentYtdRaw = allRawData.filter(d => d.period_id === currentPeriodId && businessTypeFilter(d));
    const currentYtd = processPeriodData(currentYtdRaw, totalPremiumAllTypes);
    
    const prevYtdRaw = allRawData.filter(d => d.period_id === prevPeriodId && businessTypeFilter(d));
    const prevYtd = processPeriodData(prevYtdRaw, totalPremiumAllTypes);
    
    const prev2YtdRaw = allRawData.filter(d => d.period_id === prev2PeriodId && businessTypeFilter(d));
    const prev2Ytd = processPeriodData(prev2YtdRaw, totalPremiumAllTypes);

    const currentPopSummary = calculatePeriodOverPeriod(currentYtd.summary.kpis, prevYtd.summary.kpis);
    const comparePopSummary = calculatePeriodOverPeriod(prevYtd.summary.kpis, prev2Ytd.summary.kpis);

    const currentPopByBusiness = currentYtd.byBusinessType.map(b => {
        const prevBusiness = prevYtd.byBusinessType.find(p => p.businessType === b.businessType);
        // Ensure that if a business didn't exist in the previous period, we treat its KPIs as 0.
        const prevKpis = prevBusiness?.kpis || Object.keys(b.kpis).reduce((acc, key) => ({...acc, [key]: 0}), {} as KpiValues);
        return { ...b, kpis: calculatePeriodOverPeriod(b.kpis, prevKpis) };
    });
    
    const currentData = { byBusinessType: currentPopByBusiness, summary: { ...currentYtd.summary, kpis: currentPopSummary } };
    const compareData = { byBusinessType: [], summary: { ...prevYtd.summary, kpis: comparePopSummary } };

    return { currentData, compareData };
}

export const processDashboardData = (
  allRawData: RawBusinessData[],
  currentPeriodId: string,
  comparePeriodId: string,
  selectedBusinessTypes: string[],
  analysisMode: AnalysisMode
): DashboardData => {
  
    const totalPremiumAllTypes = allRawData
        .filter(d => d.period_id === currentPeriodId)
        .reduce((sum, d) => sum + d.premium_written, 0);

    if (analysisMode === 'pop') {
        const { currentData, compareData } = processPopData(allRawData, currentPeriodId, selectedBusinessTypes, totalPremiumAllTypes);
        return {
            byBusinessType: currentData.byBusinessType,
            summary: currentData.summary,
            compareSummary: compareData.summary,
        };
    }
  
    // Logic for 'ytd' and 'comparison' modes
    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const currentPeriodRaw = allRawData.filter(d => d.period_id === currentPeriodId && businessTypeFilter(d));
    const currentData = processPeriodData(currentPeriodRaw, totalPremiumAllTypes);

    const comparePeriodRaw = allRawData.filter(d => d.period_id === comparePeriodId && businessTypeFilter(d));
    const compareData = processPeriodData(comparePeriodRaw, totalPremiumAllTypes);

    return {
        byBusinessType: currentData.byBusinessType,
        summary: currentData.summary,
        compareSummary: compareData.summary,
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

    // Ensure we don't go out of bounds, and also include one extra period for PoP calculation
    const trendPeriods = periods.slice(endIdx, endIdx + count + 1).reverse();

    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);

    const ytdData = trendPeriods.map(period => {
        const periodData = allRawData.filter(d => d.period_id === period.id && businessTypeFilter(d));
        const aggregated = aggregateRawData(periodData);
        return {
            periodId: period.id,
            periodLabel: period.label,
            kpis: calculateKpis(aggregated)
        };
    });

    return ytdData.map((current, index) => {
        const previous = ytdData[index - 1];
        if (!previous) return null; // Skip the first (earliest) period as it has no prior for PoP
        const pop_kpis = calculatePeriodOverPeriod(current.kpis, previous.kpis);
        return {
            periodId: current.periodId,
            periodLabel: current.periodLabel,
            ytd_kpis: current.kpis,
            pop_kpis: pop_kpis,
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
            if (!compact) options.minimumFractionDigits = 0;
            if (!compact) options.maximumFractionDigits = 1;
            return new Intl.NumberFormat('zh-CN', options).format(value);
        case '元':
            if (!compact) options.minimumFractionDigits = 0;
            if (!compact) options.maximumFractionDigits = 0;
             return new Intl.NumberFormat('zh-CN', { ...options, style: 'decimal' }).format(value);
        case '%':
            return `${value.toFixed(1)}%`;
        case '件':
             if (!compact) options.minimumFractionDigits = 0;
             return new Intl.NumberFormat('zh-CN', { ...options, style: 'decimal' }).format(value);
        case '-':
            return value.toFixed(3);
        default:
            return String(value);
    }
};

export const getComparisonMetrics = (current: number, previous: number, kpiId: KpiKey) => {
    const kpi = KPIS[kpiId];
    if (current == null || !isFinite(current)) return { change: 'N/A', changePerc: '', isBetter: null };
    if (previous == null || !isFinite(previous)) return { change: 'N/A', changePerc: '', isBetter: null };
    if (previous === 0 && current > 0) return { change: '新增', changePerc: '', isBetter: kpi.positiveChangeIs === 'increase' };
    if (previous === 0 && current === 0) return { change: '无变化', changePerc: '', isBetter: null };

    const diff = current - previous;
    const diffPerc = safeDivide(diff, Math.abs(previous)) * 100;
    
    let isBetter: boolean | null = null;
    if (Math.abs(diff) > 1e-6) { // Check for non-trivial change
        isBetter = kpi.positiveChangeIs === 'increase' ? diff > 0 : diff < 0;
    }

    const changePrefix = diff > 0 ? '+' : '';
    let changeText = `${changePrefix}${formatKpiValue(diff, kpiId)}`;
    if (kpi.unit === '%') {
      changeText = `${changePrefix}${diff.toFixed(1)} p.p.`
    }
    
    return {
        change: changeText,
        changePerc: previous !== 0 ? `(${changePrefix}${diffPerc.toFixed(1)}%)` : '',
        isBetter: isBetter,
    };
};
