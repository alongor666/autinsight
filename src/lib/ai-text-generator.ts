// src/lib/ai-text-generator.ts

import { formatKpiValue, getComparisonMetrics, safeDivide } from "./data";
import { KPIS, KPI_GRID_LAYOUT } from "./kpi-config";
import type { DashboardState, ProcessedBusinessData, KpiKey, PeriodSummary, DashboardData } from "./types";

interface AiTextGeneratorParams extends DashboardState {
  activeChart: string;
  chartSpecificState: any;
}

const generateHeader = (params: AiTextGeneratorParams) => {
  const { currentPeriodId, comparePeriodId, analysisMode, periods, selectedBusinessTypes } = params;
  const currentPeriodLabel = periods.find(p => p.id === currentPeriodId)?.label || 'N/A';
  const comparePeriodLabel = periods.find(p => p.id === comparePeriodId)?.label || 'N/A';
  
  let analysisTitle = '';
  switch (analysisMode) {
    case 'ytd':
      analysisTitle = `YTD分析: ${currentPeriodLabel} vs ${comparePeriodId}`;
      break;
    case 'pop':
      analysisTitle = `当周分析: ${currentPeriodLabel} vs 上一期`;
      break;
    case 'comparison':
      analysisTitle = `自定义对比: ${currentPeriodLabel} vs ${comparePeriodLabel}`;
      break;
  }

  const businessScope = selectedBusinessTypes.length === 0 || selectedBusinessTypes.length === params.businessTypes.length 
    ? '所有业务 (车险整体)' 
    : selectedBusinessTypes.join(', ');

  return `
# 车险经营分析报告

## 1. 分析背景
- **分析维度**: ${analysisTitle}
- **业务范围**: ${businessScope}
`;
};

const generateKpiTable = (params: AiTextGeneratorParams) => {
    const { processedData } = params;
    if (!processedData) return 'KPI数据加载失败...';

    let table = `## 2. 核心指标看板 (KPIs)\n\n`;
    table += `| 指标名称 | 当前值 | 对比值 | 绝对值变化 | 百分比变化 |\n`;
    table += `|:---|---:|---:|---:|---:|\n`;
    
    const layout = [...KPI_GRID_LAYOUT];
    const dynamicKpiId = processedData.summary.dynamicKpiId;
    const placeholderIndex = layout.findIndex(id => id === 'premium_achievement_rate' || id === 'premium_share');
    if (placeholderIndex !== -1 && dynamicKpiId) {
      layout[placeholderIndex] = dynamicKpiId;
    }

    layout.forEach(kpiId => {
        const kpi = KPIS[kpiId];
        if (!kpi) return;
        const current = processedData.summary.kpis[kpiId];
        const compare = processedData.compareSummary.kpis[kpiId];
        const comparison = getComparisonMetrics(current, compare, kpiId);

        table += `| ${kpi.name} | ${formatKpiValue(current, kpiId)} | ${formatKpiValue(compare, kpiId)} | ${comparison.change} | ${comparison.changePerc} |\n`;
    });

    return table;
};

const findNegativeTrends = (params: AiTextGeneratorParams): { kpiId: KpiKey; impact: number; change: string; isWorse: boolean }[] => {
    const { processedData } = params;
    if (!processedData) return [];

    const kpisToEvaluate: KpiKey[] = ['variable_cost_ratio', 'loss_ratio', 'marginal_contribution_amount', 'total_loss_amount', 'claim_count', 'premium_achievement_rate'];
    
    return kpisToEvaluate.map(kpiId => {
        const kpi = KPIS[kpiId];
        const current = processedData.summary.kpis[kpiId];
        const compare = processedData.compareSummary.kpis[kpiId];
        const comparison = getComparisonMetrics(current, compare, kpiId);

        let impact = 0;
        if (kpi.type === 'ratio') {
            impact = comparison.diff; // For ratios, absolute change is a good measure of impact
        } else if (compare !== 0) {
            impact = safeDivide(comparison.diff, Math.abs(compare)); // For amounts, relative change
        } else {
            impact = comparison.diff > 0 ? Infinity : 0; // New costs/claims are high impact
        }

        return {
            kpiId,
            impact: Math.abs(impact),
            change: comparison.change,
            isWorse: comparison.isBetter === false
        };
    }).filter(trend => trend.isWorse && trend.impact > 0);
};

