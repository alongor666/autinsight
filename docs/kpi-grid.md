模块文档：KPI核心指标看板
组件路径(s): src/components/dashboard/kpi-grid.tsx, src/components/dashboard/kpi-card.tsx

模块负责人: TBD

最后更新: 2025-07-08

文档版本: v1.3.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构
- v1.3.0 - 重大重构：引入4级布局、动态“保费达成率”指标和全新的状态颜色系统

## 1. 核心目标 (Core Objective)
以一个精心设计的4x4网格，战略性地展示核心业务指标。它不仅显示当前值与对比周期的变化，更引入了**状态指示**和**动态指标**的概念，将一个静态的数据看板，提升为一个能够反映业务健康度、追踪核心目标的战略仪表盘。

## 2. 数据源与模型
### 2.1. KpiCardGrid.tsx
- **输入**: `processedData` (类型为 `DashboardData`)，通过 `useDashboard` hook 从全局Context获取。
- **核心逻辑**:
  - 严格按照 `src/lib/kpi-config.ts` 中定义的 `KPI_GRID_LAYOUT` 数组来渲染16个 `KpiCard` 组件。该布局经过精心设计，分为一、二、三级指标。
  - **动态指标替换**: 组件会读取 `processedData.summary.dynamicKpiId` 的值。该值由数据管道根据用户筛选范围（“车险整体”或“部分业务”）动态决定。组件会用这个动态ID替换布局中的占位符（`premium_achievement_rate`），从而实现“保费达成率”和“保费占比”的智能切换。

### 2.2. KpiCard.tsx
- **输入**:
  - `kpiId`: 当前卡片对应的 `KpiKey`。
  - `value`: 当前周期数值。
  - `previousValue`: 对比周期数值。
  - `allKpis`: 包含所有KPI当前值的对象，用于需要交叉计算的场景（如保费达成率的状态判断）。
- **核心逻辑**:
  - 调用 `getComparisonMetrics` 函数，计算出当前值与对比值的差异（绝对值和百分比）。
  - 调用 `getKpiCardStatus` 函数，计算出卡片当前的业务健康状态（卓越、健康、警告、危险）。

## 3. 核心功能与交互逻辑
### 3.1. 战略性布局
- **分层设计**: 指标按照“一级、二级、三级”的重要性进行排列，最重要的指标（如边际贡献率、变动成本率、保费达成率）位于最顶行，引导用户的视觉焦点。
- **动态目标**: “保费达成率”卡片作为核心战略目标，会在特定条件下（筛选车险整体时）自动出现，取代“保费占比”卡片。

### 3.2. 双重视觉编码系统
这是 `KpiCard` 的核心，它将数据解读的认知成本降到最低。
- **状态背景色**: 卡片的**背景色**直接反映了该指标**当前的健康状态**。
  - 绿色代表“卓越”，蓝色代表“健康”，黄色代表“警告”，红色代表“危险”。
  - 该颜色由 `getKpiCardStatus` 函数根据预设的业务阈值计算得出。例如，“保费达成率”会与其“时间进度”进行比较来判断是否达标。
- **趋势指示色**: 卡片内描述变化的**文本颜色**，严格遵循PRD规范，只反映**随时间的变化趋势**是“更好”（绿色）还是“更差”（红色）。

这种“背景看状态，文字看趋势”的设计，让用户可以一瞥之间，同时掌握一个指标的“绝对水平”和“相对变化”，极大提升了决策效率。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 卡片中的颜色逻辑严格遵循 `PRD.md §6` 中定义的“绩效指示色”和新增的“KPI状态背景色”系统。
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
