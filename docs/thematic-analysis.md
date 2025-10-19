# 模块文档：专题分析 (Thematic Analysis)

**组件路径(s)**: `src/components/dashboard/thematic-analysis.tsx`
**模块负责人**: TBD
**最后更新**: 2025-07-30
**文档版本**: v1.0.0

**变更记录**:
- v1.0.0 - 初始创建 by AI Guardian

---

## 1. 核心目标与设计哲学 (Core Objective & Philosophy)

**核心目标**: 将分析的维度从“单一KPI的好坏”提升到“**特定业务主题的健康度诊断**”。本模块不再孤立地看待指标，而是将多个关联指标聚合在特定主题（如“保费”、“赔付”、“边贡”）下，通过更高级的可视化与业务逻辑，揭示问题的结构与本质。

**设计哲学**:
1.  **情景化 (Contextualization)**: 每个分析卡片都围绕一个具体的业务问题设计，例如“我们的保费收入跟上时间进度了吗？”或“哪个业务的赔付风险最高？”。
2.  **风险主动高亮 (Proactive Risk Highlighting)**: UI的首要职责是主动、清晰地向用户**高亮风险**。这通过定制化的五级预警色彩系统和趋势恶化图标来实现。
3.  **可比性 (Comparability)**: 设计允许用户在同一视图内，横向对比所有业务线在同一主题下的表现，快速识别出“害群之马”与“明星业务”。

---

## 2. 架构与数据流 (Architecture & Data Flow)

本模块遵循一个清晰的、自上而下的组件架构和单向数据流。

```mermaid
graph TD
    A[DashboardProvider] -- "提供 processedData (包含YTD和PoP模式)" --> B[ThematicAnalysis];
    B -- "分发数据到不同的Tab" --> C{Tabs: 保费/赔付/边贡};
    
    subgraph "保费分析 (PremiumAnalysisTab)"
        C1[TimeProgressAnalysisCard: 保费进度]
        C2[TimeProgressAnalysisCard: 件数进度]
        C3[TrendAnalysisCard: 单均保费]
    end

    subgraph "赔付分析 (LossAnalysisTab)"
        D1[RatioOverviewCard: 满期赔付率]
        D2[TrendAnalysisCard: 已报告赔款]
        D3[TrendAnalysisCard: 案均赔款]
    end

    C -- "保费Tab" --> C1;
    C -- "保费Tab" --> C2;
    C -- "保费Tab" --> C3;
    C -- "赔付Tab" --> D1;
    C -- "赔付Tab" --> D2;
    C -- "赔付Tab" --> D3;
```

1.  **数据源**: `ThematicAnalysis` 组件作为根，通过 `useDashboard()` hook 从全局 `DashboardProvider` 中获取 `processedData`。
2.  **模式适配**: 组件内部会根据当前的 `analysisMode` (ytd 或 pop) 决定使用 `processedData` 中的 `summary` 还是 `popSummary` 作为分析的数据基础。
3.  **组件分发**: 主组件通过 `Tabs` (保费、赔付、边贡) 将数据分发给各个专题的容器组件（如 `PremiumAnalysisTab`）。
4.  **专用卡片渲染**: 每个专题容器内部，都由一系列高度复用的、职责单一的分析卡片（如 `TimeProgressAnalysisCard`, `RatioOverviewCard`）来最终渲染可视化结果。

---

## 3. 核心UI组件与设计系统详解

### 3.1. 进度分析卡 (`TimeProgressAnalysisCard`)

这是“保费分析”和“件数分析”的核心，其设计旨在回答“我们是否跟上了计划”这一核心问题。

-   **核心视觉元素**: `DualProgress` (双轨进度条)。
    -   **背景条**: 代表“已达成的进度”，其长度由“年度达成率”（如 `premium_achievement_rate_ytd`）决定。
    -   **标记线**: 代表“时间进度”（`time_progress`），是一个垂直的标记线。
    -   **业务洞察**: 用户可以一目了然地看到“背景条”是否已经超过了“标记线”，从而直观判断业务进展是超前还是落后于时间。
-   **色彩系统**:
    -   **实现逻辑**: `getDynamicColorByPremiumProgress(rate)`
    -   **核心指标**: 卡片的标题数值和进度条的颜色，都由“**时间进度达成率**”（如 `premium_time_progress_achievement_rate`）驱动。
    -   **五级预警**: 采用专属的五级预警色，与PRD中的定义严格对应，主动高亮进度风险。

### 3.2. 比率概览卡 (`RatioOverviewCard`)

这是“赔付分析”和“边贡分析”的核心，用于展示具有明确“好坏”区间的比率型指标。

-   **核心视觉元素**: 单一百分比数值和一个简化的进度条。
-   **色彩系统**:
    -   **赔付率**: 使用专属的 `getDynamicColorByLossRatio(lossRatio)` 五级预警色。
    -   **边贡/成本率**: 复用全局的 `getDynamicColorByVCR(vcr)` 颜色系统，保持了与KPI看板的视觉一致性。
-   **风险高亮**:
    -   **实现逻辑**: 卡片右上角会根据 `getComparisonMetrics` 的计算结果，判断指标是否环比恶化。
    -   **视觉呈现**: 如果指标恶化，则显示一个红色的 `TrendingDown` 图标，主动向用户发出警示。

### 3.3. 字体与布局

-   **字体**: 遵循全局 `globals.css` 和 `tailwind.config.ts` 的规范。卡片标题使用较大的 `text-2xl`，描述性文字使用 `text-xs` 或 `text-sm`，营造清晰的视觉层级。
-   **布局**: 采用响应式的 `grid` 布局，确保在不同屏幕尺寸下都能以多列（通常是4列）的形式优雅展示，便于横向比较。

---

## 4. 可扩展性与维护指南

本模块的设计具有良好的可扩展性。

### 如何增加一个新的分析卡片？

1.  **创建新卡片组件**: 参考 `TimeProgressAnalysisCard` 或 `RatioOverviewCard` 的结构，创建一个新的、职责单一的卡片组件。
2.  **引入新卡片**: 在 `thematic-analysis.tsx` 的相应Tab容器组件中，引入并使用这个新卡片即可。

### 如何增加一个新的分析主题（Tab）？

1.  **创建主题容器**: 在 `thematic-analysis.tsx` 中，仿照 `PremiumAnalysisTab` 创建一个新的函数组件，例如 `NewThemeTab`。在其中组织好所需的分析卡片。
2.  **添加Tab定义**:
    *   在主组件 `ThematicAnalysis` 的 `<TabsList>` 中增加一个 `<TabsTrigger value="newTheme">`。
    *   在 `<TabsList>` 之后，增加一个 `<TabsContent value="newTheme"><NewThemeTab /></TabsContent>`。

### 维护要点

-   **色彩逻辑**: 所有的色彩计算逻辑都集中在 `src/lib/colors.ts` 中。任何关于预警阈值或颜色亮度的调整，都应在此文件中进行。
-   **数据依赖**: 所有卡片都通过 `useDashboard` 间接依赖 `processedData`。如果需要新的KPI，请确保已在 `src/lib/data.ts` 的 `calculateKpis` 函数中正确实现。
