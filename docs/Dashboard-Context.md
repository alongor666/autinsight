# 模块文档：全局状态管理 (Dashboard Context)
**组件路径(s)**: `src/components/dashboard/dashboard-provider.tsx`, `src/hooks/use-dashboard.ts`, `src/components/dashboard/dashboard-initializer.tsx`

**模块负责人**: TBD

**最后更新**: 2025-08-02

**文档版本**: v3.0.0

**变更记录**:

- v1.0.0 - 初始创建 by AI Guardian
- v2.0.0 - 引入URL参数同步，但存在hydration问题。
- v3.0.0 - **架构性重构**: 彻底解决了反复出现的“注水失败”和状态切换问题。旧架构将状态容器与客户端副作用（加载localStorage）混杂在同一个Provider中，导致了服务端与客户端渲染的不一致。新架构遵循“职责分离”原则：
    - **`DashboardProvider`**: 被净化为一个**纯粹的、无副作用的**状态容器。它的唯一职责是管理state对象，并提供更新state的actions。它自身不再执行任何依赖客户端环境的初始化逻辑。
    - **`DashboardInitializer`**: 这是一个全新的、纯客户端组件 (`"use client"`)。它的**唯一职责**是处理所有副作用：
        1. 在`useEffect`中安全地访问`localStorage`和`useSearchParams()`。
        2. 调用从`useDashboard` hook获取的action (`initializeFromUrl`)来初始化和同步全局状态。
    - 这种`Provider` + `Initializer`的分离模式，确保了服务端渲染的HTML与客户端初次渲染的HTML绝对一致，从根本上杜绝了“注水失败”错误。

---

## 1. 核心目标 (Core Objective)
为整个仪表盘应用提供一个集中、统一、且**能在客户端安全初始化**的状态管理解决方案。通过React Context API，将全局筛选条件、从浏览器`localStorage`中加载并解析的数据、以及更新状态的方法，高效地传递给所有子组件，避免了繁琐的props逐层传递，并实现了“一次上传，多次使用”的用户体验。

## 2. 数据源与模型
### 2.1. 数据源
- **主数据源**: 浏览器 `localStorage`中的 `insurDashData` 项。
- **写入方**: `/upload` 页面，在用户成功上传并解析CSV后，将数据写入`localStorage`。
- **读取方**: `src/components/dashboard/dashboard-initializer.tsx` (DashboardInitializer)，在客户端挂载后从`localStorage`读取数据并注入Provider。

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
- `businessTypes`: `string[]` - 从`rawData`提取的_business_type_列表。
- `currentPeriodId`, `comparePeriodId`, `analysisMode`, `selectedBusinessTypes`: 全局筛选条件。
- `error`: `string | null` - 错误信息。

### 2.3. 核心操作 (DashboardActions)
- `setPeriod(periodId)`
- `setComparePeriod(periodId)`
- `setAnalysisMode(mode)`
- `setSelectedBusinessTypes(types)`
- `initializeFromUrl(params)`: **新核心操作**，由 `DashboardInitializer` 调用，用于将URL参数同步到state。
- `reset()`: 用于清除`localStorage`中的数据并重置应用状态。

## 3. 核心功能与交互逻辑 (`Provider + Initializer` 架构)
### 3.1. `DashboardProvider` (纯净的状态容器)
`DashboardProvider` 是本Context的提供者，其内部现在是纯粹的、无副作用的React状态管理逻辑：
1.  使用 `useState` 定义 `state` 对象，初始 `status` 为 `'initial'`。
2.  使用 `useCallback` 定义所有 `actions`（如`setPeriod`, `initializeFromUrl`等），确保函数引用的稳定性。
3.  使用 `useMemo` 组合 `state` 和 `actions`，创建最终的 `contextValue`。
4.  它**不包含任何 `useEffect` 钩子**，确保了在任何环境下（服务端或客户端）的渲染行为都是可预测的。

### 3.2. `DashboardInitializer` (副作用的执行者)
这个独立的客户端组件是新架构的核心，负责连接外部世界与纯净的Provider。
1.  **加载数据**: 在一个 `useEffect` 钩子中（仅在客户端执行），它会：
    -   尝试从 `localStorage.getItem('insurDashData')` 读取数据。
    -   **若无数据**: 调用 `setStatus('initial')`。
    -   **若有数据**: 解析数据，调用 `loadInitialData` action，将`rawData`、`periods`等存入全局状态，并将 `status` 置为 `loading`。
2.  **URL参数注入**: `DashboardInitializer` 调用 `useSearchParams` hook 读取URL参数，然后调用 `initializeFromUrl` action，将URL中的筛选条件设置到state中。
3.  **数据处理触发**: `DashboardProvider` 内部的另一个 `useEffect` 会监测到筛选条件（如`currentPeriodId`）的变化，并触发 `processDashboardData` 和 `processTrendData` 的执行，最终将 `status` 置为 `'ready'`。

### 3.3. `DashboardClient` (UI的总指挥)
`DashboardClient` 组件包裹了所有UI，它首先渲染 `DashboardProvider`，然后在 `Provider` 内部使用 `<Suspense>` 包裹 `DashboardInitializer`，最后根据 `status` 状态来决定渲染哪个界面（欢迎、加载、仪表盘、错误）。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**: 本模块是应用数据持久化和状态驱动UI理念的核心实现，对应 `PRD.md §7.1` 中功能 `F-REQ-02`。
- **与其他模块的交互**:
  - `DashboardProvider` **被** `DashboardClient` **使用**。
  - `DashboardInitializer` **被** `DashboardClient` **使用**，并**消费** `DashboardProvider` 提供的 `actions`。
  - 所有UI组件（`GlobalFilters`, 图表, 数据表） **消费** `DashboardProvider` 提供的 `state` 和 `actions`。

## 5. 修改与维护指南
- **风险点**: `DashboardProvider` 内部负责数据处理的 `useEffect` 钩子是应用的核心生命周期。修改其依赖数组和内部逻辑需要非常谨慎。
- **数据流**: 理解“`Initializer` (从`localStorage`/URL读取) -> `Provider` (注入状态) -> `Provider` (处理数据) -> UI组件 (消费数据)”的单向数据流是维护本模块的关键。