const findTopContributors = (
    processedData: DashboardData, 
    targetKpi: KpiKey
): ProcessedBusinessData[] => {
    if (!processedData?.byBusinessType) return [];

    const { byBusinessType, summary, compareSummary } = processedData;
    const compareBusinessMap = new Map(compareSummary.byBusinessType.map(d => [d.businessType, d]));

    const calculateDiffs = (kpi: KpiKey) => 
        byBusinessType.map(currentData => {
            const compareData = compareBusinessMap.get(currentData.businessType);
            const currentValue = currentData.kpis[kpi];
            const compareValue = compareData ? compareData.kpis[kpi] : 0;
            return { ...currentData, diff: currentValue - compareValue };
        });

    switch (targetKpi) {
        case 'premium_achievement_rate': {
            if (summary.dynamicKpiId !== 'premium_achievement_rate') {
                // Fallback to default if not in "overall" view
                break;
            }
            const premiumDiffs = calculateDiffs('premium_written');
            // Find businesses with the largest drop in premium
            premiumDiffs.sort((a, b) => a.diff - b.diff);
            return premiumDiffs.slice(0, 3);
        }

        case 'marginal_contribution_ratio':
        case 'variable_cost_ratio': {
            const lossRatioChange = summary.kpis.loss_ratio - compareSummary.kpis.loss_ratio;
            const expenseRatioChange = summary.kpis.expense_ratio - compareSummary.kpis.expense_ratio;

            let diffs;
            // If loss ratio increased more, it's the primary driver. Find contributors to loss amount increase.
            if (lossRatioChange > expenseRatioChange) {
                diffs = calculateDiffs('total_loss_amount');
                 // Higher loss amount diff is worse
                diffs.sort((a, b) => b.diff - a.diff);
            } else {
            // Otherwise, expense ratio is the driver. Find contributors to expense amount increase.
                diffs = calculateDiffs('expense_amount');
                // Higher expense amount diff is worse
                diffs.sort((a, b) => b.diff - a.diff);
            }
            return diffs.slice(0, 3);
        }
    }
    
    // Default logic for other KPIs (like total_loss_amount, claim_count, etc.)
    const diffs = calculateDiffs(targetKpi);
    const kpi = KPIS[targetKpi];
    if (kpi.positiveChangeIs === 'decrease') {
        // "越低越好"的指标，diff越大越差
        diffs.sort((a, b) => b.diff - a.diff);
    } else {
        // "越高越好"的指标，diff越小越差
        diffs.sort((a, b) => a.diff - b.diff);
    }
    return diffs.slice(0, 3);
}

