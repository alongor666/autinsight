# 模块文档：数据获取与处理 (Data Pipeline)
**组件路径(s)**: `src/lib/data.ts`, `src/lib/kpi-config.ts`

**模块负责人**: TBD

**最后更新**: 2025-07-26

**文档版本**: v3.0.0

**变更记录**:
- v1.0.0 - 初始创建 by AI Guardian
- v2.0.0 - 修复并重构了“当周”分析模式的计算逻辑。
- v3.0.0 - **架构重构与文档化**: 将核心数据处理逻辑重构为清晰的四层架构，并在此文档中进行了详细阐述，确保代码与文档同步，提升可维护性。

---

## 1. 核心目标 (Core Objective)
作为 InsurDash 的**纯逻辑“数据处理引擎”**，本模块的核心职责是接收由上层业务逻辑（`DashboardPage`）传入的原始数据数组，并对其执行所有 KPI 指标的计算、处理和转换。

它是一个**无状态、与数据源完全解耦**的模块，确保了整个应用数据计算口径的严谨一致性，以及所有操作完全在浏览器端高效完成。

---

## 2. 数据处理四层架构 (Four-Layer Architecture)
为了保证逻辑的绝对清晰与可维护性，`src/lib/data.ts` 的核心代码被重构为严格分层的四层架构。数据处理的流程自下而上，高层函数编排并调用低层函数。

### **LVL 4: 核心指标计算 (Core KPI Calculation)**
-   **职责**: 这是整个数据管道的**基石**。它负责为**单条**数据记录（可以是一条业务线，也可以是聚合后的总计）计算出所有的核心KPI指标。
-   **核心函数**: `calculateKpis(...)`, `recalculateAllKpisFromPopTotals(...)`
-   **输入**: 一条 `RawBusinessData` 记录。
-   **输出**: 一个包含所有计算指标的 `KpiValues` 对象。
-   **关键逻辑**:
    -   `calculateKpis`: 直接根据 `kpi-config.ts` 中的公式，从原始数据计算出所有衍生指标，如保单件数、边际贡献率等。
    -   `recalculateAllKpisFromPopTotals`: 这是“当周”模式的核心。由于比率和平均值指标不能通过简单的YTD减法得出，此函数会接收“当周”的绝对值总额（如当周保费、当周赔款），并基于这些总额**重新计算**所有比率和平均值指标，确保其准确性。

### **LVL 3: 数据聚合 (Aggregation)**
-   **职责**: 负责将一个周期内、符合筛选条件的多条业务线数据聚合为一条总计数据。
-   **核心函数**: `aggregateRawData(...)`, `calculatePeriodOverPeriod(...)`
-   **输入**: `RawBusinessData[]` (多条业务线数据)。
-   **输出**: `RawBusinessData` (一条总计数据) 或 `KpiValues` (差值)。
-   **关键逻辑**:
    -   `aggregateRawData`: 对金额、件数等绝对值进行求和。对于平均值类指标（如单均保费），则通过加权平均来计算，确保聚合的准确性。
    -   `calculatePeriodOverPeriod`: 计算两个`KpiValues`对象之间的差额，主要用于计算“当周”的绝对值发生额。

### **LVL 2: 周期数据处理 (Period Processing)**
-   **职责**: 负责处理**单个完整周期**的数据。它会编排调用LVL3和LVL4的函数，生成一个周期的完整业务快照 (`PeriodSummary`)。
-   **核心函数**: `getProcessedPeriodData(...)`, `calculateAbsolutePop(...)`
-   **输入**: 完整的原始数据集 `allRawData`、周期ID、筛选条件。
-   **输出**: 一个 `PeriodSummary` 对象，包含了该周期的总计KPIs和按业务线细分的KPIs。
-   **关键逻辑**:
    -   `getProcessedPeriodData`: 处理**年累计(YTD)**数据。它会筛选出指定周期和业务范围的数据，然后调用LVL4的`calculateKpis`为每条业务线计算指标，最后调用LVL3的`aggregateRawData`生成周期总览。
    -   `calculateAbsolutePop`: 处理**当周(PoP)**数据。它接收两个连续周期的YTD `PeriodSummary`，然后调用LVL3的`calculatePeriodOverPeriod`计算出绝对值差额，最后调用LVL4的`recalculateAllKpisFromPopTotals`重新计算所有比率和平均值，最终得到一个准确的“当周”`PeriodSummary`。

### **LVL 1: 主流程编排 (Orchestration)**
-   **职责**: 这是与UI直接交互的**最高层**。它根据用户在前端选择的分析模式 (`ytd`, `pop`, `comparison`)，决定调用哪些LVL2的函数，并最终组装成前端UI渲染所需的完整数据对象 `DashboardData`。
-   **核心函数**: `processDashboardData(...)`, `processTrendData(...)`
-   **输入**: 完整的原始数据集 `allRawData` 和所有用户筛选条件。
-   **输出**: `DashboardData` 或 `TrendData[]`。
-   **关键逻辑**:
    -   `processDashboardData`:
        -   **YTD/Comparison模式**: 直接调用LVL2的 `getProcessedPeriodData` 获取当前和对比周期的YTD数据。
        -   **PoP模式**: 进入独立的逻辑分支，获取三个连续周期的YTD数据，然后两次调用LVL2的 `calculateAbsolutePop`，分别计算出“当前周PoP”和“对比周PoP”，确保环比的口径绝对一致。同时，它还处理了数据不足的边界条件。
    -   `processTrendData`: 循环调用LVL2的函数，为趋势图生成一个包含多个连续周期（包含YTD和PoP两种口径）的数据点数组。

---

## 3. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 本模块是 `PRD.md §5.3` 中定义的核心数据模型的直接实现。
  - 所有 KPI 的计算逻辑严格遵循 `PRD.md §9` 中的指标字典。
  - 对应 `PRD.md §7.1` 中功能 `F-REQ-01`。
- **与其他模块的交互**:
  - **被依赖**:
    - `dashboard-context.md` (通过 `src/app/page.tsx`): 强依赖。`DashboardPage` 组件调用本模块的数据处理函数来驱动整个应用的数据流。
  - **不再依赖**: 无任何外部依赖，是独立的纯函数模块。

## 4. 修改与维护指南
- **修改 KPI 计算口径**: 唯一且最关键的修改点是LVL4的 `calculateKpis` 和 `recalculateAllKpisFromPopTotals` 函数。
- **新增 KPI**:
  1. 在 `src/lib/types.ts` 中为 `KpiKey` 添加新的 ID。
  2. 在 `src/lib/kpi-config.ts` 的 `KPIS` 对象中添加新指标的完整定义。
  3. 在LVL4的 `calculateKpis` 和 `recalculateAllKpisFromPopTotals` 函数中添加新指标的精确计算逻辑。
- **风险点**: 作为数据基石，任何修改都可能对所有图表和指标卡片产生深远影响。修改后需要进行全面的回归测试。
