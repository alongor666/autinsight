模块文档：KPI核心指标看板
组件路径(s): src/components/dashboard/kpi-card-grid.tsx, src/components/dashboard/kpi-card.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.2.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构

## 1. 核心目标 (Core Objective)
在主界面以一个4x4的网格布局，通过16张独立的卡片，直观地展示所有核心业务指标的当前值，并与对比周期进行比较，快速揭示变化趋势。

## 2. 数据源与模型
### 2.1. KpiCardGrid.tsx
- **输入**: `processedData` (类型为 `DashboardData`)，通过 `useDashboard` hook 从全局Context获取。
- **核心逻辑**:
  - 严格按照 `src/lib/kpi-config.ts` 中定义的 `KPI_GRID_LAYOUT` 数组来循环渲染16个 `KpiCard` 组件。
  - 从 `processedData.summary` 和 `processedData.compareSummary` 中提取每个KPI的当前周期值和对比周期值，并传递给 `KpiCard`。

### 2.2. KpiCard.tsx
- **输入**:
  - `kpiId`: 当前卡片对应的 `KpiKey`。
  - `value`: 当前周期数值。
  - `previousValue`: 对比周期数值。
- **核心逻辑**:
  - 调用 `getComparisonMetrics` 函数，计算出当前值与对比值的差异（绝对值和百分比）。
  - 根据计算结果和KPI本身定义的好坏趋势，决定显示的图标（向上/向下箭头）和颜色（绿色/红色）。

## 3. 核心功能与交互逻辑
### 3.1. 对比分析的视觉呈现
这是 `KpiCard` 的核心。
- **内容格式**: 对比文本同时包含绝对值变化和百分比变化。如果指标单位是百分比(%)，绝对值变化会以百分点(p.p.)为单位显示。
- **图标与颜色逻辑**:
  - **图标**: 只反映数值的物理变化方向（↑ 或 ↓）。
  - **颜色**: 只反映该变化对业务的利好程度（绿色/红色），由 `kpi-config.ts` 中的 `positiveChangeIs` 属性决定。
- **边界情况**: 能优雅处理“新增”和“无变化”等情况。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 卡片中的颜色逻辑严格遵循 `PRD.md §6` 中定义的“绩效指示色”系统。
  - 对应 `PRD.md §7.3` 中功能 `F-REQ-05`。
- **与其他模块的交互**:
  - **依赖**:
    - `dashboard-context.md`: 强依赖，通过 `useDashboard` hook 获取 `processedData`。
    - `data-pipeline.md`: 强依赖其 `getComparisonMetrics`, `formatKpiValue` 函数和 `KPIS` 配置。

## 5. 修改与维护指南
- **修改KPI卡片布局**: 直接编辑 `src/lib/kpi-config.ts` 中的 `KPI_GRID_LAYOUT` 数组。
- **修改对比分析文本格式**: 逻辑在 `KpiCard.tsx` 组件内。
- **修改好坏趋势定义**: 在 `src/lib/kpi-config.ts` 中修改 `positiveChangeIs` 属性。
