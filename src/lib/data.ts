
// src/lib/data.ts

import { KPIS } from "./kpi-config";
import type { RawBusinessData, KpiValues, DashboardData, AnalysisMode, TrendData, ProcessedBusinessData, KpiKey, PeriodSummary, PremiumTarget } from "./types";

// =================================================================
// LVL 4: 核心指标计算 (Core KPI Calculation)
// =================================================================
// 这是最基础的计算单元，负责为单条数据记录（可以是一条业务线，也可以是聚合后的总计）计算出所有的核心KPI指标。

/**
 * Calculates all KPI values for a single row of raw data.
 * @param data - A single row of business data.
 * @param totalPremiumWrittenInScope - The total premium written for the entire scope (all business types), used for calculating premium share.
 * @returns An object containing all calculated KPI values.
 */
export const calculateKpis = (
    data: RawBusinessData, 
    totalPremiumWrittenInScope: number = 0, 
    premiumTarget: PremiumTarget = {},
    latestPopDataForThisBusiness: KpiValues | null,
    latestPopDataForScope: KpiValues | null
): KpiValues => {
  const p = { ...data };
  const annualPremiumTarget = premiumTarget[data.business_type] || 0;
  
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
  const avg_expense_per_policy = safeDivide(expense_amount * 10000, policy_count);

  const time_progress = calculateTimeProgress(p.period_id);

  // --- Start of Time Progress KPI Calculation ---
  
  // Premium KPIs
  const premium_achievement_rate_ytd = safeDivide(p.premium_written, annualPremiumTarget) * 100;
  const premium_time_progress_achievement_rate = safeDivide(premium_achievement_rate_ytd, time_progress) * 100;
  const premium_gap = annualPremiumTarget - p.premium_written;

  // Policy Count KPIs
  const latestAvgPremiumForThisBusiness = (latestPopDataForThisBusiness?.premium_written ?? 0) * 10000 / (latestPopDataForThisBusiness?.policy_count ?? 0);
  const latestAvgPremiumForScope = (latestPopDataForScope?.premium_written ?? 0) * 10000 / (latestPopDataForScope?.policy_count ?? 0);
  const derivedAvgPremium = latestAvgPremiumForThisBusiness || latestAvgPremiumForScope;
  const annual_policy_count_target = safeDivide(annualPremiumTarget * 10000, derivedAvgPremium);
  const policy_count_achievement_rate_ytd = safeDivide(policy_count, annual_policy_count_target) * 100;
  const policy_count_time_progress_achievement_rate = safeDivide(policy_count_achievement_rate_ytd, time_progress) * 100;
  
  // Avg Premium KPIs
  const latestPolicyCountForThisBusiness = latestPopDataForThisBusiness?.policy_count || 0;
  const latestPolicyCountForScope = latestPopDataForScope?.policy_count || 0;
  const derivedPolicyCount = latestPolicyCountForThisBusiness || latestPolicyCountForScope;
  const annual_avg_premium_target = safeDivide(annualPremiumTarget * 10000, derivedPolicyCount);
  const avg_premium_achievement_rate_ytd = safeDivide(p.avg_premium_per_policy, annual_avg_premium_target) * 100;
  const avg_premium_per_policy_time_progress_achievement_rate = safeDivide(avg_premium_achievement_rate_ytd, time_progress) * 100;

  // --- End of Time Progress KPI Calculation ---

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
    avg_commercial_index: p.avg_commercial_index,
    avg_expense_per_policy,

    // Time Progress Main KPIs
    premium_time_progress_achievement_rate,
    policy_count_time_progress_achievement_rate,
    avg_premium_per_policy_time_progress_achievement_rate,
    
    // Time Progress Factor KPIs
    time_progress,
    annual_premium_target: annualPremiumTarget,
    premium_achievement_rate_ytd,
    annual_policy_count_target,
    policy_count_achievement_rate_ytd,
    annual_avg_premium_target,
    avg_premium_achievement_rate_ytd,
    premium_gap
  };
};