const generateDiagnosticReport = (params: AiTextGeneratorParams) => {
    if (!params.processedData) return "";
    
    const negativeTrends = findNegativeTrends(params);
    
    if (params.analysisMode === 'pop') {
        const claimCountTrend = negativeTrends.find(t => t.kpiId === 'claim_count');
        if (claimCountTrend) {
            negativeTrends.sort((a, b) => a.kpiId === 'claim_count' ? -1 : b.kpiId === 'claim_count' ? 1 : 0);
        }
    }

    if (negativeTrends.length === 0) {
        return `## 3. 智能诊断与分析建议
未发现明显恶化的核心指标，整体运营状况平稳。
`;
    }

    negativeTrends.sort((a,b) => b.impact - a.impact);
    const primaryTrend = negativeTrends[0];
    const { kpiId, change } = primaryTrend;
    const kpiDef = KPIS[kpiId];

    const topContributors = findTopContributors(params.processedData, kpiId);

    let report = `
## 3. 智能诊断与分析建议

### 诊断摘要
本次分析发现，当前最值得关注的核心问题是 **“${kpiDef.name}”** 的恶化，${kpiDef.positiveChangeIs === 'decrease' ? '上升' : '下降'}了 **${change.replace('+', '')}**。

经下钻分析，导致此问题的**前三大影响业务**为：
1.  **${topContributors[0]?.businessType || 'N/A'}**
2.  **${topContributors[1]?.businessType || 'N/A'}**
3.  **${topContributors[2]?.businessType || 'N/A'}**

### 聚焦数据：核心影响业务详情

下表为这三个业务在当前周期和对比周期的详细数据，以便进行深度分析。

| 业务类型 | 指标 | 当前值 | 对比值 | 变化 |
|:---|:---|---:|---:|---:|
`;

    topContributors.forEach(business => {
        const compareData = params.processedData?.compareSummary.byBusinessType.find(d => d.businessType === business.businessType);
        
        report += `| **${business.businessType}** | | | | |\n`;
        
        const kpisForDrillDown: KpiKey[] = [
            kpiId === 'premium_achievement_rate' ? 'premium_written' : kpiId, 
            'premium_written', 
            'total_loss_amount', 
            'variable_cost_ratio', 
            'marginal_contribution_amount'
        ];
        // Ensure unique kpis
        const uniqueKpis = [...new Set(kpisForDrillDown)];


        uniqueKpis.forEach(drillDownKpiId => {
            if (!KPIS[drillDownKpiId]) return;
            const currentValue = business.kpis[drillDownKpiId];
            const compareValue = compareData ? compareData.kpis[drillDownKpiId] : 0;
            const metricChange = getComparisonMetrics(currentValue, compareValue, drillDownKpiId);
            report += `| | ${KPIS[drillDownKpiId].name} | ${formatKpiValue(currentValue, drillDownKpiId)} | ${formatKpiValue(compareValue, drillDownKpiId)} | ${metricChange.change} |\n`;
        });
    });

    report += '\n';
    return report;
}

const generatePrompt = () => {
    return `
## 4. AI 分析指令

你是一名资深的车险行业数据分析师和战略顾问。请基于以上提供的"分析背景"、"核心指标看板"和全新的"智能诊断"部分，产出一份专业、深入、结构化的经营分析报告。

**你的核心任务是：** 针对“智能诊断”中识别出的**核心问题**和**前三大影响业务**，进行深度剖析。

报告应包含以下部分：

1.  **问题确认与量化分析**:
    -   首先，复述并确认本次分析的核心问题（即哪个全局指标恶化了）。
    -   然后，结合“聚焦数据”表格，**量化分析**排名前三的业务是如何具体导致这个全局问题的。例如：“A业务的赔款增加了XX万，直接贡献了整体赔款增量的YY%”。

2.  **根因下钻 (Root Cause Analysis)**:
    -   对**每一个**核心影响业务，进行独立的根因分析。
    -   回答关键问题：这个业务自身发生了什么？是保费规模变化、还是赔付成本失控、或是费用投入产出比降低？利用表格中的其他指标进行交叉验证。

3.  **提出针对性策略建议**:
    -   为**每一个**核心影响业务，提出1-2条具体的、可落地的策略建议。
    -   建议必须与你的根因分析直接挂钩。例如，如果发现是案均赔款升高导致，建议应聚焦在理赔环节的风险控制或反欺诈；如果发现是费用率过高，建议则应聚焦在渠道成本优化。

4.  **总结与展望**:
    -   简要总结你的核心发现和最重要的建议。
    -   如果可能，提出还需要关注哪些“信号”或“次要问题”，作为后续的观察点。

请确保你的分析语言专业、数据驱动、逻辑严谨，并以易于阅读的Markdown格式呈现。
`;
};


export const generateAiAnalysisText = (params: AiTextGeneratorParams): string => {
    if (params.status !== 'ready' || !params.processedData) {
        return "数据尚未准备好，无法生成分析报告。";
    }
    const header = generateHeader(params);
    const kpiTable = generateKpiTable(params);
    const diagnosticReport = generateDiagnosticReport(params);
    const prompt = generatePrompt();
    return `${header}\n${kpiTable}\n${diagnosticReport}\n${prompt}`;
};
