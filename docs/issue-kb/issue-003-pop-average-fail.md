# [问题标题]: “当周分析”模式下平均值指标计算逻辑错误

**发现阶段**: 代码审查与最终测试
**影响范围**: 数据处理引擎 (`data.ts`) / 数据准确性
**责任人**: @AI
**解决时间**: 2025-07-28

**严重度**: High
**频次**: High
**标签**: 逻辑错误, 数据准确性

---

## 根本原因分析 (Root Cause)

问题的根源在于“当周”（Period-over-Period, PoP）数据处理函数 `calculateAbsolutePop` 的实现逻辑中存在一个致命的数学谬误。

在早期版本中，为了计算“当周”的平均值指标（如“单均保费”、“案均赔款”），该函数错误地采取了**“YTD平均值相减”**的模式。这是一种完全错误的计算方法，因为平均值（作为一种比率）不具备可加减性。

**错误的数学假设**:
- `本周的单均保费 ≠ 本周YTD的单均保费 - 上周YTD的单均保费`

**正确的计算方式**:
- 正确的“当周单均保费”必须回归其第一性原理，通过 `(当周签单保费 * 10000) / 当周保单件数` 来**重新计算**。

这个逻辑缺陷导致在“当周”分析模式下，所有依赖于除法的比率和平均值指标都出现了严重失真，从而误导业务分析。

## 复现步骤 (Steps to Reproduce)

1.  加载一份包含多个连续周期的数据。
2.  在全局筛选器中，选择“当周”分析模式。
3.  观察KPI看板或详细数据表中的“单均保费”或“案均赔款”指标。
4.  手动计算 `(当周签单保费 * 10000) / 当周保单件数`。
5.  **结果**: 界面上显示的平均值与手动计算的正确值不符。

## 解决方案与代码示例

最终的解决方案是彻底重构“当周”数据的计算流程，确保所有指标都基于正确的发生额进行重新计算。

1.  **重构 `calculateAbsolutePop`**:
    - 此函数现在只负责计算**绝对值**的差额（如保费、件数）。
    - 计算出差额后，它会立即调用一个新的、专门的重算函数 `recalculateAllKpisFromPopTotals`。

2.  **创建 `recalculateAllKpisFromPopTotals` 函数**:
    - 这个新函数接收“当周”的**绝对值总额**作为输入。
    - 它严格按照指标字典中定义的公式，基于这些发生额**重新计算**所有的比率和平均值指标。

```typescript
// 示例：在 data.ts 中，这是正确的实现逻辑

// 1. 先计算绝对值差额
const popBaseKpis = calculatePeriodOverPeriod(currentYtd.kpis, previousYtd.kpis);

// 2. 将绝对值差额传入重算函数
const popRecalculatedKpis = recalculateAllKpisFromPopTotals(
    popBaseKpis,
    currentYtd.kpis, // 传入YTD数据用于计算进度
    ...
);

// recalculateAllKpisFromPopTotals 内部逻辑
const recalculateAllKpisFromPopTotals = (popTotals, ytdTotals, ...) => {
    const p = popTotals; // p 中是当周发生额

    // 基于发生额重新计算所有比率和平均值
    const avg_premium_per_policy = safeDivide(p.premium_written * 10000, p.policy_count);
    const loss_ratio = safeDivide(p.total_loss_amount, p.premium_earned) * 100;
    
    // ... 其他所有比率和平均值的重算
    
    return { ...p, avg_premium_per_policy, loss_ratio, ... };
}
```
---

## 防范措施 (Prevention Measures)

1.  **代码层面: 遵守数学第一性原理**: 在处理比率、平均值等派生指标时，必须时刻警惕，它们不具备简单的线性可加减性。任何跨周期的计算，都应回归到构成它们的基础绝对值（分子和分母）上进行。

2.  **架构层面: 职责单一化**: 将`calculateAbsolutePop`的职责进一步拆分，一部分负责计算差额，另一部分（`recalculateAllKpisFromPopTotals`）负责基于差额进行重算。这种单一职责原则使得代码更易于理解、测试和维护。

3.  **测试层面: 增加“黄金数据集”单元测试**: 针对数据处理引擎，应建立一个包含已知输入和精确预期输出的“黄金数据集”进行单元测试。测试用例应覆盖所有分析模式（YTD, PoP, Comparison），确保任何对计算逻辑的修改都不会破坏数据的准确性。

## 关联文档与链接
- **最终实现方案**: [[docs/data-pipeline.md]]
- **PRD参考**: [[PRD.md]]