/**
 * Recalculates all ratio and average KPIs based on a set of PoP totals.
 * This is crucial for correctly calculating ratios and averages for a PoP, as they cannot be simply subtracted.
 * @param popTotals - An object with PoP values for absolute metrics (amount, count).
 * @param totalPremiumWrittenInScope - Total premium for the scope in the current period.
 * @returns A fully recalculated KpiValues object for the PoP.
 */
const recalculateAllKpisFromPopTotals = (
    popTotals: KpiValues, 
    ytdTotals: KpiValues,
    totalPremiumWrittenInScope: number, 
    periodId: string, 
    premiumTargets: PremiumTarget,
    businessType: string,
    latestPopDataForThisBusiness: KpiValues | null,
    latestPopDataForScope: KpiValues | null
): KpiValues => {
    const p = popTotals;
    const annualPremiumTarget = premiumTargets[businessType] || 0;
    
    // First, recalculate averages based on PoP totals
    const avg_premium_per_policy = safeDivide(p.premium_written * 10000, p.policy_count);
    const avg_loss_per_case = safeDivide(p.total_loss_amount * 10000, p.claim_count);
    const avg_expense_per_policy = safeDivide(p.expense_amount * 10000, p.policy_count);
    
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
    
    const time_progress = calculateTimeProgress(periodId);

    // --- Start of Time Progress KPI Calculation for POP ---
    // CORRECTED: Use YTD values for achievement rates to compare against time progress.

    // Premium KPIs
    const premium_achievement_rate_ytd = safeDivide(ytdTotals.premium_written, annualPremiumTarget) * 100;
    const premium_time_progress_achievement_rate = safeDivide(premium_achievement_rate_ytd, time_progress) * 100;
    const premium_gap = (annualPremiumTarget * (time_progress / 100)) - p.premium_written;

    // Policy Count KPIs
    const latestAvgPremiumForThisBusiness = (latestPopDataForThisBusiness?.premium_written ?? 0) * 10000 / (latestPopDataForThisBusiness?.policy_count ?? 0);
    const latestAvgPremiumForScope = (latestPopDataForScope?.premium_written ?? 0) * 10000 / (latestPopDataForScope?.policy_count ?? 0);
    const derivedAvgPremium = latestAvgPremiumForThisBusiness || latestAvgPremiumForScope;
    const annual_policy_count_target = safeDivide(annualPremiumTarget * 10000, derivedAvgPremium);
    const policy_count_achievement_rate_ytd = safeDivide(ytdTotals.policy_count, annual_policy_count_target) * 100;
    const policy_count_time_progress_achievement_rate = safeDivide(policy_count_achievement_rate_ytd, time_progress) * 100;
    
    // Avg Premium KPIs
    const latestPolicyCountForThisBusiness = latestPopDataForThisBusiness?.policy_count || 0;
    const latestPolicyCountForScope = latestPopDataForScope?.policy_count || 0;
    const derivedPolicyCount = latestPolicyCountForThisBusiness || latestPolicyCountForScope;
    const annual_avg_premium_target = safeDivide(annualPremiumTarget * 10000, derivedPolicyCount);
    const avg_premium_achievement_rate_ytd = safeDivide(ytdTotals.avg_premium_per_policy, annual_avg_premium_target) * 100;
    const avg_premium_per_policy_time_progress_achievement_rate = safeDivide(avg_premium_achievement_rate_ytd, time_progress) * 100;
    // --- End of Time Progress KPI Calculation ---


    return {
        ...p,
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
        premium_share,
        
        // Time Progress Main KPIs
        premium_time_progress_achievement_rate,
        policy_count_time_progress_achievement_rate,
        avg_premium_per_policy_time_progress_achievement_rate,

        // Time Progress Factor KPIs
        time_progress,
        annual_premium_target: annualPremiumTarget,
        premium_achievement_rate_ytd,
        annual_policy_count_target,
        policy_count_achievement_rate_ytd,
        annual_avg_premium_target,
        avg_premium_achievement_rate_ytd,
        premium_gap
    };
};

// =================================================================
// LVL 3: 数据聚合 (Aggregation)
// =================================================================
// 这一层负责将多条业务线的数据聚合为一条总计数据。

