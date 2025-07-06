// src/lib/ai-text-generator.ts

import { formatKpiValue, safeDivide } from "./data";
import { KPIS, KPI_GRID_LAYOUT } from "./kpi-config";
import type { DashboardState, TrendData, ProcessedBusinessData, KpiKey } from "./types";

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
      analysisTitle = `年累计(YTD)分析: ${currentPeriodLabel} vs ${comparePeriodLabel}`;
      break;
    case 'pop':
      analysisTitle = `当期(PoP)分析: ${currentPeriodLabel} vs 上一期`;
      break;
    case 'comparison':
      analysisTitle = `自定义对比: ${currentPeriodLabel} vs ${comparePeriodLabel}`;
      break;
  }

  const businessScope = selectedBusinessTypes.length === 0 ? '所有业务' : selectedBusinessTypes.join(', ');

  return `
# 车险经营分析报告

## 1. 分析背景
- **分析维度**: ${analysisTitle}
- **业务范围**: ${businessScope}
- **核心目的**: 基于以下提供的核心指标和图表数据，洞察业务表现，识别关键趋势、风险与机会。
`;
};

const generateKpiTable = (params: AiTextGeneratorParams) => {
    const { processedData } = params;
    if (!processedData) return 'KPI数据加载失败...';

    let table = `## 2. 核心指标看板 (KPIs)\n\n`;
    table += `| 指标名称 | 当前值 | 对比值 | 绝对值变化 | 百分比变化 |\n`;
    table += `|:---|---:|---:|---:|---:|\n`;

    KPI_GRID_LAYOUT.forEach(kpiId => {
        const kpi = KPIS[kpiId];
        const current = processedData.summary.kpis[kpiId];
        const compare = processedData.compareSummary.kpis[kpiId];
        const diff = current - compare;
        const diffPerc = safeDivide(diff, Math.abs(compare)) * 100;

        table += `| ${kpi.name} | ${formatKpiValue(current, kpiId)} | ${formatKpiValue(compare, kpiId)} | ${formatKpiValue(diff, kpiId)} | ${diff > 0 ? '+' : ''}${diffPerc.toFixed(1)}% |\n`;
    });

    return table;
};

const generateChartDataTable = (params: AiTextGeneratorParams) => {
    const { activeChart, trendData, processedData, analysisMode, chartSpecificState } = params;
    if (!processedData) return '';

    let table = `## 3. 图表详细数据: ${activeChart}\n\n`;

    switch (activeChart) {
        case 'trend':
            table += `| 周期 | ${analysisMode === 'pop' ? '当期值' : '累计值'} |\n|:---|---:|\n`;
            trendData?.forEach(d => {
                const kpiKey = chartSpecificState.selectedKpi || 'premium_written';
                table += `| ${d.periodLabel} | ${formatKpiValue(d[`${analysisMode}_kpis`][kpiKey], kpiKey)} |\n`;
            });
            break;
        case 'ranking':
        case 'pareto':
        case 'bubble':
        case 'ratio':
            table += `| 业务类型 | ${KPIS.premium_written.name} | ${KPIS.total_loss_amount.name} | ${KPIS.variable_cost_ratio.name} | ${KPIS.marginal_contribution_amount.name} |\n`;
            table += `|:---|---:|---:|---:|---:|\n`;
            processedData.byBusinessType.forEach(d => {
                table += `| ${d.businessType} | ${formatKpiValue(d.kpis.premium_written, 'premium_written')} | ${formatKpiValue(d.kpis.total_loss_amount, 'total_loss_amount')} | ${formatKpiValue(d.kpis.variable_cost_ratio, 'variable_cost_ratio')} | ${formatKpiValue(d.kpis.marginal_contribution_amount, 'marginal_contribution_amount')} |\n`;
            });
            break;
        default:
             table += '此图表暂无数据导出。';
    }

    return table;
};


const generatePrompt = () => {
    return `
## 4. AI 分析指令

你是一名资深的车险行业数据分析师和战略顾问。请基于以上提供的"分析背景"、"核心指标看板"和"图表详细数据"，产出一份专业、深入、结构化的经营分析报告。

报告应包含以下部分：

1.  **总体表现摘要 (Executive Summary)**:
    -   用2-3句话，高度概括当前周期的核心业绩亮点与主要挑战。

2.  **关键指标异动分析 (Key Indicator Analysis)**:
    -   从KPI表格中，找出3-5个变化最显著（无论是正向还是负向）的指标。
    -   对每个指标，深入分析其变化原因。例如，如果“满期赔付率”大幅上升，是由于“总赔款”增长过快，还是“满期保费”增长乏力？或是二者兼有？
    -   结合其他相关指标进行交叉验证，形成逻辑闭环。

3.  **业务结构与质量洞察 (Business Structure & Quality Insights)**:
    -   基于图表数据，分析业务结构是否存在风险。例如，是否存在“保费贡献”高但“边际贡献”低的业务？或者“赔款贡献”远大于“保费贡献”的高风险业务？
    -   识别出“明星业务”（高增长、高利润）、“金牛业务”（稳定利润）、“问题业务”（高增长、低利润/亏损）和“瘦狗业务”（低增长、低利润）。
    -   评估整体业务增长的健康度。

4.  **专题分析与深度下钻 (Deep Dive Analysis)**:
    -   结合一个具体的图表（如趋势图、帕累托图等），进行一次专题分析。例如，通过趋势图分析近期的增长势头是加速还是放缓。

5.  **结论与建议 (Conclusion & Recommendations)**:
    -   总结核心发现。
    -   提出3-5条具体的、可落地的经营建议。建议应直接关联到分析中发现的问题，例如：针对某高赔付率业务线提出“风险减量”措施，或建议资源向某高边贡额业务倾斜。

请确保你的分析语言专业、数据驱动、逻辑严谨，并以易于阅读的Markdown格式呈现。
`;
};


export const generateAiAnalysisText = (params: AiTextGeneratorParams): string => {
    const header = generateHeader(params);
    const kpiTable = generateKpiTable(params);
    const chartTable = generateChartDataTable(params);
    const prompt = generatePrompt();
    return `${header}\n${kpiTable}\n${chartTable}\n${prompt}`;
};
