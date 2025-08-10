模块文档：数据获取与处理 (Data Pipeline)
组件路径(s): src/lib/data.ts, src/lib/kpi-config.ts

模块负责人: TBD

最后更新: 2025-07-16

文档版本: v2.2.0

变更记录:
- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式，移除所有后端通信。
- v1.2.0 - 根据最新PRD和KPI字典，优化数据模型和计算逻辑描述。
- v1.3.0 - 明确数据管道在新的 localStorage 架构下的角色。
- v1.4.0 - 新增“保费达成率”和“时间进度”两大核心KPI的计算逻辑。
- v1.5.0 - 重构 `processDashboardData`，试图修复“当周”分析模式的计算逻辑。
- v2.0.0 - 彻底重构 `processDashboardData`，将“年累计”与“当周”分析模式的逻辑完全解耦，确保了“当周”模式下数据计算的绝对准确性。
- v2.1.0 - **边界条件加固**: 为“当周”分析模式增加了边界条件处理。当历史数据不足时，系统会返回一个明确的信号，由前端进行优雅降级并提示用户，避免了数据不一致的风险。
- v2.2.0 - **修正PoP平均值计算**: 重构 `calculateAbsolutePop` 函数，确保“当周”分析模式下的平均值指标（如单均保费、案均赔款）是基于当周的总额和总件数重新计算，而不是错误地对YTD平均值进行减法。

## 1. 核心目标 (Core Objective)
作为 InsurDash 的**纯逻辑“数据处理引擎”**，本模块的核心职责是接收由上层业务逻辑（`DashboardPage`）传入的原始数据数组，并对其执行所有 KPI 指标的计算、处理和转换。

它是一个**无状态、与数据源完全解耦**的模块，确保了整个应用数据计算口径的严谨一致性，以及所有操作完全在浏览器端高效完成。

## 2. 数据源与模型
- **数据输入**: `RawBusinessData[]`。此数据由 `DashboardPage` 组件在初始化时从浏览器 `localStorage` 中加载，并在用户交互时传入本模块的各个处理函数。
- **核心数据结构**:
  - `RawBusinessData`: 直接从用户上传的 CSV 文件解析而来的原始行数据类型。
  - `ProcessedBusinessData`: 经过 KPI 计算后的业务线数据类型。
  - `DashboardData`: 最终传递给 UI 组件的完整数据包。
  - `TrendData`: 用于趋势图的、包含多个周期数据点的数据结构。
- **配置中心**: `src/lib/kpi-config.ts` 定义了所有 KPI 的元数据。

## 3. 核心功能与交互逻辑
本模块是纯逻辑模块，不包含任何 UI 元素。其核心功能由一系列精心设计的导出函数构成，这些函数现在由 `DashboardPage` 在适当的时机（如应用初始化、用户更改筛选器）调用。

### 3.1. 数据提取与预处理
- `extractFilterOptions(rawData)`: 接收完整的原始数据集，智能地从中提取所有不重复的周期和业务类型列表，供 `DashboardPage` 用于初始化筛选器。
- `processDashboardData(...)` 中的内部逻辑会根据用户选择的条件，从完整的 `rawData` 中高效筛选出相关的数据子集。

### 3.2. 数据处理与计算 (核心引擎)
- `processDashboardData(allRawData, ...)`: **核心处理函数**。它接收完整的原始数据和用户当前的筛选条件，执行以下关键操作：
  - **模式适配**: 该函数包含两个独立的逻辑分支来处理 `ytd`/`comparison` 和 `pop` 模式。
  - **边界条件处理 (已加固)**: 在`pop`（当周）模式下，函数会检查是否存在足够的历史数据（至少连续3周）。如果数据不足，它会返回一个`popSummary: null`的信号，由前端捕获并进行优雅降级处理。
  - **KPI 计算**: 对每个业务线的数据调用 `calculateKpis` 函数。
  - **数据聚合**: 对筛选后的所有业务线数据进行聚合。
  - **动态指标决策**: 根据用户选择的业务范围是否为“车险整体”，决定最终输出的动态KPI是`premium_time_progress_achievement_rate`还是`premium_share`。
  - **结构化输出**: 返回一个结构化的 `DashboardData` 对象。对于`pop`模式，其`popSummary`现在包含的是正确的当周数据，主`summary`依然是YTD数据，为UI提供一致的上下文。

- `processTrendData(allRawData, ...)`: 专门为趋势图处理数据。它接收完整的原始数据集和筛选条件，计算出用于图表的时间序列数据。

- `calculateKpis(singleRawDataRow)`: **核心计算引擎**。接收单条 `RawBusinessData`，根据 `kpi-config.ts` 的定义，精确计算并返回所有核心 KPI 的值。
  - **新增**：包含了对 `premium_time_progress_achievement_rate` 的计算逻辑。

- `aggregateRawData(...)`, `calculatePeriodOverPeriod(...)`, `calculateAbsolutePop(...)`: 辅助聚合和计算函数。其中 `calculateAbsolutePop` 负责精确计算“当周”发生额，并通过 `recalculateAllKpisFromPopTotals` 确保所有比率和平均值指标都基于当周数据被正确重算。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 本模块是 `PRD.md §5.3` 中定义的核心数据模型的直接实现。
  - 所有 KPI 的计算逻辑严格遵循 `PRD.md §9` 中的指标字典。
  - 对应 `PRD.md §7.1` 中功能 `F-REQ-01`。
- **与其他模块的交互**:
  - **被依赖**:
    - `dashboard-context.md` (通过 `src/app/page.tsx`): 强依赖。`DashboardPage` 组件调用本模块的数据处理函数来驱动整个应用的数据流。
  - **不再依赖**: 无任何外部依赖，是独立的纯函数模块。

## 5. 修改与维护指南
- **修改 KPI 计算口径**: 唯一且最关键的修改点是 `src/lib/data.ts` 中的 `calculateKpis` 函数。
- **新增 KPI**:
  1. 在 `src/lib/types.ts` 中为 `KpiKey` 添加新的 ID。
  2. 在 `src/lib/kpi-config.ts` 的 `KPIS` 对象中添加新指标的完整定义。
  3. 在 `calculateKpis` 函数中添加新指标的精确计算逻辑。
- **风险点**: 作为数据基石，任何修改都可能对所有图表和指标卡片产生深远影响。修改后需要进行全面的回归测试。