/**
 * Aggregates an array of raw business data into a single summary row.
 * @param data - An array of RawBusinessData for a specific period and scope.
 * @returns A single RawBusinessData object representing the sum.
 */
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
    business_type: '车险整体',
    premium_written: total.premium_written,
    premium_earned: total.premium_earned,
    total_loss_amount: total.total_loss_amount,
    claim_count: total.claim_count,
    expense_amount_raw: total.expense_amount_raw,
    avg_premium_per_policy: isNaN(avg_premium_per_policy) ? 0 : avg_premium_per_policy,
    expense_ratio: isNaN(expense_ratio) ? 0 : expense_ratio,
    avg_commercial_index: isNaN(avg_commercial_index) ? 0 : avg_commercial_index,
    // These are calculated later, so initial values don't matter here
    claim_frequency: 0, loss_ratio: 0, variable_cost_ratio: 0, avg_loss_per_case: 0,
  };
};

/**
 * Calculates the period-over-period difference for absolute value KPIs.
 * Note: This only subtracts amounts and counts. Ratios and averages are recalculated later.
 * @param current - The KpiValues for the current period.
 * @param previous - The KpiValues for the previous period.
 * @returns A KpiValues object containing the PoP differences for absolute values.
 */
export const calculatePeriodOverPeriod = (current: KpiValues, previous: KpiValues): KpiValues => {
    const popKpis = {} as KpiValues;
    for (const key in current) {
        const kpiKey = key as KpiKey;
        const kpiDef = KPIS[kpiKey];
        if (kpiDef && (kpiDef.type === 'amount' || kpiDef.type === 'count')) {
             popKpis[kpiKey] = current[kpiKey] - (previous ? previous[kpiKey] : 0);
        } else {
            // For ratios, averages, and indices, we carry over the current value.
            // They will be recalculated from PoP totals in recalculateAllKpisFromPopTotals.
            popKpis[kpiKey] = current[kpiKey];
        }
    }
    return popKpis;
};

// =================================================================
// LVL 2: 周期数据处理 (Period Processing)
// =================================================================
// 这一层负责处理单个完整周期的数据，无论是年累计（YTD）还是当周（PoP）。

/**
 * Processes all data for a single period to generate a PeriodSummary.
 * This includes filtering, calculating KPIs for each business type, and calculating the summary KPIs.
 * @param allRawData - The complete raw dataset.
 * @param periodId - The ID of the period to process.
 * @param businessTypeFilter - The function to filter business types.
 * @param selectedBusinessTypes - The array of selected business types.
 * @returns A fully processed PeriodSummary object.
 */
const getProcessedPeriodData = (
    allRawData: RawBusinessData[], 
    periodId: string, 
    businessTypeFilter: (d: RawBusinessData) => boolean,
    selectedBusinessTypes: string[],
    premiumTargets: PremiumTarget,
    latestPopTrendData: TrendData | null
): PeriodSummary => {
    const rawDataForPeriod = allRawData.filter(d => d.period_id === periodId);
    
    // This is the total premium for ALL business types in this period, used as the denominator for 'premium_share'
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
    
    const latestPopDataForScope = latestPopTrendData?.pop_kpis || null;

    const filteredData = rawDataForPeriod.filter(businessTypeFilter);
    
    const byBusinessType = filteredData.map(d => {
        const latestPopDataForThisBusiness = latestPopTrendData?.pop_byBusinessType.find(b => b.businessType === d.business_type)?.kpis || null;
        const kpis = calculateKpis(d, totalPremiumAllTypesForPeriod, premiumTargets, latestPopDataForThisBusiness, latestPopDataForScope);
        return {
            businessType: d.business_type,
            kpis,
            vcr: kpis.variable_cost_ratio,
        };
    });

    const summaryData = aggregateRawData(filteredData);
    const summaryTarget = selectedBusinessTypes.length > 0
        ? selectedBusinessTypes.reduce((sum, bt) => sum + (premiumTargets[bt] || 0), 0)
        : premiumTargets['车险整体'] || 0;
        
    const summaryKpis = calculateKpis(summaryData, totalPremiumAllTypesForPeriod, {'车险整体': summaryTarget}, null, latestPopDataForScope);
    
    return {
        periodId: periodId,
        kpis: summaryKpis,
        dynamicKpiId: dynamicKpiId,
        byBusinessType: byBusinessType
    };
};

