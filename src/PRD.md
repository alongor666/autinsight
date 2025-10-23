# 项目宪法 

## 1. 文档目的 (D-Purpose)
本文档是 **车险25保单成本概况**——这款纯前端、用户数据驱动的革新性应用的最高设计蓝图与最终信息源。它指导所有架构决策、逻辑实现和文档系统一致性，确保应用在无需后端支持的情况下，提供卓越的用户体验和数据分析能力。

## 2. 文档哲学：自愈式文档系统 (D-Philosophy)
本项目采用一套自愈式文档系统 (Self-Healing Documentation System)，确保文档与代码的最新状态同步。

**核心规则：任何项目更新（包括代码、功能、架构的变更），都必须同步更新 `PRD.md` 及所有相关的 `/docs/*.md` 文档。**

- **`PRD.md` (本文档)**: 项目的宪法。定义全局规则、设计原则和宏观上下文。
- **`/docs/*.md`**: 项目的构建基石。描述每个前端模块的内部实现细节和用户数据交互逻辑。
- **AI 守护者 (AI Guardian)**: 维护文档系统，强制执行文档同步更新，并审核变更是否与纯前端、用户数据驱动原则冲突。

## 3. 核心价值与范围 (D-Value & Scope)
**车险25保单成本概况** 是一款安全、交互式、高性能的纯前端车险经营分析仪表盘，专为业务分析师和管理层设计。其核心价值在于：

- **数据主权**: 完全基于用户上传的 CSV 数据进行分析。
- **极致轻量**: 摆脱传统后端依赖，实现全球范围内的快速、稳定访问。
- **深度洞察**: 提供深度数据可视化分析能力，通过智能图表和精细指标，直击业务本质。

## 4. 关键术语 (D-Terminology)
| 术语 | 英文/ID | 定义 |
| :--- | :--- | :--- |
| **用户上传数据** | User Uploaded Data | 用户通过文件上传界面提供的原始 CSV 数据，是所有分析的唯一数据源。 |
| **数据解析** | Data Parsing | 在前端（浏览器端）对用户上传的 CSV 文件进行结构化处理的过程。 |
| **活文档** | Living Documentation | 始终与前端代码最新状态保持同步的核心项目文档。 |
| **当周分析** | Period over Period (PoP) | **精确定义**: 通过用“当期年累计值”减去“上期年累计值”，来计算出当期发生额的一种环比分析模式。所有比率和平均值指标都基于当期发生额重新计算，确保分析的准确性。 |
| **年累计** | Year To Date (YTD) | **精确定义**: 从本年度第一天开始，到指定周期结束日为止的累计值。 |

---

## 5. 系统架构 (D-Architecture)

### 5.1. 技术栈 (D-Tech Stack)
- **前端**: Next.js (App Router, **纯静态导出模式**), TypeScript, ShadCN UI, Tailwind CSS
- **图表**: Recharts
- **数据解析**: PapaParse (用于 CSV 文件解析)
- **数据源**: 用户上传的 CSV 文件
- **部署**: Firebase Hosting (通过Firebase CLI部署)

