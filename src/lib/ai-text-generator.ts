// src/lib/ai-text-generator.ts

import { formatKpiValue, getComparisonMetrics } from "./data";
import { KPIS } from "./kpi-config";
import type { DashboardState, ProcessedBusinessData, KpiKey, TrendData, PeriodSummary } from "./types";

interface AiTextGeneratorParams extends DashboardState {
  activeChart?: string;
  chartSpecificState?: any;
}

const generateHeader = (params: AiTextGeneratorParams, kpiId: KpiKey | null) => {
  const { currentPeriodId, periods } = params;
  const currentPeriodLabel = periods.find(p => p.id === currentPeriodId)?.label || 'N/A';
  
  const businessScope = params.selectedBusinessTypes.length === 0 || params.selectedBusinessTypes.length === params.businessTypes.length 
    ? '所有业务 (车险整体)' 
    : params.selectedBusinessTypes.join(', ');

  const title = kpiId 
    ? `${KPIS[kpiId].name} 专题诊断报告`
    : `车险经营分析报告 (全局风险扫描)`;

  return `
# ${title}

## 1. 分析背景
- **分析周期**: ${currentPeriodLabel}
- **业务范围**: ${businessScope}
`;
};


/**
 * Gets the current and previous period's POP (Period-over-Period) data.
 * This is the foundational data source for all AI analysis.
 */
const getPeriodOverPeriodData = (params: AiTextGeneratorParams): { current: PeriodSummary | null, previous: PeriodSummary | null } => {
    // We need trendData because it contains a clean list of historical PoP data
    if (!params.trendData || params.trendData.length < 2) {
        return { current: null, previous: null };
    }

    const currentTrend = params.trendData[params.trendData.length - 1];
    const previousTrend = params.trendData[params.trendData.length - 2];
    
    if (!currentTrend || !previousTrend) return { current: null, previous: null };
    
    // The data structure we need for analysis is PeriodSummary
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
 * Finds all macro-level KPIs that are worsening from a specific list.
 */
const findWorseningTrends = (currentSummary: PeriodSummary, previousSummary: PeriodSummary): { text: string, kpiIds: KpiKey[] } => {
    let worseningKpis: { name: string; change: string, id: KpiKey }[] = [];
    
    // Only evaluate the 5 core strategic KPIs
    const kpisToEvaluate: KpiKey[] = [
        'marginal_contribution_ratio',
        'variable_cost_ratio',
        'premium_time_progress_achievement_rate',
        'loss_ratio',
        'expense_ratio'
    ];

    kpisToEvaluate.forEach(kpiId => {
        const kpi = KPIS[kpiId];
        if (!kpi) return;

        // Special handling for the dynamic KPI
        const idToCheck = kpiId === 'premium_time_progress_achievement_rate' ? currentSummary.dynamicKpiId : kpiId;
        if(idToCheck === 'premium_share') return; // Don't evaluate premium_share for trends

        const currentValue = currentSummary.kpis[idToCheck];
        const previousValue = previousSummary.kpis[idToCheck];
        
        if (currentValue === null || previousValue === null || !isFinite(currentValue) || !isFinite(previousValue)) {
            return;
        }

        const comparison = getComparisonMetrics(currentValue, previousValue, idToCheck);

        if (comparison.isBetter === false) {
            worseningKpis.push({ id: idToCheck, name: KPIS[idToCheck].name, change: `${comparison.change} ${comparison.changePerc}`.trim() });
        }
    });

    if (worseningKpis.length === 0) {
        return { text: "当前所有核心指标趋势向好或保持平稳。\n", kpiIds: [] };
    }

    let markdown = "本周以下核心指标出现恶化趋势：\n";
    worseningKpis.forEach(kpi => {
        markdown += `- **${kpi.name}**: ${kpi.change}\n`;
    });

    return { text: markdown + '\n', kpiIds: worseningKpis.map(k => k.id) };
};

/**
 * Generic drill-down analysis engine.
 * Finds the top 3 contributors for a given KPI's change.
 */
const generateSimpleDrillDown = (
    kpiId: KpiKey,
    changeType: 'increase' | 'decrease', // 'increase' means higher is worse, 'decrease' means lower is worse
    currentByBusiness: ProcessedBusinessData[],
    previousByBusiness: ProcessedBusinessData[]
): { text: string, kpiIds: KpiKey[] } => {
    const kpi = KPIS[kpiId];
    if (!kpi) return { text: "", kpiIds: [] };
    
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
        diffs.sort((a, b) => b.diff - a.diff); // Higher diff is worse
    } else {
        diffs.sort((a, b) => a.diff - b.diff); // Lower diff (more negative) is worse
    }

    const top3 = diffs.slice(0, 3);

    if (top3.length === 0) {
        return { text: `未发现导致 **${kpi.name}** 变化的显著业务。\n`, kpiIds: [kpiId] };
    }
    
    let subHeader = `### ${kpi.name} ${changeType === 'increase' ? '上涨' : '下降'} Top 3 业务归因\n\n`;
    let markdown = subHeader;
    markdown += `| 业务类型 | 本周${kpi.shortName || kpi.name} | 上周${kpi.shortName || kpi.name} | 变化 |\n`;
    markdown += `|:---|---:|---:|---:|\n`;
    top3.forEach(item => {
        const comparison = getComparisonMetrics(item.currentValue, item.previousValue, kpiId);
        markdown += `| ${item.businessType} | ${formatKpiValue(item.currentValue, kpiId)} | ${formatKpiValue(item.previousValue, kpiId)} | **${comparison.change} ${comparison.changePerc}** |\n`;
    });

    return { text: markdown + '\n', kpiIds: [kpiId] };
};

