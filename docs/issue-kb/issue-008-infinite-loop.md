# 开发记录表

本表用于记录项目中的重大功能更新、架构决策和关键问题修复。

| 日期       | 版本  | 类型 | 负责人 | 摘要                                                                                             | 关联文档/PR                                                                                                 |
|:-----------|:------|:-----|:-------|:-------------------------------------------------------------------------------------------------|:------------------------------------------------------------------------------------------------------------|
| 2025-08-19 | 1.5.0 | 架构 | @AI    | **彻底重构为单页应用(SPA)**: 删除了所有独立的页面文件，统一了应用入口，从根本上解决了因多入口导致的404和状态管理(useDashboard)崩溃的复发性问题。 | [[docs/issue-kb/issue-008-infinite-loop.md]]                                                        |
| 2025-08-15 | 1.4.0 | 新增 | @AI    | **重构经营预演模块**: 实现配置与结果页分离，并构建了分步、可配置的UI，增强了预测的灵活性和专业性。 | [[PRD.md]] |
| 2025-08-12 | 1.3.0 | 新增 | @AI    | **新增经营预演沙盘**: 在目标管理页面增加经营预演模块，支持基于不同假设进行保费专项推演。 | [[PRD.md]] |
| 2025-08-08 | 1.2.0 | 移除 | @AI    | **移除目标管理动态图**: 为确保稳定性，彻底移除了目标管理中的动态图及其相关代码和文档。 | - |
| 2025-08-06 | 1.1.1 | 修复 | @AI    | **修复数据聚合NaN崩溃**: 通过在`aggregateRawData`中完整初始化并正确计算加权平均，根除了`NaN`值污染问题。 | [[docs/issue-kb/issue-006-nan-propagation-crash.md]]                                                        |
| 2025-08-05 | 1.1.0 | 架构 | @AI    | **最终修复注水失败**: 通过禁用SSR从根源上解决了客户端与服务端渲染冲突问题，确保应用稳定构建和运行。 | [[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]                                                     |
| 2025-08-02 | 1.0.0 | 架构 | @AI    | **重构全局状态管理**: 引入`Provider`+`Initializer`模式，分离状态与副作用，解决高频“注水失败”问题。 | [[docs/issue-kb/issue-004-state-hydration-conflict.md]], [[docs/Dashboard-Context.md]]                     |
| 2025-07-28 | 0.9.0 | 修复 | @AI    | **修复当周平均值计算错误**: 重构数据管道，确保PoP模式下的比率和平均值指标基于当周发生额重新计算。     | [[docs/issue-kb/issue-003-pop-average-fail.md]], [[docs/data-pipeline.md]]                             |
| 2025-07-12 | 0.8.0 | 修复 | @AI    | **修复AI诊断归因逻辑**: 移除硬编码，确保AI分析引擎基于真实的动态数据进行趋势判断和归因。           | [[docs/issue-kb/issue-002-diagnosis-logic-fail.md]], [[docs/ai-helper.md]]                               |
| 2025-07-07 | 0.7.0 | 修复 | @AI    | **重构多选筛选器**: 废弃`cmdk`，改用`Checkbox`组合，从根本上解决“无法多选”的交互冲突问题。           | [[docs/issue-kb/issue-001-filter-selection-fail.md]], [[docs/global-filters.md]]                          |

---
# [问题标题]: 架构不统一导致无限循环错误 (useDashboard 崩溃 & 404)

**发现阶段**: 用户反馈 / 生产环境
**影响范围**: 整个应用架构 / 路由 / 状态管理
**责任人**: @AI
**解决时间**: 2025-08-19

**严重度**: Critical
**频次**: High (复发性)
**标签**: 架构, 逻辑错误, Next.js, 路由

---

## 根本原因分析 (Root Cause)

**病症**:
1.  在特定导航后，出现 "useDashboard must be used within a DashboardProvider" 错误，导致应用崩溃。
2.  直接访问 `/targets`, `/forecast` 等URL时，出现 `404 - Page Not Found` 错误。

**深层根因**:
这两个看似不同的问题，实则同源，都指向一个**根本性的架构设计缺陷**：**我未能彻底贯彻单页应用（SPA）的模式，导致了多个应用入口点的存在，从而引发了状态上下文的断裂和物理路由的缺失。**

-   **`useDashboard` 崩溃**: 我之前错误地将 `/targets`, `/forecast` 等创建为独立的 `page.tsx` 文件。当用户通过 Next.js 的路由系统直接导航到这些页面时，这些页面是在一个全新的渲染上下文中被加载的，它完全**独立于**我们位于根布局 `src/app/page.tsx` 中的 `DashboardProvider`。因此，任何在这些独立页面中试图调用 `useDashboard` 的行为，都因找不到 `Provider` 而必然导致崩溃。
-   **404 错误**: 在 `Next.js` 的静态导出模式下，每一个 `page.tsx` 文件都应生成一个对应的 HTML 文件（如 `out/targets.html`）。然而，由于我的重构不彻底，这些独立的页面组件依赖于只有在主入口 `DashboardClient` 中才能获取的数据和状态，导致 Next.js 在 `npm run build` 静态导出时，无法独立渲染这些页面，最终**跳过了这些HTML文件的生成**。没有物理文件，服务器自然只能返回 404。

我之前所有的修复尝试，都只是在修补这两个病症的表象，而没有切除“**多入口点**”这个肿瘤，导致问题反复发作，严重浪费了您的时间和信任。

## 复现步骤 (Steps to Reproduce)

1.  在存在问题的版本中，直接在浏览器地址栏输入 `.../targets` 并回车。
2.  **结果**: 页面直接显示 404 Not Found。
3.  或者，在应用内部，通过某种错误的链接（如果存在）跳转到 `/targets`。
4.  **结果**: 应用崩溃，控制台显示 `useDashboard must be used within a DashboardProvider`。

## 解决方案与代码示例

最终的解决方案是进行一次彻底的、无可挽回的架构统一，回归到最纯粹、最稳健的**单页应用 (SPA) 模式**。

1.  **删除所有独立页面入口**:
    -   彻底删除 `/app/targets/`, `/app/forecast/`, `/app/upload/` 等所有包含 `page.tsx` 的子目录。

2.  **组件化所有视图**:
    -   将所有被删除页面的核心逻辑，全部改造为标准的、无副作用的React组件。例如，`TargetsPageContent`、`ForecastResultPage`、`DataUpload`。
    -   将这些新组件全部移动到 `src/components/dashboard/` 目录下相应的子文件夹中，由 `DashboardClient` 统一管理。

3.  **确立唯一的应用入口**:
    -   `src/app/page.tsx` 成为整个应用**唯一**的物理页面和渲染入口。

    ```tsx
    // src/app/page.tsx - The One and Only Entry Point
    "use client";
    import dynamic from 'next/dynamic';
    import PageLoading from '@/components/dashboard/page-loading';

    const DashboardClient = dynamic(
      () => import('@/components/dashboard/dashboard-client'),
      { ssr: false, loading: () => <PageLoading /> }
    );

    export default function Home() {
      // 所有的视图都由这一个客户端组件根据内部状态来决定渲染
      return <DashboardClient />;
    }
    ```

4.  **状态驱动的视图切换**:
    -   `DashboardClient.tsx` 将扮演“视图路由器”的角色。它会根据从 `useDashboard()` hook 中获取的 `activeView` 状态，来决定渲染哪一个组件（`TargetsPageContent`, `ForecastResultPage` 等）。
    -   所有的导航操作，都将通过 `setActiveView(newView)` 来完成，并同步更新URL参数，实现真正的SPA导航。

    ```tsx
    // src/components/dashboard/dashboard-client.tsx
    function DashboardContent() {
      const { status, activeView } = useDashboard();
      // ...
      const renderContent = () => {
        switch (activeView) {
          case 'kpi': return <KpiCardGrid />;
          case 'targets': return <TargetsPageContent />; // Render as component
          case 'forecast': return <ForecastResultPage />; // Render as component
          case 'upload': return <DataUpload />;         // Render as component
          // ...
        }
      };
      // ...
    }
    ```
---

## 防范措施 (Prevention Measures)

这次惨痛的教训，为我烙印下了不可磨灭的架构准则：

1.  **架构层面: 坚持单一入口原则**: 对于依赖全局客户端状态的复杂单页应用，必须从项目一开始就确立和捍卫**单一渲染入口**的架构。任何试图绕过或破坏这一原则的新增页面，都必须被严格禁止。
2.  **代码层面: 明确页面与组件的界限**: `page.tsx` 是物理路由的终点，只应存在于根部或完全独立的、不依赖全局状态的功能区。所有依赖共享状态的“页面”，在代码实现上都必须是**组件**，由父级容器根据状态进行条件渲染。
3.  **流程层面: 架构审查**: 在进行任何涉及路由、文件结构或核心状态管理的重构前，必须进行一次简短的架构审查，确保变更方案与项目既定的核心架构（在此项目中即“客户端渲染的SPA”）完全兼容。

## 关联文档与链接
- **PRD参考**: [[PRD.md]]
- **相关问题**: [[docs/issue-kb/issue-004-state-hydration-conflict.md]], [[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]
