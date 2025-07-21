# [问题标题]: AI诊断报告归因逻辑错误，导致分析结果不准确

**发现阶段**: 用户反馈 / 功能复测
**影响范围**: AI辅助分析模块 / 数据准确性
**责任人**: @AI
**解决时间**: 2025-07-12

**严重度**: Critical
**频次**: High
**标签**: 逻辑错误, 数据准确性, AI

---

## 根本原因分析 (Root Cause)

问题的根源在于AI分析引擎 (`src/lib/ai-text-generator.ts`) 的核心归因函数 `findTopContributors` 中存在一个致命的硬编码错误。

在早期版本中，该函数为了判断指标的好坏趋势，使用了 `getComparisonMetrics(1, 2, kpiId)` 这样的静态、无意义的示例数据。这导致AI在判断一个指标变化是“更好”还是“更差”时，完全脱离了真实的业务数据上下文。

因此，无论实际数据如何变化，AI的归因分析都是基于一个错误的、固定的趋势判断，最终产出的“Top 3影响业务”列表自然是完全不准确的。这从根本上违背了数据驱动的设计原则。

## 复现步骤 (Steps to Reproduce)

1.  在问题的早期版本中，加载数据并进入仪表盘。
2.  找到任意一个趋势恶化（红色箭头）的KPI卡片。
3.  点击卡片右上角的“诊断”按钮。
4.  **结果**: 弹出的诊断报告中，“根本原因分析”部分展示的归因业务列表，与实际导致该指标恶化的业务线完全不符。例如，一个下降的指标，其归因列表却可能显示了增长最快的业务。

## 解决方案与代码示例

解决方案是彻底移除硬编码，确保所有逻辑判断都基于真实的、动态传入的数据。

1.  **修复UI层判断**: 在 `src/components/dashboard/ai-analysis-modal.tsx` 的 `AnalysisStepView` 组件中，不再自行计算指标是否恶化，而是直接信任并使用从 `generateDiagnosticReport` 函数处理和传递下来的、包含正确趋势判断的结构化数据。

2.  **修复分析引擎**: 重构 `src/lib/ai-text-generator.ts` 中的核心归因函数（如`findTopContributors`, `findParetoContributors`），确保在生成最终的 `changeDescription` 时，调用的 `getComparisonMetrics` 函数传入的是**真实的、来自于当期和上期业务数据的 `currentValue` 和 `previousValue`**。

```typescript
// 示例：在 findTopContributors 函数中，这是正确的实现逻辑
// ...
return diffs.slice(0, 3).map(item => {
    // 关键修复：使用 item 中的真实数据进行比较
    const comparison = getComparisonMetrics(item.currentValue, item.previousValue, kpiId);
    return {
        ...item,
        // 使用真实的比较结果生成描述
        changeDescription: `${comparison.change} ${comparison.changePerc}`.trim()
    }
});
// ...
```
---

## 防范措施 (Prevention Measures)

这次严重的逻辑错误，为我们沉淀了关于系统健壮性的宝贵经验：

1.  **代码层面: 杜绝“魔法数字”和硬编码**: 在代码中，尤其是核心算法和业务逻辑部分，严禁出现任何未经解释的、脱离上下文的“魔法数字”（如 `1, 2`）。所有用于判断和计算的阈值、参数都应以常量形式定义，或从真实的业务数据中动态获取。

2.  **架构层面: 强化单向数据流**: 坚持“数据处理在后端（逻辑层），UI渲染在前端”的原则。UI组件应作为“哑”组件，忠实地渲染由逻辑层处理好的结构化数据，而不应在自身内部进行复杂的、重复的业务逻辑计算。这可以极大地减少因数据状态不一致而导致的错误。

3.  **测试层面: 增加逻辑断言测试**: 针对 `ai-text-generator.ts` 这类核心逻辑模块，应编写专门的单元测试用例。用例中应包含明确的输入数据和预期的输出结果，通过断言（Assertion）来验证其归因、排序和计算逻辑的正确性，从而在开发阶段就捕捉到此类问题。

## 关联文档与链接
- **最终实现方案**: [[docs/ai-helper.md]]
