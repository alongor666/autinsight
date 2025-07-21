// src/lib/ai-text-generator.ts
import { formatKpiValue, getComparisonMetrics, safeDivide } from "./data";
import { KPIS } from "./kpi-config";
import type { DashboardState, ProcessedBusinessData, KpiKey, PeriodSummary, DiagnosticReport, Contributor, AnalysisStep, DiagnosticFinding, ContributorDetail, PremiumDriverAnalysis } from "./types";

/**
 * Gets the current and previous period's POP (Period-over-Period) data.
 * This is the foundational data source for all AI analysis.
 */
const getPeriodOverPeriodData = (params: DashboardState): { current: PeriodSummary | null, previous: PeriodSummary | null } => {
    if (!params.trendData || params.trendData.length < 2) {
        return { current: null, previous: null };
    }

    // Use the last two entries for current and previous week's data
    const currentTrend = params.trendData[params.trendData.length - 1];
    const previousTrend = params.trendData[params.trendData.length - 2];
    
    if (!currentTrend || !previousTrend) return { current: null, previous: null };
    
    const currentSummary: PeriodSummary = {
        periodId: currentTrend.periodId,
        kpis: currentTrend.pop_kpis,
        byBusinessType: currentTrend.pop_byBusinessType,
        dynamicKpiId: params.processedData?.summary.dynamicKpiId || 'premium_share'
    };

    const previousSummary: PeriodSummary = {
        periodId: previousTrend.periodId,
        kpis: previousTrend.pop_kpis,
        byBusinessType: previousTrend.pop_byBusinessType,
        dynamicKpiId: params.processedData?.summary.dynamicKpiId || 'premium_share'
    };

    return { current: currentSummary, previous: previousSummary };
};


/**
 * Generic drill-down analysis engine to find top contributors for a KPI change.
 * Can find top contributors for an increase or decrease.
 */
const findTopContributors = (
    kpiId: KpiKey,
    changeType: 'increase' | 'decrease', // 'increase' looks for largest positive diffs, 'decrease' for largest negative diffs.
    currentByBusiness: ProcessedBusinessData[],
    previousByBusiness: ProcessedBusinessData[]
): Contributor[] => {
    const previousMap = new Map(previousByBusiness.map(d => [d.businessType, d.kpis[kpiId]]));

    const diffs = currentByBusiness.map(current => {
        const previousValue = previousMap.get(current.businessType) || 0;
        const currentValue = current.kpis[kpiId];
        return {
            businessType: current.businessType,
            diff: currentValue - previousValue,
            currentValue,
            previousValue,
        };
    }).filter(d => Math.abs(d.diff) > 1e-6);

    if (changeType === 'increase') {
        diffs.sort((a, b) => b.diff - a.diff);
    } else { // 'decrease'
        diffs.sort((a, b) => a.diff - b.diff);
    }

    return diffs.slice(0, 3).map(item => {
        const comparison = getComparisonMetrics(item.currentValue, item.previousValue, kpiId);
        return {
            ...item,
            changeDescription: `${comparison.change} ${comparison.changePerc}`.trim()
        }
    });
};

/**
 * Finds business types contributing to over 80% of a KPI's total negative change.
 */
const findParetoContributors = (
    kpiId: KpiKey,
    currentByBusiness: ProcessedBusinessData[],
    previousByBusiness: ProcessedBusinessData[]
): Contributor[] => {
    const previousMap = new Map(previousByBusiness.map(d => [d.businessType, d.kpis[kpiId]]));

    const allNegativeDiffs = currentByBusiness.map(current => {
        const previousValue = previousMap.get(current.businessType) || 0;
        const currentValue = current.kpis[kpiId];
        return {
            businessType: current.businessType,
            diff: currentValue - previousValue,
            currentValue,
            previousValue,
        };
    }).filter(d => d.diff < -1e-6)
      .sort((a, b) => a.diff - b.diff);

    const totalNegativeChange = allNegativeDiffs.reduce((sum, item) => sum + item.diff, 0);

    if (totalNegativeChange === 0) return [];

    let cumulativeImpact = 0;
    const contributors: Contributor[] = [];
    for (const item of allNegativeDiffs) {
        if (cumulativeImpact / totalNegativeChange < 0.8) {
             const comparison = getComparisonMetrics(item.currentValue, item.previousValue, kpiId);
             contributors.push({
                 ...item,
                 changeDescription: `${comparison.change} ${comparison.changePerc}`.trim()
             });
             cumulativeImpact += item.diff;
        } else {
            break;
        }
    }
    return contributors;
};

/**
 * Analyzes the drivers for a change in premium_written for a single business type.
 */
