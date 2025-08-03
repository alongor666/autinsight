# [问题标题]: 全局筛选器中的业务类型无法被多选

**发现阶段**: 集成测试
**影响范围**: 全局UI / 核心交互
**责任人**: @AI
**解决时间**: 2025-07-07

**严重度**: High
**频次**: High
**标签**: UX, 可维护性

---

## 根本原因分析 (Root Cause)

问题的技术根源在于 **组件选型的架构性错误**。

最初的实现方案试图使用 `cmdk` (Command-K) 组件库来构建一个多选列表。然而，`cmdk` 的核心交互模型是为“命令面板”场景设计的，其设计哲学是 **“一次性选择并执行”**。当用户点击一个选项 (`CommandItem`) 时，该库的默认行为是触发一个“选择完成”的事件，这个事件冒泡到其父级 `Popover` 组件，导致 `Popover` 立即关闭。

所有后续的修复尝试（如 `onPointerDown`）都只是试图“对抗” `cmdk` 库的底层设计，因此未能从根本上解决问题。这是一种将方形的榫头（多选列表需求）强行敲入圆形卯眼（命令面板组件）的错误做法。

## 复现步骤 (Steps to Reproduce)

1.  在问题的早期版本中，访问 车险25保单成本概况 应用主页。
2.  点击“业务类型”全局筛选器按钮，弹出选择列表。
3.  尝试用鼠标点选任意一个业务类型。
4.  **结果**: 弹窗在点击后立即关闭，无法进行多次选择，用户的点选状态也未能被正确记录和反馈。

## 解决方案与代码示例

最终的解决方案是 **回归极简，选择职责匹配的组件进行组合**。我们完全废弃了 `cmdk` 方案，转而使用更基础、更合适的组件栈：

-   `Popover`: 提供浮层容器。
-   `ScrollArea`: 提供列表滚动能力。
-   `Checkbox`: 作为核心选择单元，其交互模型与“多选”需求完美契合。

这种方案不存在任何交互冲突，代码更简洁、行为更可预测。

```typescript
// 示例：在 global-filters.tsx 中，这是成功的核心实现逻辑
// ...
<ScrollArea className="h-64">
    <div className="p-2 space-y-1">
    {filteredBusinessTypes.map((line) => (
        <div key={line} className="flex items-center space-x-2 p-1 rounded-md hover:bg-muted">
            <Checkbox
                id={`temp-${line}`}
                // 直接将勾选状态绑定到临时状态数组
                checked={tempSelection.includes(line)}
                // Checkbox的原生事件，逻辑纯粹，不会导致弹窗关闭
                onCheckedChange={(checked) => {
                    setTempSelection(current => 
                        checked
                        ? [...current, line]
                        : current.filter(id => id !== line)
                    );
                }}
            />
            <Label htmlFor={`temp-${line}`} className="text-sm font-normal flex-1 cursor-pointer">
                {line}
            </Label>
        </div>
    ))}
    </div>
</ScrollArea>
// ...
```
---

## 防范措施 (Prevention Measures)

这次问题的解决过程，为我们沉淀了宝贵的架构与开发准则：

1.  **代码层面: 优先组合简单组件**：在实现复杂交互时，应优先考虑将多个职责单一、交互纯粹的基础组件（如 `Checkbox`, `Button`）进行组合，而不是试图改造一个功能复杂、但设计用途不完全匹配的“大而全”组件。

2.  **架构层面: 深入理解交互模型**：在引入任何第三方UI库或组件时，必须投入时间深入理解其核心交互模型和设计哲学。要反复叩问：“这个工具被设计出来的第一天，是为了解决什么样的问题？” 确保其核心场景与我们的需求完全契合，才能从根本上避免此类问题。

3.  **流程层面: 建立“方案对比”环节**: 对于核心交互的实现，应鼓励在编码前提出至少两种备选方案（例如，“`cmdk` 方案” vs “`Checkbox` 组合方案”），并对它们的优劣、风险进行简短评估，选择最稳健、最简洁的路径。

## 关联文档与链接
- **最终实现方案**: [[docs/global-filters.md]]