const generateDrillDownAnalysis = (
    kpiId: KpiKey,
    current: PeriodSummary,
    previous: PeriodSummary
): { text: string, kpiIds: KpiKey[] } => {
    const allKpiIds = new Set<KpiKey>([kpiId]);
    let report = "";

    switch (kpiId) {
        case 'loss_ratio': {
            report += "### 满期赔付率恶化深度诊断\n";
            allKpiIds.add('total_loss_amount').add('premium_earned');

            const lossAmountChange = current.kpis.total_loss_amount - previous.kpis.total_loss_amount;
            const earnedPremiumChange = current.kpis.premium_earned - previous.kpis.premium_earned;
            
            const lossAmountRelativeChange = Math.abs(safeDivide(lossAmountChange, previous.kpis.total_loss_amount));
            const earnedPremiumRelativeChange = Math.abs(safeDivide(earnedPremiumChange, previous.kpis.premium_earned));

            if (lossAmountChange > 0 && (earnedPremiumChange <= 0 || lossAmountRelativeChange > earnedPremiumRelativeChange)) {
                report += "经诊断，赔付率恶化的主因在于**总赔款（分子）增长过快**。\n";
                
                const claimCountChange = current.kpis.claim_count - previous.kpis.claim_count;
                const avgLossChange = current.kpis.avg_loss_per_case - previous.kpis.avg_loss_per_case;
                
                const claimCountRelativeChange = Math.abs(safeDivide(claimCountChange, previous.kpis.claim_count));
                const avgLossRelativeChange = Math.abs(safeDivide(avgLossChange, previous.kpis.avg_loss_per_case));

                if (claimCountChange > 0 && (avgLossChange <= 0 || claimCountRelativeChange >= avgLossRelativeChange)) {
                    report += "进一步分析发现，总赔款增长的核心驱动力为**已报件数（出险频率）的增加**。\n\n";
                    allKpiIds.add('claim_count');
                    const result = generateSimpleDrillDown('claim_count', 'increase', current.byBusinessType, previous.byBusinessType);
                    report += result.text;
                } else {
                    report += "进一步分析发现，总赔款增长的核心驱动力为**案均赔款（赔案严重程度）的增加**。\n\n";
                    allKpiIds.add('avg_loss_per_case');
                    const result = generateSimpleDrillDown('avg_loss_per_case', 'increase', current.byBusinessType, previous.byBusinessType);
                    report += result.text;
                }
            } else {
                report += "经诊断，赔付率恶化的主因在于**满期保费（分母）增长乏力或下降**。\n\n";
                allKpiIds.add('premium_earned');
                const result = generateSimpleDrillDown('premium_earned', 'decrease', current.byBusinessType, previous.byBusinessType);
                report += result.text;
            }
            break;
        }
        case 'premium_time_progress_achievement_rate': {
            allKpiIds.add('premium_written');
            report += `保费时间进度达成率下降，根源在于 **${KPIS.premium_written.name}** 增长未达预期。\n\n`;
            const result = generateSimpleDrillDown('premium_written', 'decrease', current.byBusinessType, previous.byBusinessType);
            report += result.text;
            break;
        }
        case 'variable_cost_ratio': {
             allKpiIds.add('loss_ratio').add('expense_ratio');
             const lossRatioComparison = getComparisonMetrics(current.kpis.loss_ratio, previous.kpis.loss_ratio, 'loss_ratio');
             const expenseRatioComparison = getComparisonMetrics(current.kpis.expense_ratio, previous.kpis.expense_ratio, 'expense_ratio');

             if (lossRatioComparison.diff > expenseRatioComparison.diff) {
                 report += `变动成本率的上升主要由 **${KPIS.loss_ratio.name}** 的恶化驱动。\n\n`;
                 const result = generateDrillDownAnalysis('loss_ratio', current, previous);
                 report += result.text;
                 result.kpiIds.forEach(id => allKpiIds.add(id));
             } else {
                 report += `变动成本率的上升主要由 **${KPIS.expense_ratio.name}** 的恶化驱动。\n\n`;
                 const result = generateDrillDownAnalysis('expense_ratio', current, previous);
                 report += result.text;
                 result.kpiIds.forEach(id => allKpiIds.add(id));
             }
             break;
        }
         case 'marginal_contribution_ratio': {
            allKpiIds.add('variable_cost_ratio');
            report += `边际贡献率的下降，根源在于 **${KPIS.variable_cost_ratio.name}** 的上升。\n\n`;
            const result = generateDrillDownAnalysis('variable_cost_ratio', current, previous);
            report += result.text;
            result.kpiIds.forEach(id => allKpiIds.add(id));
            break;
        }
        case 'expense_ratio': {
            allKpiIds.add('expense_amount').add('premium_written');
            const expenseAmountChange = current.kpis.expense_amount - previous.kpis.expense_amount;
            const premiumWrittenChange = current.kpis.premium_written - previous.kpis.premium_written;
            const expenseAmountRelativeChange = Math.abs(safeDivide(expenseAmountChange, previous.kpis.expense_amount));
            const premiumWrittenRelativeChange = Math.abs(safeDivide(premiumWrittenChange, previous.kpis.premium_written));
            if (expenseAmountChange > 0 && (premiumWrittenChange <= 0 || expenseAmountRelativeChange > premiumWrittenRelativeChange)) {
                report += "经诊断，费用率恶化的主因在于**费用额（分子）增长过快**。\n\n";
                const result = generateSimpleDrillDown('expense_amount', 'increase', current.byBusinessType, previous.byBusinessType);
                report += result.text;
            } else {
                 report += "经诊断，费用率恶化的主因在于**跟单保费（分母）增长乏力或下降**。\n\n";
                 const result = generateSimpleDrillDown('premium_written', 'decrease', current.byBusinessType, previous.byBusinessType);
                 report += result.text;
            }
            break;
        }
        default: {
            const kpi = KPIS[kpiId];
            if (kpi) {
                const changeType = kpi.positiveChangeIs === 'increase' ? 'decrease' : 'increase';
                const result = generateSimpleDrillDown(kpiId, changeType, current.byBusinessType, previous.byBusinessType);
                report += result.text;
            } else {
                report += `无法为指标 ${kpiId} 生成分析报告。\n`;
            }
            break;
        }
    }
    return { text: report, kpiIds: Array.from(allKpiIds) };
};

