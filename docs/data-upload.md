模块文档：数据上传与验证 (Data Upload & Validation)
组件路径(s): src/app/upload/page.tsx, src/components/dashboard/data-upload.tsx

模块负责人: TBD

最后更新: 2025-07-07

文档版本: v1.0.0

变更记录:
- v1.0.0 - 初始创建 by AI Guardian

## 1. 核心目标 (Core Objective)
为 车险25保单成本概况 应用提供一个统一、健壮且用户友好的数据上传接口。本模块是整个应用的数据入口，负责接收用户提供的CSV文件，在浏览器端进行高效解析与核心校验，并将结构化数据安全地存入浏览器的 `localStorage`，为后续的所有分析功能提供唯一的数据源。

## 2. 数据源与模型
- **输入**: 用户通过拖拽或点击选择的 `.csv` 文件。
- **输出**: 一个包含 `data`, `fileName`, `uploadedAt` 的JSON对象，该对象将被字符串化后存入 `localStorage` 的 `insurDashData` 项中。
- **数据模型**: `RawBusinessData[]`，与 `types.ts` 中定义的原始数据行类型一致。

## 3. 核心功能与交互逻辑
### 3.1. 文件选择与解析
- **组件**: `src/components/dashboard/data-upload.tsx` 使用 `react-dropzone` 库，提供了一个支持拖拽和点击选择文件的交互区域。
- **解析**: 文件被选中后，使用 `papaparse` 库在浏览器端直接进行流式解析，确保了高效处理，即使用户文件较大也不会阻塞UI。

### 3.2. 核心数据校验
在数据存入 `localStorage` 之前，会进行两项关键校验：
1.  **文件结构校验**: 检查CSV文件的表头（header）是否包含了 `PRD.md` 中定义的所有必需字段（如 `period_id`, `premium_written` 等），确保数据模型的完整性。
2.  **数据行校验**: 过滤掉 `period_id` 为空或无效的数据行，保证后续分析的数据质量。

### 3.3. 错误处理与用户反馈
- **清晰反馈**: 任何校验失败（如缺少列、文件解析错误）都会在UI上以清晰、易于理解的中文信息提示给用户，并阻止后续操作。
- **成功反馈**: 解析和校验成功后，数据将被写入 `localStorage`。`src/app/upload/page.tsx` 会弹出一个 `toast` 提示，告知用户数据已成功保存，然后自动将用户重定向回主仪表盘页面 (`/`)，实现无缝的用户体验。

## 4. 关系图谱 (Relationship Map)
- **关联全局宪法 `PRD.md`**:
  - 本模块是 `PRD.md §7` 中功能 `F-REQ-03` 的具体实现。
  - 其数据校验逻辑严格遵循 `PRD.md §5.3` 中定义的核心数据模型。
- **与其他模块的交互**:
  - **写入方**: 本模块是 `localStorage` 中 `insurDashData` 的**唯一写入方**。
  - **通信方式**: 通过 `localStorage` 与 `Dashboard Context` 模块进行**异步解耦通信**。本模块负责写数据，而 `Dashboard Context` 负责在应用启动时读取数据。
  - **无直接依赖**: 本模块不直接依赖任何其他仪表盘业务模块，是一个高度独立的入口功能。

## 5. 修改与维护指南
- **修改必需字段**: 如果未来需要增减CSV文件的必需列，唯一需要修改的地方是 `src/components/dashboard/data-upload.tsx` 文件顶部的 `requiredFields` 数组。
- **修改解析配置**: `papaparse` 的解析配置（如分隔符、编码等）在 `onDrop` 回调函数中定义。
