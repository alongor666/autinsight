模块文档：全局状态管理 (Dashboard Context)
组件路径(s): src/components/dashboard/dashboard-provider.tsx, src/hooks/use-dashboard.ts

模块负责人: TBD

最后更新: 2025-07-31

文档版本: v2.1.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.2.0 - 架构重构，数据源切换为浏览器 localStorage，实现持久化。
- v2.0.0 - **架构重构**: 彻底分离客户端与服务端逻辑。`DashboardProvider` 现在是一个纯客户端状态容器，负责加载localStorage数据、提供状态和actions。所有依赖客户端API（如 `useSearchParams`）的逻辑被移至独立的 `DashboardInitializer` 组件中，确保了服务端渲染的安全性。
- v2.1.0 - **URL同步逻辑修复**: 重构了将状态同步回URL的`useEffect`钩子。旧逻辑可能因依赖过时的`window.location.search`而导致状态被旧URL参数覆盖。新逻辑确保了完全基于当前最新的`state`来原子性地构建URL，彻底解决了分析模式等筛选器无法切换的问题。

## 1. 核心目标 (Core Objective)
为整个仪表盘应用提供一个集中、统一、且**能在客户端安全初始化**的状态管理解决方案。通过React Context API，将全局筛选条件、从浏览器`localStorage`中加载并解析的数据、以及更新状态的方法，高效地传递给所有子组件，避免了繁琐的props逐层传递，并实现了“一次上传，多次使用”的用户体验。

## 2. 数据源与模型
### 2.1. 数据源
- **主数据源**: 浏览器 `localStorage`中的 `insurDashData` 项。
- **写入方**: `/upload` 页面，在用户成功上传并解析CSV后，将数据写入`localStorage`。
- **读取方**: `src/components/dashboard/dashboard-provider.tsx` (DashboardProvider)，在客户端初始化时从`localStorage`读取数据。

### 2.2. 核心状态 (DashboardState)
- `status`: `'initial' | 'loading' | 'ready' | 'error'` - **应用生命周期状态**。
  - `initial`: 本地无数据，显示欢迎和上传引导。
  - `loading`: 正在加载或处理数据。
  - `ready`: 数据就绪，显示仪表盘。
  - `error`: 发生错误。
- `rawData`: `any[] | null` - 从`localStorage`加载的原始数据。
- `processedData`: `DashboardData | null` - 已处理的、用于渲染UI的数据。
- `trendData`: `TrendData[]` - 用于趋势图的历史数据。
- `periods`: `{ id, name }[]` - 从`rawData`提取的周期列表。
- `businessTypes`: `string[]` - 从`rawData`提取的业务类型列表。
- `currentPeriodId`, `comparePeriodId`, `analysisMode`, `selectedBusinessTypes`: 全局筛选条件。
- `error`: `string | null` - 错误信息。

### 2.3. 核心操作 (DashboardActions)
- `setPeriod(periodId)`
- `setComparePeriod(periodId)`
- `setAnalysisMode(mode)`
- `setSelectedBusinessTypes(types)`
- `initializeFromUrl(params)`: **新核心操作**，由 `DashboardInitializer` 调用，用于将URL参数同步到state。
- `reset()`: 用于清除`localStorage`中的数据并重置应用状态。

## 3. 核心功能与交互逻辑
### 3.1. Context的提供 (`dashboard-provider.tsx`)
`DashboardProvider` 是本Context的提供者，其内部工作流已全面重构为纯客户端逻辑：

1.  **初始化加载**: 组件首次在客户端加载时，一个 `useEffect` hook 会执行：
    - 尝试从 `localStorage.getItem('insurDashData')` 读取数据。
    - **若无数据**: 将 `status` 设置为 `initial`。
    - **若有数据**: 解析数据，调用 `extractFilterOptions` 提取筛选选项，并将 `status` 置为 `loading`，**等待 `DashboardInitializer` 注入URL参数**。
    - **若数据损坏**: 将 `status` 置为 `error`。

2.  **URL参数初始化**: 另一个独立的组件 `DashboardInitializer` 负责读取URL参数，然后调用本Provider提供的 `initializeFromUrl` action，将URL中的筛选条件设置到state中。这个action会保持`status`为 `loading`。

3.  **数据处理**: 一个独立的 `useEffect` hook 会在 **筛选条件（如`currentPeriodId`）被设置后** 触发。它会：
    - 调用 `processDashboardData` 和 `processTrendData` 对 `rawData` 进行计算。
    - 将处理后的数据更新到state中，并将 `status` 设置为 `ready`。
    - 如果处理失败，则将 `status` 设置为 `error`。

4.  **URL同步 (已修复)**: 当筛选条件变化且 `status` 为 `ready` 时，一个 `useEffect` 会将当前筛选状态同步回URL查询参数中。
    - **新逻辑**: 它会完全基于当前最新的`state`（如 `state.analysisMode`, `state.currentPeriodId` 等）重新构建一个完整的 `URLSearchParams` 对象。
    - 只有当新构建的URL与当前URL确实不一致时，才会调用 `router.push()`，这避免了因读取过时URL参数而导致的状态覆盖循环。

### 3.2. Context的消费 (useDashboard)
`DashboardClient` 组件包裹了所有UI，并消费 `status` 状态来决定渲染哪个界面（欢迎、加载、仪表盘、错误）。其他所有UI组件都通过 `useDashboard()` hook 获取 `processedData`, `trendData` 和 actions。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**: 本模块是应用数据持久化和状态驱动UI理念的核心实现，对应 `PRD.md §7.1` 中功能 `F-REQ-02`。

- **与其他模块的交互**:
  - **被依赖**:
    - `dashboard-client.tsx`: 强依赖，是所有仪表盘UI的根组件。
    - `global-filters.md`: 强依赖，消费并调用actions。
    - 所有图表和数据表模块: 强依赖，消费 `processedData` 和 `trendData`。
  - **依赖**:
    - `data-pipeline.md`: 强依赖，调用其数据处理函数。
    - `dashboard-initializer.tsx`: 依赖本Provider提供的 `initializeFromUrl` action。
  - **解耦**: 与 `data-upload` 组件完全解耦，通过 `localStorage` 通信。

## 5. 修改与维护指南
- **风险点**: `dashboard-provider.tsx` 中的多个 `useEffect` 构成了应用的核心生命周期。修改这些钩子的依赖数组和内部逻辑需要非常谨慎，以避免无限循环或状态更新不一致。
- **数据流**: 理解“`localStorage` -> `rawData` -> `(URL params via Initializer)` -> `filter state` -> `processedData/trendData` -> UI”的客户端单向数据流是维护本模块的关键。