const generateComprehensiveReport = (params: AiTextGeneratorParams): { text: string, kpiIds: KpiKey[] } => {
    const { current, previous } = getPeriodOverPeriodData(params);
    if (!current || !previous) {
        return { text: "AI辅助分析当前仅支持“当周”模式，且需要至少连续两周的数据。", kpiIds: [] };
    }

    let report = "## 2. 智能诊断与分析建议\n\n";
    const allKpiIds = new Set<KpiKey>();

    // 1. Macro Scan
    const trends = findWorseningTrends(current, previous);
    report += "### 宏观恶化趋势扫描\n";
    report += trends.text;
    trends.kpiIds.forEach(id => allKpiIds.add(id));
    if (trends.kpiIds.length === 0) {
        return { text: report, kpiIds: [] };
    }


    // 2. Micro Attribution
    report += '### 核心问题归因分析\n\n';
    
    // Iterate through the identified worsening KPIs and apply specific drill-down logic
    trends.kpiIds.forEach(kpiId => {
        const result = generateDrillDownAnalysis(kpiId, current, previous);
        if (result) {
            report += result.text;
            result.kpiIds.forEach(id => allKpiIds.add(id));
        }
    });

    return { text: report, kpiIds: Array.from(allKpiIds) };
}


const generatePrompt = (kpiIds: KpiKey[]) => {
    let kpiDefinitions = "### 核心指标字典\n\n为了确保分析的准确性，请参考以下核心指标的定义：\n";
    const uniqueKpiIds = Array.from(new Set(kpiIds));
    
    if (uniqueKpiIds.length > 0) {
        uniqueKpiIds.forEach(id => {
            const kpi = KPIS[id];
            if (kpi) {
                kpiDefinitions += `- **${kpi.name}**: ${kpi.description}\n`;
            }
        });
    } else {
        kpiDefinitions = ""; // Don't show the section if no KPIs were analyzed
    }


    return `
## 3. AI 分析指令
${kpiDefinitions}
### 你的任务
你是一名顶级的车险行业数据分析师和战略顾问。请基于以上提供的"分析背景"和全新的"智能诊断与分析建议"，产出一份专业、深入、结构化的经营分析报告。

**你的核心任务是：**

1.  **解读宏观趋势**: 首先，对“宏观恶化趋势扫描”中列出的每一个指标，结合指标字典中的定义，简要说明其恶化可能代表的业务问题。
2.  **深度归因分析**: 其次，针对“核心问题归因分析”中的每一个表格，进行深度解读。
    -   明确指出是哪些具体业务导致了整体指标的恶化。
    -   尝试将不同表格中的发现联系起来，进行交叉分析。例如，“A业务的当周跟单保费下降，是否与其单均保费的下降有关？”或者“B业务的已报件数激增，是否是导致其成本指标恶化的主因？”
3.  **提出综合性策略建议**:
    -   基于你的交叉分析，为**整体业务**提出1-2条最高优先级的策略建议。
    -   为归因分析中反复出现的**关键问题业务**（例如，某个业务同时出现在多个“Top 3”列表中），提出针对性的、可落地的改善措施。

请确保你的分析语言专业、数据驱动、逻辑严谨，并以易于阅读的Markdown格式呈现。
`;
};


export const generateAiAnalysisText = (params: AiTextGeneratorParams): string => {
    if (params.status !== 'ready') {
        return "数据尚未准备好，无法生成分析报告。";
    }
    const header = generateHeader(params, null);
    const { text: diagnosticReport, kpiIds } = generateComprehensiveReport(params);
    const prompt = generatePrompt(kpiIds);
    return `${header}\n${diagnosticReport}\n${prompt}`;
};

export const generateSingleKpiAnalysisText = (params: AiTextGeneratorParams, kpiId: KpiKey): string => {
    if (params.status !== 'ready') {
        return "数据尚未准备好，无法生成分析报告。";
    }

    const { current, previous } = getPeriodOverPeriodData(params);
    if (!current || !previous) {
        return `无法为 ${KPIS[kpiId].name} 生成分析报告，需要至少连续两周的数据。`;
    }

    const header = generateHeader(params, kpiId);
    let report = "## 2. 智能诊断与分析建议\n\n";

    const { text: diagnosticReport, kpiIds } = generateDrillDownAnalysis(kpiId, current, previous);
    report += diagnosticReport;

    const prompt = generatePrompt(kpiIds);

    return `${header}\n${report}\n${prompt}`;
};
