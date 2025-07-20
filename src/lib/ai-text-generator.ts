// src/lib/ai-text-generator.ts

import { formatKpiValue, getComparisonMetrics } from "./data";
import { KPIS } from "./kpi-config";
import type { DashboardState, ProcessedBusinessData, KpiKey, TrendData, KpiValues, PeriodSummary } from "./types";

interface AiTextGeneratorParams extends DashboardState {
  activeChart: string;
  chartSpecificState: any;
}

const generateHeader = (params: AiTextGeneratorParams) => {
  const { currentPeriodId, periods } = params;
  const currentPeriodLabel = periods.find(p => p.id === currentPeriodId)?.label || 'N/A';
  
  const businessScope = params.selectedBusinessTypes.length === 0 || params.selectedBusinessTypes.length === params.businessTypes.length 
    ? '所有业务 (车险整体)' 
    : params.selectedBusinessTypes.join(', ');

  return `
# 车险经营分析报告 (当周分析)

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
    if (params.analysisMode !== 'pop' || !params.processedData || !params.processedData.popSummary || !params.processedData.comparePopSummary) {
        return { current: null, previous: null };
    }
    return { 
        current: params.processedData.popSummary, 
        previous: params.processedData.comparePopSummary 
    };
};

/**
 * Finds all macro-level KPIs that are worsening.
 */
const findWorseningTrends = (currentSummary: PeriodSummary, previousSummary: PeriodSummary): { text: string, kpiIds: KpiKey[] } => {
    let worseningKpis: { name: string; change: string, id: KpiKey }[] = [];
    
    const kpisToEvaluate: KpiKey[] = [
        'premium_time_progress_achievement_rate',
        'premium_written',
        'claim_count',
        'avg_premium_per_policy',
        'variable_cost_ratio',
        'marginal_contribution_amount',
        'loss_ratio',
        'expense_ratio'
    ];

    kpisToEvaluate.forEach(kpiId => {
        const kpi = KPIS[kpiId];
        if (!kpi) return;

        const currentValue = currentSummary.kpis[kpiId];
        const previousValue = previousSummary.kpis[kpiId];
        
        // Ensure values are valid before comparing
        if (currentValue === null || previousValue === null || !isFinite(currentValue) || !isFinite(previousValue)) {
            return;
        }

        const comparison = getComparisonMetrics(currentValue, previousValue, kpiId);

        if (comparison.isBetter === false) {
            worseningKpis.push({ id: kpiId, name: kpi.name, change: `${comparison.change} ${comparison.changePerc}`.trim() });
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
 * Finds the top 3 contributors for a given KPI's worsening trend.
 */
const generateDrillDownAnalysis = (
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
    }).filter(d => Math.abs(d.diff) > 1e-6); // Filter out negligible changes

    if (changeType === 'increase') {
        diffs.sort((a, b) => b.diff - a.diff); // Higher is worse
    } else {
        diffs.sort((a, b) => a.diff - b.diff); // Lower is worse
    }

    const top3 = diffs.slice(0, 3);

    if (top3.length === 0) {
        return { text: ``, kpiIds: [] };
    }

    let markdown = `### ${kpi.name} ${changeType === 'increase' ? '上涨' : '下降'} Top 3 业务归因\n\n`;
    markdown += `| 业务类型 | 本周值 | 上周值 | 变化 |\n`;
    markdown += `|:---|---:|---:|---:|\n`;
    top3.forEach(item => {
        const comparison = getComparisonMetrics(item.currentValue, item.previousValue, kpiId);
        markdown += `| ${item.businessType} | ${formatKpiValue(item.currentValue, kpiId)} | ${formatKpiValue(item.previousValue, kpiId)} | **${comparison.change} ${comparison.changePerc}** |\n`;
    });

    return { text: markdown + '\n', kpiIds: [kpiId] };
};

const generateComprehensiveReport = (params: AiTextGeneratorParams): { text: string, kpiIds: KpiKey[] } => {
    const { current, previous } = getPeriodOverPeriodData(params);
    if (!current || !previous) {
        return { text: "AI辅助分析当前仅支持“当周”模式，且需要至少连续两周的数据。", kpiIds: [] };
    }

    let report = "## 2. 智能诊断与分析建议\n\n";
    const allKpiIds = new Set<KpiKey>();

    // 1. Macro Scan
    report += "### 宏观恶化趋势扫描\n";
    const trends = findWorseningTrends(current, previous);
    report += trends.text;
    trends.kpiIds.forEach(id => allKpiIds.add(id));

    // 2. Micro Attribution
    report += '### 核心问题归因分析\n\n';
    
    // Define analyses to run
    const analyses: {kpi: KpiKey, changeType: 'increase' | 'decrease'}[] = [
        { kpi: 'premium_written', changeType: 'decrease' },
        { kpi: 'claim_count', changeType: 'increase' },
        { kpi: 'avg_premium_per_policy', changeType: 'decrease' },
        { kpi: 'loss_ratio', changeType: 'increase' },
        { kpi: 'expense_ratio', changeType: 'increase' },
        { kpi: 'variable_cost_ratio', changeType: 'increase' },
    ];

    analyses.forEach(analysis => {
        const result = generateDrillDownAnalysis(analysis.kpi, analysis.changeType, current.byBusinessType, previous.byBusinessType);
        if (result.text) {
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
    const header = generateHeader(params);
    const { text: diagnosticReport, kpiIds } = generateComprehensiveReport(params);
    const prompt = generatePrompt(kpiIds);
    return `${header}\n${diagnosticReport}\n${prompt}`;
};