const analyzePremiumDriversForBusinessType = (
    businessType: string,
    current: PeriodSummary,
    previous: PeriodSummary,
): PremiumDriverAnalysis => {
    const currentData = current.byBusinessType.find(d => d.businessType === businessType);
    const previousData = previous.byBusinessType.find(d => d.businessType === businessType);
    if (!currentData || !previousData) return { insight: "数据不足", details: [] };

    const drivers: ContributorDetail[] = [];
    const insights: string[] = [];

    // Analyze Policy Count vs Avg Premium
    const policyCountComp = getComparisonMetrics(currentData.kpis.policy_count, previousData.kpis.policy_count, 'policy_count');
    const avgPremiumComp = getComparisonMetrics(currentData.kpis.avg_premium_per_policy, previousData.kpis.avg_premium_per_policy, 'avg_premium_per_policy');
    
    drivers.push({ kpiId: 'policy_count', ...policyCountComp });
    drivers.push({ kpiId: 'avg_premium_per_policy', ...avgPremiumComp });

    if (Math.abs(policyCountComp.diff) > Math.abs(avgPremiumComp.diff * currentData.kpis.policy_count / 10000)) {
         insights.push("主要由“保单件数”下滑驱动。");
    } else {
         insights.push("主要由“单均保费”下滑驱动。");
    }

    // 3rd level drill-down
    const avgCommercialIndexComp = getComparisonMetrics(currentData.kpis.avg_commercial_index, previousData.kpis.avg_commercial_index, 'avg_commercial_index');
    if (avgPremiumComp.isBetter === false && avgCommercialIndexComp.isBetter === false) {
        insights.push("“单均保费”下滑与“自主系数”降低（折扣加大）存在关联。");
    }
    drivers.push({ kpiId: 'avg_commercial_index', ...avgCommercialIndexComp });
    
    const expenseRatioComp = getComparisonMetrics(currentData.kpis.expense_ratio, previousData.kpis.expense_ratio, 'expense_ratio');
    if (policyCountComp.isBetter === false && expenseRatioComp.isBetter === false) {
        insights.push("“保单件数”减少可能与“费用率”下降导致的市场竞争力不足有关。");
    }
    drivers.push({ kpiId: 'expense_ratio', ...expenseRatioComp });

    return { insight: insights.join(' '), details: drivers };
};


/**
 * Secondary drill-down for total_loss_amount.
 */
const analyzeTotalLossAmountDrivers = (current: PeriodSummary, previous: PeriodSummary): AnalysisStep => {
    const claimCountChange = current.kpis.claim_count - previous.kpis.claim_count;
    const avgLossChange = current.kpis.avg_loss_per_case - previous.kpis.avg_loss_per_case;
    
    const claimCountRelativeChange = Math.abs(safeDivide(claimCountChange, previous.kpis.claim_count));
    const avgLossRelativeChange = Math.abs(safeDivide(avgLossChange, previous.kpis.avg_loss_per_case));

    if (claimCountChange > 0 && (avgLossChange <= 0 || claimCountRelativeChange >= avgLossRelativeChange)) {
        return {
            kpiId: 'claim_count',
            insight: '总赔款增长的核心驱动力为“已报件数”（出险频率）的增加。',
            contributors: findTopContributors('claim_count', 'increase', current.byBusinessType, previous.byBusinessType)
        };
    } else {
        return {
            kpiId: 'avg_loss_per_case',
            insight: '总赔款增长的核心驱动力为“案均赔款”（赔案严重程度）的增加。',
            contributors: findTopContributors('avg_loss_per_case', 'increase', current.byBusinessType, previous.byBusinessType)
        };
    }
}


/**
 * Generates a structured analysis for a given KPI, implementing the "5-Why" logic.
 */