/**
 * Calculates the absolute Period-over-Period (PoP) summary by subtracting two YTD summaries.
 * @param currentYtd - The processed summary for the current period (YTD).
 * @param previousYtd - The processed summary for the previous period (YTD).
 * @returns A fully recalculated PeriodSummary object representing the PoP data.
 */
const calculateAbsolutePop = (
    currentYtd: PeriodSummary, 
    previousYtd: PeriodSummary, 
    premiumTargets: PremiumTarget,
    latestPopTrendData: TrendData | null
): PeriodSummary => {
    const totalPremiumAllTypesCurrentPeriod = currentYtd.byBusinessType.reduce((sum, d) => sum + d.kpis['premium_written'], 0);
    const latestPopDataForScope = latestPopTrendData?.pop_kpis || null;

    // 1. Calculate PoP for the summary totals
    const popBaseKpis = calculatePeriodOverPeriod(currentYtd.kpis, previousYtd.kpis);
    const popRecalculatedKpis = recalculateAllKpisFromPopTotals(popBaseKpis, currentYtd.kpis, totalPremiumAllTypesCurrentPeriod, currentYtd.periodId, premiumTargets, '车险整体', null, latestPopDataForScope);

    // 2. Calculate PoP for each business type
    const popByBusinessType = currentYtd.byBusinessType.map(currentBusiness => {
        const prevBusiness = previousYtd.byBusinessType.find(pb => pb.businessType === currentBusiness.businessType);
        
        const popBusinessBaseKpis = calculatePeriodOverPeriod(currentBusiness.kpis, prevBusiness?.kpis);
        const ytdBusinessKpis = currentBusiness.kpis;
        
        const latestPopDataForThisBusiness = latestPopTrendData?.pop_byBusinessType.find(b => b.businessType === currentBusiness.businessType)?.kpis || null;
        
        const popBusinessRecalculatedKpis = recalculateAllKpisFromPopTotals(popBusinessBaseKpis, ytdBusinessKpis, totalPremiumAllTypesCurrentPeriod, currentYtd.periodId, premiumTargets, currentBusiness.businessType, latestPopDataForThisBusiness, latestPopDataForScope);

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
// 这是最高层级的函数，负责根据UI选择，编排整个数据处理流程。

/**
 * The main data processing function for the dashboard.
 * Orchestrates filtering, aggregation, and calculation based on user selections.
 * @returns A comprehensive DashboardData object for UI rendering.
 */
export const processDashboardData = (
  allRawData: RawBusinessData[],
  currentPeriodId: string,
  comparePeriodId: string,
  selectedBusinessTypes: string[],
  analysisMode: AnalysisMode,
  premiumTargets: PremiumTarget,
  trendData: TrendData[] | null
): DashboardData => {
  
    const businessTypeFilter = (d: RawBusinessData) =>
        selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    
    const { periods } = extractFilterOptions(allRawData);
    const latestPopTrendData = trendData && trendData.length > 0 ? trendData[0] : null;
    
    // --- YTD / Comparison Mode Logic ---
    if (analysisMode === 'ytd' || analysisMode === 'comparison') {
        const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData);
        const compareYtdSummary = getProcessedPeriodData(allRawData, comparePeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData);
        
        return {
            byBusinessType: currentYtdSummary.byBusinessType,
            summary: currentYtdSummary,
            compareSummary: compareYtdSummary,
            popSummary: null, // Not applicable in this mode
        };
    }

    // --- POP (Period-over-Period) Mode Logic ---
    // This mode requires 3 consecutive periods to calculate current PoP and the comparison (previous) PoP.
    const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
    if (currentIdx > periods.length - 2) { // Not enough historical data
         return {
            byBusinessType: [],
            summary: getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData),
            compareSummary: getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData), // Fallback
            popSummary: null, // Signal error to the UI
         };
    }

    const prevPeriodId = periods[currentIdx + 1].id;
    
    // 1. Get YTD data for current and previous periods to calculate current PoP
    const currentYtdSummary = getProcessedPeriodData(allRawData, currentPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData);
    const prevYtdSummary = getProcessedPeriodData(allRawData, prevPeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData);
    const currentPopSummary = calculateAbsolutePop(currentYtdSummary, prevYtdSummary, premiumTargets, latestPopTrendData);
    
    // 2. Get YTD data for previous and pre-previous periods to calculate comparison PoP
    const prev2PeriodId = periods[currentIdx + 2]?.id;
    if (!prev2PeriodId) { // Handle edge case where there are only 2 periods of data
       return {
         byBusinessType: currentPopSummary.byBusinessType,
         summary: currentYtdSummary, // Main summary is always YTD for context
         // Create a zeroed-out summary for comparison
         compareSummary: { ...currentPopSummary, kpis: Object.fromEntries(Object.keys(currentPopSummary.kpis).map(k => [k, 0])) as KpiValues }, 
         popSummary: currentPopSummary,
       };
    }
    const prev2YtdSummary = getProcessedPeriodData(allRawData, prev2PeriodId, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData);
    const comparePopSummary = calculateAbsolutePop(prevYtdSummary, prev2YtdSummary, premiumTargets, latestPopTrendData);

    return {
        // For the data table in PoP mode, we show the PoP data
        byBusinessType: currentPopSummary.byBusinessType,
        // The main summary object is still the YTD summary of the current period for context
        summary: currentYtdSummary,
        // The comparison summary for PoP mode is the *previous period's PoP*
        compareSummary: comparePopSummary, 
        // The data for the KPI cards in PoP mode is the current period's PoP
        popSummary: currentPopSummary,
    };
};

