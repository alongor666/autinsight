# 模块文档：专题分析 (Thematic Analysis)

**组件路径(s)**: `src/components/dashboard/thematic-analysis.tsx`
**模块负责人**: TBD
**最后更新**: 2025-07-30
**文档版本**: v2.0.0

**变更记录**:
- v1.0.0 - 初始创建 by AI Guardian
- v2.0.0 - **文档重构**: 响应“文档不够清晰”的反馈，进行彻底重写。新增了组件级的深度剖析、更精细的架构图和可复刻的扩展指南，旨在让任何开发者都能仅凭此文档复刻此模块。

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
    A[DashboardProvider] -- "提供 processedData" --> B[ThematicAnalysis];
    subgraph B
        direction LR
        B1["analysisMode ('ytd' or 'pop')"] -- "决定使用" --> B2{summary 或 popSummary};
    end
    
    B2 -- "分发数据到不同的Tab" --> C{Tabs: 保费/赔付/边贡};
    
    subgraph "保费分析 (PremiumAnalysisTab)"
        C1[TimeProgressAnalysisCard: 保费进度]
        C2[TimeProgressAnalysisCard: 件数进度]
        C3[TrendAnalysisCard: 单均保费]
    end

    subgraph "赔付分析 (LossAnalysisTab)"
        D1[RatioOverviewCard: 满期赔付率]
        D2[TrendAnalysisCard: 已报告赔款]
        D3[TrendAnalysisCard: 案均赔款]
        D4[TrendAnalysisCard: 赔案件数]
    end
    
    subgraph "边贡分析 (ContributionAnalysisTab)"
        E1[RatioOverviewCard: 满期边贡率]
        E2[RatioOverviewCard: 变动成本率]
        E3[TrendAnalysisCard: 满期边贡额]
        E4[TrendAnalysisCard: 单均边贡额]
    end

    C -- "保费Tab" --> C1 & C2 & C3;
    C -- "赔付Tab" --> D1 & D2 & D3 & D4;
    C -- "边贡Tab" --> E1 & E2 & E3 & E4;
```
1.  **数据源**: `ThematicAnalysis` 组件作为根，通过 `useDashboard()` hook 从全局 `DashboardProvider` 中获取 `processedData`。
2.  **模式适配**: 组件内部会根据当前的 `analysisMode` (ytd 或 pop) 决定使用 `processedData` 中的 `summary` 还是 `popSummary` 作为分析的数据基础。
3.  **组件分发**: 主组件通过 `Tabs` (保费、赔付、边贡) 将数据分发给各个专题的容器组件（如 `PremiumAnalysisTab`）。
4.  **专用卡片渲染**: 每个专题容器内部，都由一系列高度复用的、职责单一的分析卡片来最终渲染可视化结果。

---

## 3. 核心UI组件规格详解 (UI Component Specifications)

### 3.1. 进度分析卡 (`TimeProgressAnalysisCard`)

-   **用途**: 专门用于衡量“进度”与“时间”赛跑的场景，核心是回答“我们是否跟上了计划？”。
-   **数据契约 (Data Contract)**:
    -   `objectiveKpi`: 驱动卡片颜色和主数值的**核心目标KPI**（如 `premium_time_progress_achievement_rate`）。
    -   `achievedKpi`: 已达成的绝对值（如 `premium_written`）。
    -   `targetKpi`: 总目标值（如 `annual_premium_target`）。
    -   `achievementRateKpi`: 年度目标达成率（如 `premium_achievement_rate_ytd`）。
    -   `time_progress`: 从全局状态获取的当前时间进度。
-   **核心视觉元素**: `DualProgress` (双轨进度条)。
    -   **背景条**: 代表“已达成的进度”，其长度由 `achievementRateKpi` 决定。
    -   **标记线**: 代表“时间进度”（`time_progress`），是一个垂直的标记线。
    -   **业务洞察**: 用户可以一目了然地看到“背景条”是否已经超过了“标记线”，从而直观判断业务进展是超前还是落后于时间。
-   **色彩系统**:
    -   **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByPremiumProgress(rate)`
    -   **驱动指标**: 卡片的标题数值和进度条的颜色，完全由**`objectiveKpi`**（时间进度达成率）的值驱动。
    -   **五级预警**: 采用专属的五级预警色，与PRD中的定义严格对应，主动高亮进度风险（高危/危险/预警/健康/卓越）。
-   **代码参考**: `src/components/dashboard/thematic-analysis.tsx` -> `TimeProgressAnalysisCard`

### 3.2. 比率概览卡 (`RatioOverviewCard`)

-   **用途**: 用于展示具有明确“好坏”区间的比率型指标（如赔付率、边贡率），并主动高亮其环比变化趋势。
-   **数据契约 (Data Contract)**:
    -   `kpiId`: 要展示的核心比率指标ID（如 `loss_ratio`）。
    -   `processedData.summary`: 当前周期的聚合数据。
    -   `processedData.compareSummary`: 对比周期的聚合数据。
