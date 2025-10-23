# 模块文档：数据获取与处理 (Data Pipeline)
**组件路径(s)**: `src/lib/data.ts`, `src/lib/kpi-config.ts`

**模块负责人**: TBD

**最后更新**: 2025-08-23

**文档版本**: v6.0.0

**变更记录**:
- v1.0.0 - 初始创建 by AI Guardian
- v2.0.0 - 修复并重构了“当周”分析模式的计算逻辑。
- v3.0.0 - 架构重构，试图分离数据处理层级。
- v4.0.0 - 深度诊断与重构，修正费用率的初步计算逻辑。
- v5.0.0 - 修正费用相关指标的计算逻辑，统一了`expense_amount`的派生方式。
- v6.0.0 - **最终裁定与重构**: 根据用户最终指令，彻底重构费用相关指标的计算逻辑。明确`expense_amount_raw`的单位为**万元**，并以此为唯一事实，修正了“费用额”、“费用率”、“单均费用”的计算公式，确保了数据的准确性和一致性。

---

## 1. 核心目标 (Core Objective)
作为 InsurDash 的**纯逻辑“数据处理引擎”**，本模块的核心职责是接收由上层业务逻辑（`DashboardProvider`）传入的原始数据数组，并对其执行所有 KPI 指标的计算、处理和转换。

它是一个**无状态、与数据源完全解耦**的模块，确保了整个应用数据计算口径的严谨一致性，以及所有操作完全在浏览器端高效完成。

---

## 2. 数据处理架构 (Data Processing Architecture)

### **LVL 4: 核心指标计算 (`calculateKpis`)**
-   **职责**: **唯一权威**。这是整个数据管道的**基石**。它负责为**单条**数据记录（无论是原始业务线数据，还是聚合后的总计数据）计算出所有的核心KPI指标。
-   **核心函数**: `calculateKpis(...)`
-   **输入**: 一条 `RawBusinessData` 记录（或聚合后拥有相同结构的对象）。
-   **输出**: 一个包含所有计算指标的 `KpiValues` 对象。
-   **关键逻辑**:
    -   **费用额 (`expense_amount_display`)**: 严格遵循`PRD.md`，直接使用用户上传的 `p.expense_amount_raw`，其单位被认定为**万元**。
    -   **费用率 (`expense_ratio`)**: **永远基于系统内派生数据进行计算**。其逻辑为 `(原始费用额(万元) / 签单保费(万元)) * 100`。
    -   **单均费用 (`avg_expense_per_policy`)**: **永远基于系统内派生数据进行计算**。其逻辑为 `(原始费用额(万元) * 10000) / 保单件数(件)`。
    -   其他所有衍生指标（如保单件数、边际贡献率等）也在此处基于最原始的数据计算得出。

### **LVL 3: 数据聚合 (`aggregateRawData`)**
-   **职责**: **净化与累加**。负责将一个周期内、符合筛选条件的多条业务线数据聚合为一条总计数据。
-   **核心函数**: `aggregateRawData(...)`
-   **输入**: `RawBusinessData[]` (多条业务线数据)。
-   **输出**: 一个拥有`RawBusinessData`结构的聚合对象。
-   **关键逻辑**:
    -   **只聚合绝对值**: 此函数只负责对金额、件数等原始绝对值进行求和（如`premium_written`, `expense_amount_raw`）。
    -   **不计算比率**: 它**不会**计算任何比率或平均值。这些计算完全交由LVL4的`calculateKpis`函数处理。

### **LVL 2: 周期数据处理 (Period Processing)**
-   **职责**: 负责处理**单个完整周期**的数据。它会编排调用LVL3和LVL4的函数，生成一个周期的完整业务快照 (`PeriodSummary`)。
-   **核心函数**: `getProcessedPeriodData(...)`, `calculateAbsolutePop(...)`
-   **输入**: 完整的原始数据集 `allRawData`、周期ID、筛选条件。
-   **输出**: 一个 `PeriodSummary` 对象，包含了该周期的总计KPIs和按业务线细分的KPIs。
-   **关键逻辑**:
    -   `getProcessedPeriodData` (YTD模式): 筛选数据 -> 调用LVL3 `aggregateRawData` 生成总计 -> 分别调用LVL4 `calculateKpis` 计算单项和总计的完整KPIs。
    -   `calculateAbsolutePop` (PoP模式): 接收两个连续周期的YTD `PeriodSummary` -> 计算出绝对值差额 -> 调用LVL4的`recalculateAllKpisFromPopTotals`重新计算所有比率和平均值。

### **LVL 1: 主流程编排 (Orchestration)**
-   **职责**: 这是与UI直接交互的**最高层**。它根据用户选择的分析模式 (`ytd`, `pop`, `comparison`)，决定调用哪些LVL2的函数，并最终组装成UI渲染所需的完整数据对象 `DashboardData`。
-   **核心函数**: `processDashboardData(...)`, `processTrendData(...)`

---

## 3. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 本模块是 `PRD.md §5.3` 中定义的核心数据模型的直接实现。
  - 所有 KPI 的计算逻辑严格遵循 `PRD.md §9` 中的指标字典。
  - 对应 `PRD.md §7.1` 中功能 `F-REQ-01`。
- **与其他模块的交互**:
  - **被依赖**:
    - `dashboard-provider.tsx`: `DashboardProvider` 组件调用本模块的数据处理函数来驱动整个应用的数据流。
  - **不再依赖**: 无任何外部依赖，是独立的纯函数模块。

## 4. 修改与维护指南
- **修改 KPI 计算口径**: 唯一且最关键的修改点是LVL4的 `calculateKpis` 函数。所有业务逻辑的变更都应在此处进行。
- **新增 KPI**:
  1. 在 `src/lib/types.ts` 中为 `KpiKey` 添加新的 ID。
  2. 在 `src/lib/kpi-config.ts` 的 `KPIS` 对象中添加新指标的完整定义。
  3. 在LVL4的 `calculateKpis` 函数中添加新指标的精确计算逻辑。
- **风险点**: 作为数据基石，任何对`calculateKpis`的修改都可能对所有图表和指标卡片产生深远影响。修改后需要进行全面的回归测试。