/**
 * Processes data specifically for the trend chart.
 * @param allRawData - The complete raw dataset.
 * @param endPeriodId - The latest period to be included in the trend.
 * @param selectedBusinessTypes - The currently selected business types.
 * @param count - The number of periods to include in the trend.
 * @returns An array of TrendData objects.
 */
export const processTrendData = (
  allRawData: RawBusinessData[],
  endPeriodId: string,
  selectedBusinessTypes: string[],
  premiumTargets: PremiumTarget,
  count: number = 15
): TrendData[] => {
    const { periods } = extractFilterOptions(allRawData);
    const endIdx = periods.findIndex(p => p.id === endPeriodId);
    if (endIdx === -1) return [];

    // Need one extra period at the start to calculate PoP for the first data point
    const trendPeriods = periods.slice(endIdx, endIdx + count + 1).reverse();
    
    // This is a temporary TrendData to pass for calculation, we do it twice to get the correct latest pop data
    const tempLatestPopData: TrendData = {
        periodId: '', periodLabel: '', endDate: '',
        ytd_kpis: {} as KpiValues, pop_kpis: {} as KpiValues,
        ytd_byBusinessType: [], pop_byBusinessType: [], vcr: 0
    };

    // Pre-calculate latest pop data to pass into YTD calculations
    const businessTypeFilter = (d: RawBusinessData) => selectedBusinessTypes.length === 0 || selectedBusinessTypes.includes(d.business_type);
    const ytdDataForPopCal = trendPeriods.map(period => 
        getProcessedPeriodData(allRawData, period.id, businessTypeFilter, selectedBusinessTypes, premiumTargets, tempLatestPopData)
    );
    
    let latestPopTrendData: TrendData | null = null;
    if (ytdDataForPopCal.length > 1) {
        const lastYtd = ytdDataForPopCal[ytdDataForPopCal.length-1];
        const secondLastYtd = ytdDataForPopCal[ytdDataForPopCal.length-2];
        const popSummary = calculateAbsolutePop(lastYtd, secondLastYtd, premiumTargets, null);
        latestPopTrendData = {
            periodId: lastYtd.periodId,
            periodLabel: lastYtd.periodId,
            endDate: '',
            ytd_kpis: lastYtd.kpis,
            pop_kpis: popSummary.kpis,
            ytd_byBusinessType: lastYtd.byBusinessType,
            pop_byBusinessType: popSummary.byBusinessType,
            vcr: popSummary.kpis.variable_cost_ratio,
        };
    }


    // Now, recalculate with the correct latest pop data
    const ytdData = trendPeriods.map(period => 
        getProcessedPeriodData(allRawData, period.id, businessTypeFilter, selectedBusinessTypes, premiumTargets, latestPopTrendData)
    );

    return ytdData.slice(1).map((currentYtd, index) => {
        const previousYtd = ytdData[index]; // This is the YTD of the period just before currentYtd
        const popSummary = calculateAbsolutePop(currentYtd, previousYtd, premiumTargets, latestPopTrendData);
        
        return {
            periodId: currentYtd.periodId,
            periodLabel: currentYtd.periodId.replace('2025-W', 'W'),
            endDate: getEndDateFromPeriodId(currentYtd.periodId),
            ytd_kpis: currentYtd.kpis,
            pop_kpis: popSummary.kpis,
            ytd_byBusinessType: currentYtd.byBusinessType,
            pop_byBusinessType: popSummary.byBusinessType,
            vcr: popSummary.kpis.variable_cost_ratio, 
        };
    }).filter(Boolean) as TrendData[];
};


