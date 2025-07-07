模块文档：图表 - 贡献度分析
组件路径(s): src/components/dashboard/charts/contribution-chart.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.3.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构
- v1.3.0 - 更新UI术语，确认Tooltip显示逻辑正确性

## 1. 核心目标 (Core Objective)
对比两个核心指标的**“当周贡献度”**（即 当周发生值 / 当期累计值）的变化趋势，以评估业务增长的质量与结构。例如，可以对比“跟单保费贡献度”和“总赔款贡献度”，看保费增长是否带来了不成比例的赔款增长。

## 2. 数据源与模型
- **输入**:
  - `trendData`: 类型为 `TrendData[]` 的历史数据数组，通过 `useDashboard` hook 从全局状态获取。
- **内部状态**: `kpi1`, `kpi2`，用户选择的两个 `KpiKey`。
- **核心计算**: 当周贡献度 = (`当周发生值` / `当期累计值`) * 100
  - `当周发生值` 来自 `TrendData` 中的 `pop_kpis`。
  - `当期累计值` 来自 `TrendData` 中的 `ytd_kpis`。
- **派生数据**: `chartData`，通过 `useMemo` hook 对输入的 `trendData` 进行二次计算，为每个周期生成 `kpi1Share` 和 `kpi2Share` 两个百分比值。

## 3. 核心功能与交互逻辑
### 3.1. 指标选择
- **交互**: 图表顶部提供两个独立的下拉选择器，允许用户选择任意两个数值型的核心KPI进行对比分析。
- **逻辑**: 组件内部状态 `kpi1`, `kpi2` 更新后，触发图表重渲染。

### 3.2. 图表渲染
- **组件**: 使用 Recharts 的 `LineChart` 组件，渲染两条独立的折线。
- **折线**: 分别代表两个所选指标的贡献度趋势。
- **Y轴**: 刻度单位固定为百分比 (%)。

### 3.3. 数据洞察 (Tooltip)
- **交互**: 鼠标悬浮在图表上时，会显示一个自定义的工具提示框 (`CustomTooltip`)。
- **内容**: 提示框会显示周期名称，以及用户选择的两个KPI各自在该周期的“当周贡献度”百分比，方便用户进行精准比较。工具提示框经过优化，能够为不同类型的指标（如金额、百分比）展示正确的单位和格式。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 本模块是 `PRD.md §7.4` 中功能 `F-REQ-09` 的具体实现。
- **与其他模块的交互**:
  - **依赖**:
    - `data-pipeline.md`: 依赖其提供的 `formatKpiValue` 函数和 `KPIS` 配置。
    - `dashboard-context.md`: 强依赖，通过 `useDashboard` hook 获取 `trendData`。

## 5. 修改与维护指南
- **修改可选指标**: 可选的KPI列表由 `src/lib/kpi-config.ts` 中的 `DONUT_PARETO_KPI_IDS` 定义。
- **计算逻辑**: 核心的“贡献度”计算逻辑在组件内的 `useMemo` 和 `safeDivide` 函数中。
- **风险点**: 如果分母（当期累计值）为0或负数，可能导致计算结果无意义。`safeDivide` 函数已处理了分母为0的情况。
