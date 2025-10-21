# [问题标题]: Recharts图表因缺少yAxisId/xAxisId映射，导致“Invariant failed”渲染崩溃

**发现阶段**: 功能测试
**影响范围**: 目标管理模块 / 图形视图
**责任人**: @AI
**解决时间**: 2025-08-06

**严重度**: High
**频次**: High (在开发过程中)
**标签**: 逻辑错误, UI, 第三方库

---

## 根本原因分析 (Root Cause)

**1. 现象 (Phenomenon)**:
- “目标管理”页面的“图形视图”无法渲染，白屏或显示错误。
- 浏览器控制台或Next.js终端中抛出 `recharts` 库的内部错误: `Invariant failed: Specifying a(n) yAxisId requires a corresponding yAxisId on the targeted graphical component...` (对于`layout="vertical"`的图表，错误信息可能是`xAxisId`)。

**2. 影响范围 (Impact)**:
- “目标管理”模块的“图形视图”功能完全瘫痪。
- “表格视图”不受影响。

**3. 深层根因与错误假设 (Underlying Root Cause & Flawed Assumptions)**:
问题的根源在于 `src/app/targets/page-content.tsx` 的 `TargetChart` 组件中，图表配置不完整，导致数据系列与其应归属的坐标轴之间的映射关系丢失。

-   **双轴定义**: 我为了实现金额和百分比同图展示，正确地为图表定义了两个独立的X轴（`XAxis`），并通过`yAxisId`属性为它们分别指定了ID：`yAxisId="left"`（金额轴） 和 `yAxisId="right"`（百分比轴）。
    *(注: 在 `recharts` 的纵向图表 `layout="vertical"` 中，X轴是通过`yAxisId`属性来区分的，这是一个容易混淆的API设计)*。

-   **映射逻辑断裂**: 在定义图表的具体数据系列（`<Bar>`和`<Line>`组件）时，我**完全忘记了**为每一个数据系列明确指定它应该被绘制在哪一个X轴上。

-   **崩溃点**: `recharts` 库在渲染图表时，遇到了一个 `<Bar dataKey="adjustedTarget" ...>` 组件。它知道这是一个金额数据，但无法确定是应该将它映射到ID为`left`的金额轴上，还是ID为`right`的百分比轴上。由于存在这种歧义，为了防止渲染出错误的、具有误导性的图表，`recharts` 选择了最安全的策略：立即抛出一个“不变量失败”(Invariant failed)的错误，强制中断渲染流程。

## 复现步骤 (Steps to Reproduce)

1.  在存在问题的版本中，进入“目标管理”页面。
2.  切换到“图形视图”Tab。
3.  **结果**: 图表区域白屏，控制台抛出 `Invariant failed` 错误。

## 解决方案与代码示例

解决方案非常直接：为每一个数据系列组件（`<Bar>` 和 `<Line>`）添加相应的`xAxisId`属性，明确声明它们与坐标轴的绑定关系。

```tsx
// src/app/targets/page-content.tsx -> TargetChart 组件修复示例

<ComposedChart ...>
    {/* 定义两个X轴，并赋予ID */}
    <XAxis type="number" yAxisId="left" ... />
    <XAxis type="number" yAxisId="right" ... />
    <YAxis ... />

    {/* 关键修复：为每个数据系列绑定正确的X轴ID */}

    {/* 金额类数据，绑定到左侧金额轴 */}
    <Bar xAxisId="left" dataKey="initialTarget" ... />
    <Bar xAxisId="left" dataKey="adjustedTarget" ... />
    <Bar xAxisId="left" dataKey="achievedValue" ... />

    {/* 百分比类数据，绑定到右侧百分比轴 */}
    <Line xAxisId="right" dataKey="initialAchievementRate" ... />
    <Line xAxisId="right" dataKey="adjustedAchievementRate" ... />

</ComposedChart>
```
---

## 防范措施 (Prevention Measures)

1.  **代码层面: 遵守API契约**: 在使用任何第三方库（尤其是像`recharts`这样配置复杂的库）时，一旦使用了高级功能（如多坐标轴），就必须仔细阅读其文档，确保所有相关的组件都提供了必要的属性来满足其API契约。
2.  **开发流程: 小步提交与验证**: 在实现复杂UI（如复合图表）时，应采取更小的步骤。例如，先实现单轴图表并验证其工作正常，然后再增加第二个坐标轴，并立即为所有数据系列添加映射关系，而不是一次性完成所有配置。
3.  **知识沉淀: 建立内部“避坑指南”**: 像`recharts`中`layout="vertical"`时用`yAxisId`控制X轴这种反直觉的API设计，应该被记录在团队内部的“第三方库避坑指南”中，以减少新成员或其他开发者重复犯错的概率。

## 关联文档与链接
- **最终实现**: `src/app/targets/page-content.tsx`
- **Recharts文档**: (应链接到相关的Recharts API文档页)
