模块文档：全局状态管理 (Dashboard Context)
组件路径(s): src/hooks/use-dashboard.ts, src/app/page.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.2.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式，数据源为用户上传数据
- v1.2.0 - 架构重构，数据源切换为浏览器 localStorage，实现持久化。

## 1. 核心目标 (Core Objective)
为整个仪表盘应用提供一个集中、统一的状态管理解决方案，并实现**数据持久化**。通过React Context API，将全局筛选条件、从浏览器`localStorage`中加载并解析的数据、以及更新状态的方法，高效地传递给所有子组件，避免了繁琐的props逐层传递，并实现了“一次上传，多次使用”的用户体验。

## 2. 数据源与模型
### 2.1. 数据源
- **主数据源**: 浏览器 `localStorage`中的 `insurDashData` 项。
- **写入方**: `/upload` 页面，在用户成功上传并解析CSV后，将数据写入`localStorage`。
- **读取方**: `src/app/page.tsx` (DashboardPage)，在应用初始化时从`localStorage`读取数据。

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
- `reset()`: **新增核心操作**，用于清除`localStorage`中的数据并重置应用状态。

## 3. 核心功能与交互逻辑
### 3.1. Context的提供 (src/app/page.tsx)
`DashboardPage` 组件是本Context的提供者 (Provider)，其内部工作流已全面重构：

1.  **初始化加载**: 组件首次加载时，一个 `useEffect` hook 会执行：
    - 尝试从 `localStorage.getItem('insurDashData')` 读取数据。
    - **若无数据**: 将 `status` 设置为 `initial`，UI将显示欢迎界面。
    - **若有数据**: 解析数据，调用 `extractFilterOptions` 提取筛选选项，并根据URL参数或默认值设置初始筛选状态。然后将 `status` 置为 `loading`，触发后续的数据处理。
    - **若数据损坏**: 将 `status` 置为 `error`，并显示错误信息。

2.  **数据处理**: 另一个 `useEffect` hook 会在 `status` 变为 `loading` 或筛选条件变化时触发。它会：
    - 调用 `processDashboardData` 和 `processTrendData` 对 `rawData` 进行计算。
    - 将处理后的数据更新到state中，并将 `status` 设置为 `ready`。
    - 如果处理失败，则将 `status` 设置为 `error`。

3.  **状态重置**: `reset` 函数会清除 `localStorage`，重置所有状态，并将 `status` 设回 `initial`，引导用户重新上传数据。

4.  **URL同步**: 当筛选条件变化且 `status` 为 `ready` 时，一个 `useEffect` 会将当前筛选状态同步到URL查询参数中，以便分享和刷新。

### 3.2. Context的消费 (useDashboard)
任何子组件都可以通过 `useDashboard()` hook 获取完整的 `state` 和 `actions`。`DashboardClient` 组件会消费 `status` 状态来决定渲染哪个界面（欢迎、加载、仪表盘、错误），而其他UI组件则主要消费 `processedData` 和 `trendData`。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**: 本模块是应用数据持久化和状态驱动UI理念的核心实现，对应 `PRD.md §7.1` 中功能 `F-REQ-02`。

- **与其他模块的交互**:
  - **被依赖**:
    - `dashboard-client.tsx`: 强依赖，根据 `status` 状态渲染不同界面。
    - `global-filters.md`: 强依赖，消费并调用actions。
    - 所有图表和数据表模块: 强依赖，消费 `processedData` 和 `trendData`。
  - **依赖**:
    - `data-pipeline.md`: 强依赖，调用其数据处理函数。
  - **解耦**: 与 `data-upload` 组件完全解耦。二者通过 `localStorage` 这一“中介”进行通信。

## 5. 修改与维护指南
- **风险点**: `src/app/page.tsx` 中的多个 `useEffect` 构成了应用的核心生命周期。修改这些钩子的依赖数组和内部逻辑需要非常谨慎，以避免无限循环或状态更新不一致。
- **数据流**: 理解“`localStorage` -> `rawData` -> `processedData`/`trendData` -> UI”的单向数据流是维护本模块的关键。
