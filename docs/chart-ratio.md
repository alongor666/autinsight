模块文档：图表 - 占比分析
组件路径(s): src/components/dashboard/charts/ratio-chart.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.2.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构

## 1. 核心目标 (Core Objective)
采用创新的内外双环饼图结构，允许用户选择两个不同的指标分别作为内外环，直观地对比各项业务在两个指标构成上的差异和联系。例如，可以对比“跟单保费”和“总赔款”的占比，快速发现“赔付贡献”远大于“保费贡献”的高风险业务。

## 2. 数据源与模型
- **输入**:
  - `processedData.byBusinessType` (类型为 `ProcessedBusinessData[]`)，通过 `useDashboard` hook 从全局状态获取。
- **内部状态**: `outerMetric`, `innerMetric`，用户为内外环选择的 `KpiKey`。
- **派生数据**: `chartData`，根据 `outerMetric` 或 `innerMetric` 对数据进行排序。

## 3. 核心功能与交互逻辑
### 3.1. 指标选择
- **交互**: 图表顶部提供两个独立的下拉选择器，分别用于选择外环和内环的KPI。
- **逻辑**: 选择指标后，会触发图表重渲染。

### 3.2. 图表渲染
- **组件**: 使用 Recharts 的 `PieChart` 组件，通过渲染两个 `Pie` 元素实现双环效果。
- **排序与颜色**: 图表数据和图例默认按照外环指标的值从高到低排序。每个扇区的颜色由其自身的 `variable_cost_ratio` 决定。

### 3.3. 动态图例 (LegendTable)
- **布局**: 图表区与图例区左右分栏布局。
- **智能着色**: 图例不仅显示各业务线在内外环指标上的贡献百分比，还会通过 `getDynamicColorForDonutLegend` 函数进行智能着色，高亮风险。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 扇区颜色逻辑遵循 `PRD.md §6` 中定义的“动态风险色”系统。
  - 对应 `PRD.md §7.4` 中功能 `F-REQ-10`。
- **与其他模块的交互**:
  - **依赖**:
    - `data-pipeline.md`: 依赖其 `formatKpiValue` 函数和 `KPIS` 配置。
    - `dashboard-context.md`: 强依赖，通过 `useDashboard` hook 获取数据。

## 5. 修改与维护指南
- **修改可选指标**: 可选的KPI列表由 `src/lib/kpi-config.ts` 中的 `DONUT_PARETO_KPI_IDS` 定义。
- **调整图例着色逻辑**: 智能着色的规则定义在 `src/lib/colors.ts` 的 `getDynamicColorForDonutLegend` 函数中。
- **调整环图半径**: 内外环的半径在 `Pie` 组件的 `innerRadius` 和 `outerRadius` props 中定义。
