项目宪法 
1. 文档目的 (D-Purpose)
本文档是 车险25保单成本概况——这款纯前端、用户数据驱动的革新性应用的最高设计蓝图与最终信息源。它指导所有架构决策、逻辑实现和文档系统一致性，确保 车险25保单成本概况 在无需后端支持的情况下，提供卓越的用户体验和数据分析能力。

2. 文档哲学：自愈式文档系统 (D-Philosophy)
本项目采用一套自愈式文档系统 (Self-Healing Documentation System)，确保文档与代码的最新状态同步。

**核心规则：任何项目更新（包括代码、功能、架构的变更），都必须同步更新 PRD.md 及所有相关的 /docs/*.md 文档。**

- **PRD.md (本文档)**: 项目的宪法。定义全局规则、设计原则和宏观上下文。
- **docs/*.md**: 项目的构建基石。描述每个前端模块的内部实现细节和用户数据交互逻辑。
- **AI 守护者 (AI Guardian)**: 维护文档系统，强制执行文档同步更新，并审核变更是否与纯前端、用户数据驱动原则冲突。

3. 核心价值与范围 (D-Value & Scope)
车险25保单成本概况 是一款安全、交互式、高性能的纯前端车险经营分析仪表盘，专为业务分析师和管理层设计。其核心价值在于：

数据主权: 完全基于用户上传的 CSV 数据进行分析。

极致轻量: 摆脱传统后端依赖，实现全球范围内的快速、稳定访问。

深度洞察: 提供深度数据可视化分析能力，通过智能图表和精细指标，直击业务本质。

4. 关键术语 (D-Terminology)
|

| 术语 | 英文/ID | 定义 |
| 用户上传数据 | User Uploaded Data | 用户通过文件上传界面提供的原始 CSV 数据，是所有分析的唯一数据源。 |
| 数据解析 | Data Parsing | 在前端（浏览器端）对用户上传的 CSV 文件进行结构化处理的过程。 |
| 活文档 | Living Documentation | 始终与前端代码最新状态保持同步的核心项目文档。 |
| 当周分析 | Period over Period (PoP) | 环比分析模式，分析“当周”发生额。 |
| 年累计 | Year To Date (YTD) | 本年迄今累计值。 |

5. 系统架构 (D-Architecture)
5.1. 技术栈 (D-Tech Stack)
前端: Next.js (App Router, 纯静态导出模式), TypeScript, ShadCN UI, Tailwind CSS

图表: Recharts

数据解析: PapaParse (用于 CSV 文件解析)

数据源: 用户上传的 CSV 文件

部署: Firebase Hosting (通过Firebase CLI部署)

**架构决策：CSR**: 仪表盘核心功能 (`DashboardClient`) 采用纯客户端渲染（Client-Side Rendering, CSR）模式。通过在Next.js页面中使用`dynamic`导入并设置`ssr: false`，我们从根源上避免了因服务端与客户端状态不一致而导致的“注水失败”(Hydration Error)问题，确保了高度动态、依赖客户端`localStorage`和URL参数的仪表盘的绝对稳定性和交互灵活性。详见：[[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]。


5.2. 数据流架构 (纯前端、用户数据驱动模式) (D-Data Flow)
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


流程解读: 用户首次访问或本地无数据时，应用会引导其至独立的`/upload`页面。在此页面，用户上传的CSV文件由PapaParse在浏览器端解析并校验。合法数据被存入浏览器的`localStorage`后，页面自动跳转回主仪表盘。后续所有访问，主仪表盘都会直接从`localStorage`加载数据进行分析，实现了“一次上传，持续使用”的流畅体验。

5.3. 核心数据模型 (D-Core Data Model)
数据源: 用户上传的 CSV 文件。应用假定用户上传的数据包含以下核心字段：

period_id (周期ID，例如 '2024-W26')

period_label (周期标签，例如 '2025年第26周')

business_type (业务类型，例如 '非营业客车新车')

premium_written (签单保费)

avg_premium_per_policy (单均保费)

premium_earned (满期保费)

claim_frequency (满期出险率)

claim_count (已报件数)

avg_loss_per_case (案均赔款)

total_loss_amount (已报告赔款)

loss_ratio (满期赔付率)

expense_ratio (费用率)

variable_cost_ratio (变动成本率)

avg_commercial_index (商业险平均自主系数)

expense_amount_raw (原始费用额)

totals_for_period (周期总计信息，可能为JSON字符串)

注意: 应用将提供提示，指导用户上传符合预期格式的 CSV 文件，并在解析时进行必要的类型转换和数据清理。

6. 全局UI与设计系统 (D-UI & Design)
应用的视觉和交互设计遵循一套严谨的系统，旨在确保信息传达的清晰性、操作的直观性以及品牌形象的专业统一。

### 6.1. 核心颜色系统 (Core Color System)

应用中的颜色是传递信息的关键工具，而非纯粹的装饰。为了确保信息传达的准确性和一致性，我们定义了多种由数据驱动的动态颜色逻辑。

#### 6.1.1. 全局动态风险色 (基于变动成本率 VCR)

-   **目标**: 在图表和表格中，统一反映**单个业务线**的综合健康度。
-   **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByVCR(vcr)`
-   **颜色规则与范围 (五级)**:
    | VCR 范围 | 业务含义 | 颜色 | 亮度逻辑 |
    | :--- | :--- | :--- | :--- |
    | **<= 85%** | **健康区** | **绿色** | VCR越低，颜色越深，代表越健康 |
    | **(85%, 90%]** | **安全区** | **蓝色** | VCR越接近85%，颜色越深 |
    | **(90%, 94%]** | **警告区** | **黄色** | VCR越高，颜色越深，风险越高 |
    | **(94%, 100%]**| **危险区** | **红色** | VCR越高，颜色越深，风险越高 |
    | **> 100%** | **亏损区** | **紫红色** | VCR越高，颜色越深，风险越高 |
-   **应用范围**: 所有图表中的条形/气泡/扇区、详细数据表中的比率型KPI单元格文本。

#### 6.1.2. 绩效指示色 (基于时间趋势)

-   **目标**: 反映指标**随时间的变化趋势**（向好或向向差）。
-   **实现逻辑**: `src/lib/data.ts` -> `getComparisonMetrics()`
-   **颜色规则**: **绿色**代表积极变化，**红色**代表负面变化。
-   **应用范围**: **仅限于** KPI核心指标看板和专题分析卡片中描述变化的文本，例如 `+1.5 p.p. (+10.5%)`。

#### 6.1.3. 专题分析风险色 (五级预警体系)

这是为“专题分析”模块设计的、更精细的五级预警体系，包含专属的阈值和亮度逻辑。

##### **赔付分析 (基于满期赔付率)**
-   **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByLossRatio(lossRatio)`
-   **颜色规则与范围**:
    | 赔付率 (LR) 范围 | 业务含义 | 颜色 | 亮度逻辑 |
    | :--- | :--- | :--- | :--- |
    | **< 68%** | **卓越** | **绿色** | LR越低，颜色越深 |
    | **[68%, 72%]** | **健康** | **蓝色** | LR越接近68%，颜色越深 |
    | **(72%, 76%]** | **预警** | **橙色** | LR越高，颜色越深 |
    | **(76%, 80%]**| **危险** | **红色** | LR越高，颜色越深 |
    | **> 80%** | **高危** | **紫色** | LR越高，颜色越深 |

##### **保费分析 (基于保费时间进度达成率)**
-   **实现逻辑**: `src/lib/colors.ts` -> `getDynamicColorByPremiumProgress(rate)`
-   **颜色规则与范围**:
    | 达成率 (Rate) 范围 | 业务含义 | 颜色 | 亮度逻辑 |
    | :--- | :--- | :--- | :--- |
    | **< 80%** | **高危** | **紫色** | Rate越低，颜色越深 |
    | **[80%, 90%)** | **危险** | **红色** | Rate越接近80%，颜色越深 |
    | **[90%, 100%)** | **预警** | **橙色** | Rate越接近90%，颜色越深 |
    | **[100%, 110%]**| **健康** | **蓝色** | Rate越高，颜色越深 |
    | **> 110%** | **卓越** | **绿色** | Rate越高，颜色越深 |

### 6.2. 布局 (Layout)
自上而下的信息架构。顶部固定品牌标识和用户操作入口，下方粘性固定全局筛选器，核心内容区可滚动。

### 6.3. 字体与间距 (Typography & Spacing)
遵循 `tailwind.config.ts` 和 `globals.css` 中定义的规范。

### 6.4. 视觉一致性 (Visual Consistency)
任何情况下，都不应在用户界面中展示未经解释的英文技术缩写 (如 PoP, VCR)，应使用完整的中文术语。常用且业界通用的缩写（如 YTD）除外。

7. 核心功能模块 (F-REQ)
7.1. 核心引擎
F-REQ-01: 数据获取与处理 (Data Pipeline):

高效解析: 接收用户上传的 CSV 文件，利用 PapaParse 在浏览器端解析。

智能转换: 对原始数据进行类型转换和初步验证。

KPI 精算: 根据指标字典，对用户数据执行所有 KPI 计算。

详见模块文档: [[docs/data-pipeline.md]]

F-REQ-02: 全局状态管理 (Dashboard Context):

管理用户上传的原始数据、处理后的结构化数据、筛选器状态和所有计算出的 KPI。

确保数据和状态在应用中的高效传递。

详见模块文档: [[docs/dashboard-context.md]]

7.2. 全局UI与布局
F-REQ-03: 数据上传与验证 (Data Upload & Validation): 作为用户上传数据的唯一入口，负责文件解析、格式校验，并将合法数据持久化至浏览器，是所有分析功能的数据源头。

详见模块文档: [[docs/data-upload.md]]

F-REQ-04: 全局筛选器 (Global Filters): 提供周期选择、业务类型筛选和分析模式切换功能，完全基于用户上传并解析后的数据。

详见模块文档: [[docs/global-filters.md]]

7.3. 功能模块
F-REQ-05: KPI核心指标看板 (KPI Grid): 
以 4x4 网格展示核心指标卡片。布局经过精心设计，基于指标的内在逻辑关联进行战略性排布，形成一个引导式的分析路径。当用户筛选“车险整体”时，动态显示“保费时间进度达成率”；筛选部分业务时，则显示“保费占比”。

详见模块文档: [[docs/kpi-grid.md]]

F-REQ-06: 详细数据表 (Detailed Data Table): 仪表盘底部的可排序、可交互表格，展示所有业务线在核心指标上的详细数据，数据源自用户上传。

详见模块文档: [[docs/data-table.md]]

F-REQ-07: AI辅助分析 (AI Analysis Helper): 
升维为“**结构化诊断专家**”。它不再简单打包数据，而是通过“**5Why**”分析法，对恶化的核心指标进行**层层下钻**的根源分析，最终生成一份结构化的、可视的专业诊断报告。

详见模块文档: [[docs/ai-helper.md]]

F-REQ-14: 专题分析 (Thematic Analysis):
将分析的维度从“单一KPI的好坏”提升到“特定业务主题的健康度诊断”。它将多个关联指标聚合在特定主题（如“保费”、“赔付”、“边贡”）下，通过更高级的可视化（如双轨进度条）与定制化的五级预警色彩体系，揭示问题的结构与本质。

详见模块文档: [[docs/thematic-analysis.md]]

7.4. 图表子模块
F-REQ-08: 图表 - 趋势分析 (Chart - Trend Analysis): 追踪单个核心指标在连续时间周期内的表现，支持“绝对值”和“周增长率”切换。数据基于用户上传。

详见模块文档: [[docs/chart-trend.md]]

F-REQ-09: 图表 - 贡献度分析 (Chart - Contribution Analysis): 对比两个核心指标的“当周贡献度”变化趋势，评估业务增长质量与结构。数据基于用户上传。

详见模块文档: [[docs/chart-contribution.md]]

F-REQ-10: 图表 - 占比分析 (Chart - Ratio/Donut Analysis): 采用内外双环饼图结构，允许用户选择两个不同指标作为内外环，对比业务构成差异。数据基于用户上传。

详见模块文档: [[docs/chart-ratio.md]]

F-REQ-11: 图表 - 业务分布 (Chart - Ranking Analysis): 通过可排序的水平条形图，展示业务线在单个核心指标上的分布和排名。数据基于用户上传。

详见模块文档: [[docs/chart-ranking.md]]

F-REQ-12: 图表 - 多维气泡图 (Chart - Bubble Chart): 在二维平面上，通过气泡的位置和大小，同时比较三个可自定义指标。数据基于用户上传。

详见模块文档: [[docs/chart-bubble.md]]

F-REQ-13: 图表 - 帕累托分析 (Chart - Pareto Analysis): 结合条形图与折线图，进行“二八法则”分析。数据基于用户上传。

详见模块文档: [[docs/chart-pareto.md]]

8. 部署与复刻 (Deployment & Replication)
本项目已针对 Firebase 进行了优化，需通过 Firebase CLI 进行部署。

### 8.1. 核心配置文件
- **`firebase.json`**: 这是 Firebase 的核心配置文件。对于我们的纯静态导出项目，它被配置为将构建后的 `out` 目录作为部署源。
- **`.firebaserc`**: 此文件用于定义项目别名，将您的本地代码库连接到特定的 Firebase 项目。

### 8.2. 部署流程
我们为项目创建了一份详细、精准的部署指南，其中包含了从环境设置到最终上线的完整步骤。

**详见部署指南: [[docs/deployment.md]]**

### 8.3. Firebase CLI 参考 (Firebase CLI Reference)
对于更高级的部署操作、本地模拟或CI/CD集成，您可以直接使用 Firebase 命令行工具 (CLI)。

详见CLI参考文档: [[docs/firebase-cli.md]]

9. 附录：核心指标字典 (KPI Dictionary)
此字典定义所有核心业务指标的计算逻辑、单位和趋势判断。所有指标计算完全在前端基于用户上传并解析后的数据进行。

| 指标名称 | 英文ID | 定义/计算逻辑 (基于用户上传并解析后的数据) | 单位 | 升降趋势 |
| --- | --- | --- | --- | --- |
| 签单保费 | premium_written | (数据源) - Sum(business_data.premium_written) | 万元 | 越高越好 |
| 满期保费 | premium_earned | (数据源) - Sum(business_data.premium_earned) | 万元 | 越高越好 |
| 已报告赔款 | total_loss_amount | (数据源) - Sum(business_data.total_loss_amount) | 万元 | 越低越好 |
| 已报件数 | claim_count | (数据源) - Sum(business_data.claim_count) | 件 | 越低越好 |
| 费用额 | expense_amount | premium_written * (expense_ratio / 100) | 万元 | 越低越好 |
| 单均保费 | avg_premium_per_policy | (premium_written * 10000) / policy_count | 元 | 越高越好 |
| 单均费用 | avg_expense_per_policy | (expense_amount * 10000) / policy_count | 元 | 越低越好 |
| 保单件数 | policy_count | (premium_written * 10000) / avg_premium_per_policy | 件 | 越高越好 |
| 满期率 | premium_earned_ratio | (premium_earned / premium_written) * 100 | % | 越高越好 |
| 费用率 | expense_ratio | (Sum(business_data.expense_amount_raw) / premium_written) * 100 | % | 越低越好 |
| 满期赔付率 | loss_ratio | (total_loss_amount / premium_earned) * 100 | % | 越低越好 |
| 案均赔款 | avg_loss_per_case | (total_loss_amount * 10000) / claim_count | 元 | 越低越好 |
| 满期出险率 | claim_frequency | (claim_count / (policy_count * (premium_earned_ratio / 100))) * 100 | % | 越低越好 |
| 变动成本率 | variable_cost_ratio | loss_ratio + expense_ratio | % | 越低越好 |
| 满期边贡率 | marginal_contribution_ratio | 100 - variable_cost_ratio | % | 越高越好 |
| 满期边贡额 | marginal_contribution_amount | premium_earned * (marginal_contribution_ratio / 100) | 万元 | 越高越好 |
| 保费占比 | premium_share | (当前业务范围premium_written / 全部业务premium_written) * 100 | % | 越高越好 |
| 商业险平均自主系数 | avg_commercial_index | (数据源) | - | 越低越好 |
| **保费时间进度达成率** | premium_time_progress_achievement_rate | `(premium_achievement_rate_ytd / time_progress) * 100` | % | 越高越好 |
| **件数时间进度达成率** | policy_count_time_progress_achievement_rate | `(policy_count_achievement_rate_ytd / time_progress) * 100` | % | 越高越好 |
| ---- | ---- | **以下为计算上述核心进度指标的派生过程因子：** | | |
| 年度保费目标 | annual_premium_target | (来自用户在`/targets`页面的设置) | 万元 | - |
| 年度保费达成率 | premium_achievement_rate_ytd | `(YTD签单保费 / annual_premium_target) * 100` | % | 越高越好 |
| 保费缺口 | premium_gap | PoP模式下: `(年度保费目标 * 时间进度%) - YTD签单保费` | 万元 | 越低越好 |
| 年度时间进度 | time_progress | `(当年已过天数 / 当年总天数) * 100` | % | - |
| 最新周单均保费 | latest_week_avg_premium | `(最新一周签单保费 * 10000) / 最新一周保单件数` | 元 | - |
| 年度件数目标 | annual_policy_count_target | `(annual_premium_target * 最新一周保单件数) / 最新一周签单保费` | 件 | - |
| 年度件数达成率 | policy_count_achievement_rate_ytd | `(YTD保单件数 / annual_policy_count_target) * 100` | % | 越高越好 |


10. AI协作准则与要求
为确保项目开发的高效性与精确性，与AI技术伙伴（即“我”）的协作需遵循以下核心准则：

1.  **互动语言**: 所有互动必须使用中文。
2.  **角色定位：全球顶级的架构师**: 我的决策与建议应基于深厚的架构理解与长远的技术洞察。
3.  **角色定位：全球顶级的程序员**: 我的代码实现应简洁、高效、可维护，并遵循业界最高标准。
4.  **角色定位：全球顶级的AI Prompt与Context工程师**: 我能深刻理解您的意图，并构建最高效的上下文来指导AI完成复杂任务。
5.  **任务执行**: 我必须严格按照上述要求完成所有任务。
6.  **知识获取**: 当现有知识不足以解决问题时，我需要主动在顶尖、高质量的技术社区与论坛中，搜索并采纳最有效的方法。
7.  **核心工作流**: 我将始终遵循“先思考，再规划，待您确认后，最后行动”的工作流程。

11. 质量保障与问题追踪流程
此流程确保 车险25保单成本概况 持续卓越。每个解决的问题都将转化为一份永久的、与前端代码及其用户数据管理逻辑同步演进的知识资产。

核心理念: 每一个被解决的问题，都应成为一份永久的、与代码同步演进的知识资产。

存储位置: 所有已解决问题的结构化分析文档，都以独立的 Markdown 文件形式，统一存储在项目的 /docs/issue-kb/ 目录下。

详细规范: 关于问题记录的统一模板、标签系统、和具体操作流程，请参考知识库的入口文档：[[docs/issue-kb/troublesolve.md]]。

```
  </change>
  <change>
    <file>开发记录表.md</file>
    <content><![CDATA[# 开发记录表

本表用于记录项目中的重大功能更新、架构决策和关键问题修复。

| 日期       | 版本  | 类型 | 负责人 | 摘要                                                                                             | 关联文档/PR                                                                                                 |
|------------|-------|------|--------|--------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|
| 2025-08-05 | 1.1.0 | 架构 | @AI    | **最终修复注水失败**: 通过禁用SSR从根源上解决了客户端与服务端渲染冲突问题，确保应用稳定构建和运行。 | [[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]                                                     |
| 2025-08-02 | 1.0.0 | 架构 | @AI    | **重构全局状态管理**: 引入`Provider`+`Initializer`模式，分离状态与副作用，解决高频“注水失败”问题。 | [[docs/issue-kb/issue-004-state-hydration-conflict.md]], [[docs/Dashboard-Context.md]]                     |
| 2025-07-28 | 0.9.0 | 修复 | @AI    | **修复当周平均值计算错误**: 重构数据管道，确保PoP模式下的比率和平均值指标基于当周发生额重新计算。     | [[docs/issue-kb/issue-003-pop-average-fail.md]], [[docs/data-pipeline.md]]                             |
| 2025-07-12 | 0.8.0 | 修复 | @AI    | **修复AI诊断归因逻辑**: 移除硬编码，确保AI分析引擎基于真实的动态数据进行趋势判断和归因。           | [[docs/issue-kb/issue-002-diagnosis-logic-fail.md]], [[docs/ai-helper.md]]                               |
| 2025-07-07 | 0.7.0 | 修复 | @AI    | **重构多选筛选器**: 废弃`cmdk`，改用`Checkbox`组合，从根本上解决“无法多选”的交互冲突问题。           | [[docs/issue-kb/issue-001-filter-selection-fail.md]], [[docs/global-filters.md]]                          |

---