-   **核心逻辑**:
    -   通过 `getComparisonMetrics` 计算核心指标的环比变化。
    -   如果指标环比**恶化**（`isWorsened` 为 `true`），则在卡片右上角显示警示图标。
-   **核心视觉元素**:
    -   简化的单一百分比数值和单轨进度条。
    -   `TrendingDown` 图标：当指标环比恶化时显示，作为主动的风险提示。
-   **色彩系统**:
    -   **实现逻辑**:
        -   赔付率: `src/lib/colors.ts` -> `getDynamicColorByLossRatio(lossRatio)`
        -   边贡率/成本率: `src/lib/colors.ts` -> `getDynamicColorByVCR(vcr)`
    -   **驱动指标**: 卡片标题数值和进度条颜色由**`kpiId`**的值驱动，并根据指标类型调用不同的五级或全局预警色彩函数。
-   **代码参考**: `src/components/dashboard/thematic-analysis.tsx` -> `RatioOverviewCard`

### 3.3. 趋势分析卡 (`TrendAnalysisCard`)

-   **用途**: 聚焦于单一指标的**环比变化绝对值和百分比**，用于快速识别变化剧烈的业务线。
-   **数据契约 (Data Contract)**:
    -   `kpiId`: 要分析的指标ID（如 `avg_premium_per_policy`）。
    -   `processedData.summary`: 当前周期的聚合数据。
    -   `processedData.compareSummary`: 对比周期的聚合数据。
-   **核心逻辑**:
    -   遍历所有业务线，调用 `getComparisonMetrics` 计算每个业务线在 `kpiId` 上的环比变化。
    -   根据变化的**绝对值**进行降序排序，优先展示对总体变化影响最大的业务线。
-   **核心视觉元素**:
    -   `ArrowUp` / `ArrowDown` 图标: 根据指标是增长还是下降显示。
    -   **颜色**: 整个变化描述文本的颜色由 `comparison.isBetter` 的布尔值决定（绿色代表向好，红色代表向差）。
-   **代码参考**: `src/components/dashboard/thematic-analysis.tsx` -> `TrendAnalysisCard`

---

## 4. 如何复刻与扩展 (Replication & Extensibility Guide)

本模块的设计具有良好的可扩展性。

### 如何增加一个新的分析主题（Tab）？

1.  **创建主题容器组件**:
    -   在 `src/components/dashboard/thematic-analysis.tsx` 文件中，仿照 `PremiumAnalysisTab` 创建一个新的函数组件，例如 `NewThemeTab`。
    -   在该组件内部，组织好你所需要的、从上述分析卡片中选择的卡片组合。

    ```tsx
    const NewThemeTab = () => {
      return (
        <div className="space-y-6">
          <RatioOverviewCard 
            title="新指标概览" 
            description="描述..."
            kpiId="your_new_kpi_id" 
            colorFn={getYourColorFunction} 
            positiveChangeIs="increase"
          />
          {/* ... 其他分析卡片 ... */}
        </div>
      )
    }
    ```

2.  **注册新的Tab**:
    -   在主组件 `ThematicAnalysis` 的JSX中，找到 `<TabsList>`，在其中增加一个新的触发器：
        ```tsx
        <TabsList className="grid w-full grid-cols-4 ...">
          {/* ... existing triggers ... */}
          <TabsTrigger value="newTheme">新主题分析</TabsTrigger>
        </TabsList>
        ```
    -   紧接着，在 `<TabsList>` 之后，增加新的内容面板：
        ```tsx
        {/* ... existing content ... */}
        <TabsContent value="newTheme">
          <NewThemeTab />
        </TabsContent>
        ```

### 如何增加一个新的分析卡片类型？

1.  **定义数据与逻辑**:
    -   如果需要新的KPI，请确保已在 `src/lib/kpi-config.ts` 中定义，并在 `src/lib/data.ts` 的 `calculateKpis` 函数中正确实现其计算逻辑。
    -   如果需要新的色彩逻辑，请在 `src/lib/colors.ts` 中创建新的颜色计算函数。

2.  **创建新卡片组件**:
    -   参考 `TimeProgressAnalysisCard` 或 `RatioOverviewCard` 的结构，创建一个新的、职责单一的卡片组件。
    -   在新组件内部，通过 `useDashboard` hook 获取所需数据，并调用相应的逻辑和颜色函数。

3.  **使用新卡片**:
    -   在你想要展示它的主题容器组件（如 `PremiumAnalysisTab`）中，引入并使用这个新创建的卡片组件即可。

### 维护要点

-   **色彩逻辑**: 所有的色彩计算逻辑都集中在 `src/lib/colors.ts` 中。任何关于预警阈值或颜色亮度的调整，都应在此文件中进行。
-   **数据依赖**: 所有卡片都通过 `useDashboard` 间接依赖 `processedData`。如果需要新的KPI，请确保已在 `src/lib/data.ts` 的 `calculateKpis` 函数中正确实现。
