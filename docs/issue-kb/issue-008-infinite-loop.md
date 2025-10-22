# 开发记录表

本表用于记录项目中的重大功能更新、架构决策和关键问题修复。

| 日期       | 版本  | 类型 | 负责人 | 摘要                                                                                             | 关联文档/PR                                                                                                 |
|:-----------|:------|:-----|:-------|:-------------------------------------------------------------------------------------------------|:------------------------------------------------------------------------------------------------------------|
| 2025-08-06 | 1.1.1 | 修复 | @AI    | **修复数据聚合NaN崩溃**: 通过在`aggregateRawData`中完整初始化并正确计算加权平均，根除了`NaN`值污染问题。 | [[docs/issue-kb/issue-006-nan-propagation-crash.md]]                                                        |
| 2025-08-05 | 1.1.0 | 架构 | @AI    | **最终修复注水失败**: 通过禁用SSR从根源上解决了客户端与服务端渲染冲突问题，确保应用稳定构建和运行。 | [[docs/issue-kb/issue-005-ssr-hydration-root-cause.md]]                                                     |
| 2025-08-02 | 1.0.0 | 架构 | @AI    | **重构全局状态管理**: 引入`Provider`+`Initializer`模式，分离状态与副作用，解决高频“注水失败”问题。 | [[docs/issue-kb/issue-004-state-hydration-conflict.md]], [[docs/Dashboard-Context.md]]                     |
| 2025-07-28 | 0.9.0 | 修复 | @AI    | **修复当周平均值计算错误**: 重构数据管道，确保PoP模式下的比率和平均值指标基于当周发生额重新计算。     | [[docs/issue-kb/issue-003-pop-average-fail.md]], [[docs/data-pipeline.md]]                             |
| 2025-07-12 | 0.8.0 | 修复 | @AI    | **修复AI诊断归因逻辑**: 移除硬编码，确保AI分析引擎基于真实的动态数据进行趋势判断和归因。           | [[docs/issue-kb/issue-002-diagnosis-logic-fail.md]], [[docs/ai-helper.md]]                               |
| 2025-07-07 | 0.7.0 | 修复 | @AI    | **重构多选筛选器**: 废弃`cmdk`，改用`Checkbox`组合，从根本上解决“无法多选”的交互冲突问题。           | [[docs/issue-kb/issue-001-filter-selection-fail.md]], [[docs/global-filters.md]]                          |

---