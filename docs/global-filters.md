模块文档：全局筛选器
组件路径(s): src/components/dashboard/global-filters.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.3.0

变更记录:

- v1.0.0 - 初始创建 by AI Guardian
- v1.1.0 - 更新为纯前端、用户数据驱动模式
- v1.2.0 - 同步至最新的 localStorage 架构
- v1.3.0 - 重构业务类型筛选逻辑，修复无法多选的问题，并更新文档以精确匹配实现

## 1. 核心目标 (Core Objective)
在仪表盘顶部提供一个全局筛选器，其设置将同步应用于下方所有的KPI卡片、图表和数据表，实现数据的联动分析。该组件在页面向下滚动时会“粘性”地固定在顶部，确保随时可用。

## 2. 数据源与模型
- **输入**:
  - `periods`: `{ id, name }[]` - 从 `DashboardContext` 传入的周期列表。
  - `businessTypes`: `string[]` - 从 `DashboardContext` 传入的业务类型列表。
- **全局状态交互**:
  - **消费**: `currentPeriodId`, `comparePeriodId`, `analysisMode`, `selectedBusinessTypes`。
  - **派发**: `setPeriod`, `setComparePeriod`, `setAnalysisMode`, `setSelectedBusinessTypes`。
- **内部状态**:
  - `isOpen`: 控制业务类型选择浮层是否打开。
  - `tempSelection`: 临时存储用户在浮层中勾选的业务类型，在点击“确认”前不影响全局状态。
  - `searchQuery`: 业务类型搜索框的输入值。

## 3. 核心功能与交互逻辑
### 3.1. 周期选择
- **组件**: 两个独立的 `Select` 下拉菜单，分别用于“当前周期”和“对比周期”。
- **逻辑**: 选择后，直接调用 `setPeriod` 或 `setComparePeriod` 更新全局状态。在“年累计”和“当周”分析模式下，“对比周期”选择器会被禁用。

### 3.2. 分析模式切换
- **组件**: 一个三选项的 `RadioGroup` 单选按钮组。
- **逻辑**: 在三种分析模式（年累计, 当周, 自定义对比）之间切换，会立即触发整个仪表盘所有组件的数据重算。

### 3.3. 业务类型筛选 (多选弹出框)
这是整个组件中交互最复杂、设计最精妙的部分。其核心是**“临时状态”**机制，确保在用户完成所有选择并点击“应用”之前，不会触发任何耗费性能的数据重算。

- **触发**: 用户点击“N个已选”按钮，会弹出一个浮层 (`Popover`)。
- **临时状态 (`tempSelection`)**:
    - **初始化**: 当浮层打开时，`tempSelection` 状态会用全局的 `selectedBusinessTypes` 进行初始化，以显示当前已选中的项。
    - **核心作用**: 在浮层中进行的所有操作（勾选、搜索、全选等）都只修改`tempSelection`状态，**不会**立即影响全局状态。这确保了用户可以自由探索，而不会导致频繁的数据重算。
- **搜索与过滤**: 浮层顶部提供一个搜索框，用户可以输入关键字来实时过滤下方的业务类型列表。所有后续的选择操作（如“反选”）都将基于这个**过滤后的可见列表**进行。

#### **选择操作的实现细节**

- **点选/单选 (Single Item Selection)**:
  - **组件**: 使用 `cmdk` 的 `CommandItem` 实现。
  - **实现逻辑**: 每个 `CommandItem` 的 `onSelect` 事件都绑定到 `handleSelect` 函数。
    - 该函数会判断传入的业务线ID是否存在于 `tempSelection` 数组中，如果存在则移除，如果不存在则添加，从而实现勾选/取消勾选的切换。

- **全选 (Select All)**:
  - **组件**: “全选” `Button`。
  - **实现逻辑**: 点击后，`handleSelectAll` 函数被触发，它直接调用 `setTempSelection(businessTypes)`，将 `tempSelection` 状态设置为包含**所有**业务类型的完整数组。

- **清空 (Deselect All)**:
  - **组件**: “清空” `Button`。
  - **实现逻辑**: 点击后，`handleDeselectAll` 函数被触发，它直接调用 `setTempSelection([])`，将 `tempSelection` 状态设置为空数组。

- **反选 (Invert Selection)**:
  - **组件**: “反选” `Button`。
  - **实现逻辑**: 这是最复杂的逻辑，因为它需要**只反转当前搜索结果中可见的项**，同时保持被搜索隐藏的项的选择状态不变。`handleInvertSelection` 函数的实现步骤如下：
    1.  **识别可见项**: 首先，通过 `searchQuery` 筛选出当前在列表中可见的业务类型 `filteredBusinessTypes`。
    2.  **保留隐藏项**: 创建一个新的 `newSelection` 数组，它首先包含所有**已被选中、但在当前搜索结果中不可见**的项。这确保了用户的搜索操作不会意外清除掉那些被隐藏的已选项。
    3.  **反选可见项**: 遍历所有可见的 `filteredBusinessTypes`。对于其中的每一项，如果它**不**在 `tempSelection` 中（即，它在可见项中是未选状态），则将它加入 `newSelection`。
    4.  **更新状态**: 最后，调用 `setTempSelection(newSelection)`，用这个精确计算出的新数组来更新临时选择状态。

- **确认与取消**:
  - 点击**“应用”**按钮：调用 `setSelectedBusinessTypes(tempSelection)`，将精心修改过的临时选择正式应用到全局状态，此时才会触发整个仪表盘的数据重算。
  - 点击**“取消”**按钮或关闭浮层：放弃在浮层中所做的任何修改。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**: 本模块是 `PRD.md §7` 中定义的核心功能 `F-REQ-04` 的具体实现。
- **与其他模块的交互**:
  - **依赖**:
    - `dashboard-context.md`: 强依赖，是该Context的主要交互者。
