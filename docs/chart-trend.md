模块文档：图表 - 趋势分析
组件路径(s): src/components/dashboard/charts/trend-chart.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.3.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构
- v1.3.0 - 更新UI术语；优化图表，增加数据标签并简化Tooltip

## 1. 核心目标 (Core Objective)
追踪单个核心指标在连续时间周期内的表现，并支持在“绝对值”和“周增长率”两种维度间切换，以进行全面的趋势分析。

## 2. 数据源与模型
- **输入**: `trendData` (类型为 `TrendData[]`)，通过 `useDashboard` hook 从全局状态获取，包含从当前周期往前多个周期的历史数据点。
- **内部状态**: `selectedKpi`，存储用户选择的 `KpiKey`。
- **全局状态依赖**: 从 `useDashboard` hook 中读取 `analysisMode` (年累计 或 当周) 来决定是显示累计值还是当周发生值。

## 3. 核心功能与交互逻辑
### 3.1. 指标选择
- **交互**: 图表顶部提供一个下拉选择器 (`Select`)，允许用户选择任意一个核心KPI进行分析。
- **逻辑**: 选择新KPI会更新 `selectedKpi` 状态，触发图表重渲染。

### 3.2. 智能图表切换与数据标签
- **逻辑**: 图表会根据所选指标的类型自动切换渲染方式。
  - 若选择的指标类型为 `ratio` 或 `average`，则渲染为折线图 (`LineChart`)。
  - 若选择的指标类型为 `amount` 或 `count`，则渲染为条形图 (`BarChart`)。
- **数据标签**: 条形图的顶部会直接显示其精确的数值标签，方便快速读取。
- **条形图颜色**: 条形图的颜色根据当周的`variable_cost_ratio`动态变化，遵循全局风险色系统。

### 3.3. 数据洞察 (Tooltip)
- **交互**: 鼠标悬浮在图表上时，会显示一个信息丰富的自定义工具提示框 (`CustomTooltip`)。
- **内容**: **为保持图表聚焦**，提示框内容已简化，仅包含周期名称和用户当前选择的KPI的精确值。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 条形图颜色逻辑严格遵循 `PRD.md §6` 中定义的“动态风险色”系统。
  - 对应 `PRD.md §7.4` 中功能 `F-REQ-08`。
- **与其他模块的交互**:
  - **依赖**:
    - `data-pipeline.md`: 依赖其 `formatKpiValue` 函数和 `KPIS` 配置。
    - `dashboard-context.md`: 强依赖，通过 `useDashboard` hook 获取 `trendData` 和 `analysisMode`。

## 5. 修改与维护指南
- **修改趋势周期长度**: 获取历史数据的周期数在 `src/app/page.tsx` 调用 `processTrendData` 函数时确定。
- **修改智能切换逻辑**: 图表类型切换的判断逻辑在 `TrendChart.tsx` 的JSX渲染部分。