const generateDrillDownAnalysis = (
    kpiId: KpiKey,
    current: PeriodSummary,
    previous: PeriodSummary
): AnalysisStep => {

    switch (kpiId) {
        case 'loss_ratio': {
            const lossAmountChange = current.kpis.total_loss_amount - previous.kpis.total_loss_amount;
            const earnedPremiumChange = current.kpis.premium_earned - previous.kpis.premium_earned;
            
            // Simplified relative contribution. A more robust model would be more complex.
            const totalChange = Math.abs(lossAmountChange) + Math.abs(earnedPremiumChange);
            const lossAmountWeight = safeDivide(Math.abs(lossAmountChange), totalChange);
            
            if (lossAmountChange > 0 && lossAmountWeight >= 0.5) {
                return {
                    kpiId: 'total_loss_amount',
                    insight: "赔付率恶化的主因在于“总赔款”（分子）增长过快。",
                    subAnalysis: analyzeTotalLossAmountDrivers(current, previous)
                };
            } else {
                return {
                    kpiId: 'premium_earned',
                    insight: "赔付率恶化的主因在于“满期保费”（分母）增长乏力或下降。",
                    contributors: findTopContributors('premium_earned', 'decrease', current.byBusinessType, previous.byBusinessType)
                };
            }
        }
        
        case 'expense_ratio': {
            const expenseAmountChange = current.kpis.expense_amount - previous.kpis.expense_amount;
            const premiumWrittenChange = current.kpis.premium_written - previous.kpis.premium_written;

            const totalChange = Math.abs(expenseAmountChange) + Math.abs(premiumWrittenChange);
            const expenseAmountWeight = safeDivide(Math.abs(expenseAmountChange), totalChange);
            
            if (expenseAmountChange > 0 && expenseAmountWeight >= 0.5) {
                return {
                    kpiId: 'expense_amount',
                    insight: "费用率恶化的主因在于“费用额”（分子）增长过快。",
                    contributors: findTopContributors('expense_amount', 'increase', current.byBusinessType, previous.byBusinessType)
                };
            } else {
                return {
                    kpiId: 'premium_written',
                    insight: "费用率恶化的主因在于“跟单保费”（分母）增长乏力或下降。",
                    contributors: findParetoContributors('premium_written', current.byBusinessType, previous.byBusinessType),
                    premiumDriverAnalysis: true,
                };
            }
        }

        case 'variable_cost_ratio': {
             const lossRatioComparison = getComparisonMetrics(current.kpis.loss_ratio, previous.kpis.loss_ratio, 'loss_ratio');
             const expenseRatioComparison = getComparisonMetrics(current.kpis.expense_ratio, previous.kpis.expense_ratio, 'expense_ratio');
             
             if (lossRatioComparison.diff > expenseRatioComparison.diff) {
                 return {
                    kpiId: 'loss_ratio',
                    insight: `变动成本率的上升主要由“${KPIS.loss_ratio.name}”的恶化驱动。`,
                    subAnalysis: generateDrillDownAnalysis('loss_ratio', current, previous)
                 }
             } else {
                 return {
                    kpiId: 'expense_ratio',
                    insight: `变动成本率的上升主要由“${KPIS.expense_ratio.name}”的恶化驱动。`,
                    subAnalysis: generateDrillDownAnalysis('expense_ratio', current, previous)
                 }
             }
        }

        case 'marginal_contribution_ratio': {
            return {
                kpiId: 'variable_cost_ratio',
                insight: `边际贡献率的下降，根源在于“${KPIS.variable_cost_ratio.name}”的上升。`,
                subAnalysis: generateDrillDownAnalysis('variable_cost_ratio', current, previous)
            }
        }

        case 'premium_time_progress_achievement_rate': {
            const contributors = findParetoContributors('premium_written', current.byBusinessType, previous.byBusinessType);
            return {
                kpiId: 'premium_written',
                insight: '保费时间进度未达标，根源在于“跟单保费”增长乏力。核心影响业务如下（贡献超80%）：',
                contributors: contributors,
                premiumDriverAnalysis: true, // Flag to trigger deeper analysis in the UI
            }
        }

        // Generic fallback for other KPIs
        default: {
            const kpi = KPIS[kpiId];
            const changeType = kpi.positiveChangeIs === 'increase' ? 'decrease' : 'increase';
            return {
                kpiId,
                insight: `“${kpi.name}”出现恶化，以下是主要影响业务：`,
                contributors: findTopContributors(kpiId, changeType, current.byBusinessType, previous.byBusinessType)
            };
        }
    }
};

/**
 * Main function to generate the structured diagnostic report for a single KPI.
 */
export const generateDiagnosticReport = (params: DashboardState, kpiId: KpiKey): DiagnosticReport | { error: string } => {
    if (params.status !== 'ready') {
        return { error: "数据尚未准备好，无法生成诊断报告。" };
    }

    const { current, previous } = getPeriodOverPeriodData(params);
    if (!current || !previous) {
        return { error: `无法为“${KPIS[kpiId].name}”生成诊断报告，需要至少连续两周的数据。` };
    }

    const currentValue = current.kpis[kpiId];
    const previousValue = previous.kpis[kpiId];
    const comparison = getComparisonMetrics(currentValue, previousValue, kpiId);
    
    if (comparison.isBetter !== false) {
        return { error: `指标“${KPIS[kpiId].name}”并未恶化，无需诊断。`};
    }

    const primaryFinding: DiagnosticFinding = {
        kpiId,
        finding: `${KPIS[kpiId].name} 趋势恶化`,
        changeDescription: `${comparison.change} ${comparison.changePerc}`.trim(),
    };

    const rootCauseAnalysis = generateDrillDownAnalysis(kpiId, current, previous);
    
    // Add premium driver analysis if flagged
    if (rootCauseAnalysis.premiumDriverAnalysis && rootCauseAnalysis.contributors) {
        for (const contributor of rootCauseAnalysis.contributors) {
            contributor.premiumDriverAnalysis = analyzePremiumDriversForBusinessType(contributor.businessType, current, previous);
        }
    }

    return {
        primaryFinding,
        rootCauseAnalysis,
        nextSteps: {
            title: "下一步建议",
            suggestions: [
                "与归因表格中的业务线负责人沟通，了解一线具体情况。",
                "结合其他图表（如趋势、占比）进行交叉验证。",
                "考虑外部市场环境变化对该指标的影响。"
            ]
        }
    };
};