// =================================================================
// 辅助工具函数 (Utilities)
// =================================================================

/**
 * Safely divides two numbers, returning 0 if the denominator is invalid.
 */
export const safeDivide = (numerator: number, denominator: number): number => {
  if (denominator === 0 || !isFinite(denominator) || isNaN(denominator)) {
    return 0;
  }
  return numerator / denominator;
};

/**
 * Extracts all unique periods and business types from the raw data.
 * @param rawData The complete raw dataset.
 * @returns An object containing sorted lists of periods and business types.
 */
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

/**
 * Calculates the time progress for the year 2025 based on the period ID.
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

/**
 * Formats a KPI value for display based on its type and unit.
 * @param value - The numeric value of the KPI.
 * @param kpiId - The ID of the KPI to look up its metadata.
 * @param compact - Whether to use compact notation (e.g., '1.2K' instead of '1,200').
 * @returns A formatted string representation of the value.
 */
export const formatKpiValue = (value: number | undefined, kpiId: KpiKey, compact: boolean = false): string => {
    if (value == null || !isFinite(value)) return "N/A";
    const kpi = KPIS[kpiId];
    if (!kpi) return String(value);

    const options: Intl.NumberFormatOptions = {};

    switch (kpi.type) {
        case 'amount':
        case 'count':
        case 'average':
            if (kpiId === 'annual_policy_count_target') {
                 options.maximumFractionDigits = 0;
            } else if (kpiId !== 'premium_gap' && kpi.unit !== '件') {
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

/**
 * Calculates comparison metrics between two values for a given KPI.
 * @param current - The current period's value.
 * @param previous - The previous period's value.
 * @param kpiId - The ID of the KPI.
 * @returns An object with formatted change strings and a boolean indicating if the change was positive.
 */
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
    if (kpi.unit === '%') {
      changeText = `${changePrefix}${diff.toFixed(1)} p.p.`
    }
    
    return {
        diff,
        change: changeText,
        changePerc: previous !== 0 && isFinite(diffPerc) ? `(${changePrefix}${diffPerc.toFixed(1)}%)` : '',
        isBetter: isBetter,
    };
};

/**
 * Converts a period ID (e.g., '2025-W26') to an end date string (e.g., '2025-06-28').
 * @param periodId - The period ID string.
 * @returns The calculated end date string.
 */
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
 * Loads premium targets from localStorage.
 * @returns A PremiumTarget object.
 */
export const loadPremiumTargets = (): PremiumTarget => {
    try {
        const storedTargets = localStorage.getItem('insurDashPremiumTargets');
        if (storedTargets) {
            return JSON.parse(storedTargets);
        }
    } catch (e) {
        console.error("Failed to load or parse premium targets from localStorage", e);
    }
    return {};
};






    
