模块文档：KPI核心指标看板
组件路径(s): src/components/dashboard/kpi-grid.tsx, src/components/dashboard/kpi-card.tsx

模块负责人: TBD

最后更新: 2025-07-10

文档版本: v1.4.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构
- v1.3.0 - 重大重构：引入4级布局、动态“保费达成率”指标和全新的状态颜色系统
- v1.4.0 - **战略重构**: 基于指标联动关系，全面优化KPI布局，形成引导式分析路径

## 1. 核心目标 (Core Objective)
以一个经过精心设计的、基于业务逻辑联动的4x4网格，战略性地展示核心业务指标。它不仅是一个数据看板，更是一个可视化的诊断流程图，旨在引导用户从宏观的战略结果，层层下钻至具体的业务过程动因。

## 2. 数据源与模型
### 2.1. KpiCardGrid.tsx
- **输入**: `processedData` (类型为 `DashboardData`)，通过 `useDashboard` hook 从全局Context获取。
- **核心逻辑**:
  - 严格按照 `src/lib/kpi-config.ts` 中定义的 `KPI_GRID_LAYOUT` 数组来渲染16个 `KpiCard` 组件。该布局经过精心设计，形成一套引导式的分析路径。
  - **动态指标替换**: 组件会读取 `processedData.summary.dynamicKpiId` 的值。该值由数据管道根据用户筛选范围（“车险整体”或“部分业务”）动态决定。组件会用这个动态ID替换布局中的占位符（`premium_time_progress_achievement_rate`），从而实现“保费时间进度达成率”和“保费占比”的智能切换。

### 2.2. KpiCard.tsx
- **输入**:
  - `kpiId`: 当前卡片对应的 `KpiKey`。
  - `value`: 当前周期数值。
  - `previousValue`: 对比周期数值。
  - `allKpis`: 包含所有KPI当前值的对象，用于需要交叉计算的场景。
- **核心逻辑**:
  - 调用 `getComparisonMetrics` 函数，计算出当前值与对比值的差异（绝对值和百分比）。
  - 调用 `getKpiCardStatus` 函数，计算出卡片当前的业务健康状态（卓越、健康、警告、危险）。

## 3. 核心功能与交互逻辑
### 3.1. 引导式战略布局 (全新)
新的布局不再是简单的指标罗列，而是一张分析地图，将关联指标相邻放置，引导管理者思考：
- **第一行 (战略层)**: 聚焦最终目标与结果 (时间进度、边贡率、变动成本率、规模)。
- **第二行 (盈利诊断)**: 解释第一行的“边贡额”是如何由“满期保费”、“赔款”、“费用”构成的。
- **第三行 (成本诊断)**: 解释第一行的“变动成本率”是如何由“赔付率”和“费用率”构成的。
- **第四行 (赔付诊断)**: 进一步下钻，解释第三行的“赔付率”是由“出险数量”还是“件均成本”驱动的。

### 3.2. 双重视觉编码系统
这是 `KpiCard` 的核心，它将数据解读的认知成本降到最低。
- **状态背景色**: 卡片的**背景色**直接反映了该指标**当前的健康状态**。
- **趋势指示色**: 卡片内描述变化的**文本颜色**，严格遵循PRD规范，只反映**随时间的变化趋势**是“更好”（绿色）还是“更差”（红色）。

这种“背景看状态，文字看趋势”的设计，让用户可以一瞥之间，同时掌握一个指标的“绝对水平”和“相对变化”，极大提升了决策效率。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 卡片中的颜色逻辑严格遵循 `PRD.md §6` 中定义的“绩效指示色”和“KPI状态背景色”系统。
  - 对应 `PRD.md §7.3` 中功能 `F-REQ-05`。
- **与其他模块的交互**:
  - **依赖**:
    - `dashboard-context.md`: 强依赖，通过 `useDashboard` hook 获取 `processedData`。
    - `data-pipeline.md`: 强依赖其 `getComparisonMetrics`, `formatKpiValue` 函数和 `KPIS` 配置。
    - `colors.ts`: 强依赖其 `getKpiCardStatus` 函数。

## 5. 修改与维护指南
- **修改KPI卡片布局**: 直接编辑 `src/lib/kpi-config.ts` 中的 `KPI_GRID_LAYOUT` 数组。
- **修改状态阈值**: 所有状态判断的业务逻辑都集中在 `src/lib/colors.ts` 的 `getKpiCardStatus` 函数中，可在此处统一调整。
- **修改好坏趋势定义**: 在 `src/lib/kpi-config.ts` 中修改 `positiveChangeIs` 属性。