**架构决策：CSR**: 仪表盘核心功能 (`DashboardClient`) 采用纯客户端渲染（Client-Side Rendering, CSR）模式。通过在Next.js页面中使用`dynamic`导入并设置`ssr: false`，我们从根源上避免了因服务端与客户端状态不一致而导致的“注水失败”(Hydration Error)问题，确保了高度动态、依赖客户端`localStorage`和URL参数的仪表盘的绝对稳定性和交互灵活性的。详见：[[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]。

### 5.2. 数据流架构 (纯前端、用户数据驱动模式) (D-Data Flow)
```mermaid
graph TD
    subgraph "全球用户访问"
        User[👩‍💼 用户浏览器]
    end
    subgraph "Firebase Hosting 全球CDN"
        Pages[🌍 Firebase Hosting]
    end
    subgraph "车险25保单成本概况 应用内部 (纯前端)"
        FileUpload[⬆️ /upload 页面]
        CSVParser[⚙️ CSV 解析器 (PapaParse)]
        LocalStorage[💾 浏览器 localStorage]
        DashboardPage[📊 / (仪表盘主页)]
    end

    User -- "1. 首次访问或清空后访问" --> Pages
    Pages -- "2. 交付前端代码" --> User
    User -- "3. UI引导用户至 /upload 页面" --> FileUpload
    FileUpload -- "4. 用户上传CSV" --> CSVParser
    CSVParser -- "5. 解析并校验数据" --> LocalStorage
    LocalStorage -- "6. 写入 insurDashData" --> FileUpload
    FileUpload -- "7. 自动跳转回 /" --> DashboardPage
    
    User -- "8. 后续访问" --> DashboardPage
    DashboardPage -- "9. 从localStorage加载数据" --> LocalStorage
    DashboardPage -- "10. 渲染仪表盘" --> User
```
**流程解读**: 用户首次访问或本地无数据时，应用会引导其至独立的`/upload`页面。在此页面，用户上传的CSV文件由PapaParse在浏览器端解析并校验。合法数据被存入浏览器的`localStorage`后，页面自动跳转回主仪表盘。后续所有访问，主仪表盘都会直接从`localStorage`加载数据进行分析，实现了“一次上传，持续使用”的流畅体验。

### 5.3. 核心数据模型 (D-Core Data Model)
数据源: 用户上传的 CSV 文件。应用假定用户上传的数据包含以下核心字段：

- `period_id` (周期ID，例如 '2024-W26')
- `period_label` (周期标签，例如 '2025年第26周')
- `business_type` (业务类型，例如 '非营业客车新车')
- `premium_written` (签单保费)
- `avg_premium_per_policy` (单均保费)
- `premium_earned` (满期保费)
- `claim_count` (已报件数)
- `total_loss_amount` (已报告赔款)
- `expense_ratio` (费用率)
- `avg_commercial_index` (商业险平均自主系数)
- `expense_amount_raw` (原始费用额, **单位: 元**)

**注意**: 应用将提供提示，指导用户上传符合预期格式的 CSV 文件，并在解析时进行必要的类型转换和数据清理。

---

## 6. 全局UI与设计系统 (D-UI & Design)

### 6.1. 核心颜色系统 (Core Color System)
应用中的颜色是传递信息的关键工具。我们定义了多种由数据驱动的动态颜色逻辑，以确保信息传达的准确性和一致性。

#### 6.1.1. 全局动态风险色 (基于变动成本率 VCR)
- **目标**: 在图表和表格中，统一反映**单个业务线**的综合健康度。
- **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByVCR(vcr)`
- **颜色规则与范围 (五级)**:
| VCR 范围 | 业务含义 | 颜色 |
| :--- | :--- | :--- |
| **<= 85%** | **健康区** | **绿色** |
| **(85%, 90%]** | **安全区** | **蓝色** |
| **(90%, 94%]** | **警告区** | **黄色** |
| **(94%, 100%]**| **危险区** | **红色** |
| **> 100%** | **亏损区** | **紫红色** |

#### 6.1.2. 绩效指示色 (基于时间趋势)
- **目标**: 反映指标**随时间的变化趋势**（向好或向差）。
- **实现逻辑**: `src/lib/data.ts` -> `getComparisonMetrics()`
- **颜色规则**: **绿色**代表积极变化，**红色**代表负面变化。

#### 6.1.3. 专题分析风险色 (五级预警体系)
为“专题分析”模块设计的、更精细的五级预警体系。

##### **赔付分析 (基于满期赔付率)**
- **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByLossRatio(lossRatio)`
- **颜色规则**: 从卓越到高危，依次为 **绿、蓝、橙、红、紫**。

##### **保费/件数进度分析 (基于时间进度达成率)**
- **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByPremiumProgress(rate)`
- **颜色规则**: 从高危到卓越，依次为 **紫、红、橙、蓝、绿**。

### 6.2. 布局 (Layout)
自上而下的信息架构。顶部固定品牌标识和用户操作入口，下方粘性固定全局筛选器，核心内容区可滚动。

### 6.3. 视觉一致性 (Visual Consistency)
任何情况下，都不应在用户界面中展示未经解释的英文技术缩写 (如 PoP, VCR)，应使用完整的中文术语。常用且业界通用的缩写（如 YTD）除外。

---

## 7. 核心功能模块 (F-REQ)
### 7.1. 核心引擎
- **F-REQ-01: 数据获取与处理 (Data Pipeline)**: 见 [[docs/data-pipeline.md]]
- **F-REQ-02: 全局状态管理 (Dashboard Context)**: 见 [[docs/Dashboard-Context.md]]

### 7.2. 全局UI与布局
- **F-REQ-03: 数据上传与验证 (Data Upload & Validation)**: 见 [[docs/data-upload.md]]
- **F-REQ-04: 全局筛选器 (Global Filters)**: 见 [[docs/global-filters.md]]

### 7.3. 功能模块
- **F-REQ-05: KPI核心指标看板 (KPI Grid)**: 见 [[docs/kpi-grid.md]]
- **F-REQ-06: 详细数据表 (Detailed Data Table)**: 见 [[docs/data-table.md]]
- **F-REQ-07: AI辅助分析 (AI Analysis Helper)**: 升维为“**结构化诊断专家**”，通过“**5Why**”分析法，对恶化的核心指标进行**层层下钻**的根源分析，最终生成一份结构化的、可视的专业诊断报告。见 [[docs/ai-helper.md]]
- **F-REQ-14: 专题分析 (Thematic Analysis)**: 将分析的维度从“单一KPI的好坏”提升到“特定业务主题的健康度诊断”。见 [[docs/thematic-analysis.md]]
- **F-REQ-15: 经营预演 (Forecast Sandbox)**: (已重构) 在“目标管理”页面下，提供一个分四步走的、可高度配置的战略决策沙盘。用户可通过设定签单保费、满期保费、费用和赔付的预演假设，动态推演未来任意考核节点（未来月份的最后一天）的全套核心经营指标，并在一个独立的、可排序的专属报告页面中查看结果。

### 7.4. 图表子模块
- **F-REQ-08: 图表 - 趋势分析**: 见 [[docs/chart-trend.md]]
- **F-REQ-09: 图表 - 贡献度分析**: 见 [[docs/chart-contribution.md]]
- **F-REQ-10: 图表 - 占比分析**: 见 [[docs/chart-ratio.md]]
- **F-REQ-11: 图表 - 业务分布**: 见 [[docs/chart-ranking.md]]
- **F-REQ-12: 图表 - 多维气泡图**: 见 [[docs/chart-bubble.md]]
- **F-REQ-13: 图表 - 帕累托分析**: 见 [[docs/chart-pareto.md]]

---

## 8. 部署与复刻 (Deployment & Replication)
本项目已针对 Firebase 进行了优化，需通过 Firebase CLI 进行部署。详细步骤见：[[docs/deployment.md]]

---

## 9. 附录：核心指标字典 (KPI Dictionary)
此字典定义所有核心业务指标的计算逻辑、单位和趋势判断。

| 指标名称 | 英文ID | 定义/计算逻辑 (基于用户上传并解析后的数据) | 单位 | 升降趋势 |
| :--- | :--- | :--- | :--- | :--- |
| **签单保费** | premium_written | (数据源) | 万元 | 越高越好 |
| **满期保费** | premium_earned | (数据源) | 万元 | 越高越好 |
| **已报告赔款** | total_loss_amount | (数据源) | 万元 | 越低越好 |
| **已报件数** | claim_count | (数据源) | 件 | 越低越好 |
| **费用额** | expense_amount | **优先使用** `expense_amount_raw / 10000`，若无则使用 `premium_written * (expense_ratio / 100)` | 万元 | 越低越好 |
| **单均保费** | avg_premium_per_policy | `(premium_written * 10000) / policy_count` | 元 | 越高越好 |
| **保单件数** | policy_count | `(premium_written * 10000) / avg_premium_per_policy` | 件 | 越高越好 |
| **满期率** | premium_earned_ratio | `(premium_earned / premium_written) * 100` | % | 越高越好 |
| **费用率** | expense_ratio | **聚合时**: `(Sum(expense_amount_raw) / Sum(premium_written * 10000)) * 100`。**单条**: (数据源) | % | 越低越好 |
| **满期赔付率** | loss_ratio | `(total_loss_amount / premium_earned) * 100` | % | 越低越好 |
| **案均赔款** | avg_loss_per_case | `(total_loss_amount * 10000) / claim_count` | 元 | 越低越好 |
| **满期出险率** | claim_frequency | `(claim_count / (policy_count * (premium_earned_ratio / 100))) * 100` | % | 越低越好 |
| **变动成本率** | variable_cost_ratio | `loss_ratio + expense_ratio` | % | 越低越好 |
| **满期边贡率** | marginal_contribution_ratio | `100 - variable_cost_ratio` | % | 越高越好 |
| **满期边贡额** | marginal_contribution_amount | `premium_earned * (marginal_contribution_ratio / 100)` | 万元 | 越高越好 |
| **保费占比** | premium_share | `(当前业务范围premium_written / 全部业务premium_written) * 100` | % | 越高越好 |
| **商业险平均自主系数** | avg_commercial_index | (数据源) | - | 越低越好 |
| **保费时间进度达成率** | premium_time_progress_achievement_rate | **YTD模式**: `(年度保费达成率 / 年度时间进度) × 100` <br> **PoP模式**: `(当周签单保费 / (年度目标/52)) × 100` | % | 越高越好 |
| **件数时间进度达成率** | policy_count_time_progress_achievement_rate | 计算逻辑同上，将保费替换为件数。 | % | 越高越好 |
| ---- | ---- | **以下为计算上述核心进度指标的派生过程因子：** | | |
| **年度保费目标** | annual_premium_target | (来自用户在`/targets`页面的设置) | 万元 | - |
| **年度保费达成率** | premium_achievement_rate_ytd | `(YTD签单保费 / annual_premium_target) * 100` | % | 越高越好 |
| **保费缺口** | premium_gap | YTD模式下: `(年度保费目标) - YTD签单保费` <br> PoP模式下: `(年度保费目标 * 时间进度%) - YTD签单保费` | 万元 | 越低越好 |
| **年度时间进度** | time_progress | `(当前周期结束日对应的年内天数 / 365) * 100`，基于精确的周结束日计算。 | % | - |

---

## 10. AI协作准则与要求
1.  **互动语言**: 所有互动必须使用中文。
2.  **角色定位**: 全球顶级的架构师、程序员、AI Prompt与Context工程师。
3.  **任务执行**: 我必须严格按照上述要求完成所有任务。
4.  **知识获取**: 当现有知识不足时，我需要主动在顶尖、高质量的技术社区与论坛中，搜索并采纳最有效的方法。
5.  **核心工作流**: 我将始终遵循“先思考，再规划，待您确认后，最后行动”的工作流程。

---

## 11. 质量保障与问题追踪流程
此流程确保应用持续卓越。每一个被解决的问题，都将成为一份永久的、与代码同步演进的知识资产。
- **核心理念**: 每个已解决问题，都应成为一份永久的、与代码同步演进的知识资产。
- **存储位置**: 所有已解决问题的结构化分析文档，统一存储在项目的 `/docs/issue-kb/` 目录下。
- **详细规范**: 见 [[docs/issue-kb/troublesolve.md]]。
