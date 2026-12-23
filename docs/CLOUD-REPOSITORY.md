# AIWORK 云端仓库治理

[稳定主线](https://github.com/DTALEX66/AI-WORK-LAB/tree/main) · [现行集成](https://github.com/DTALEX66/AI-WORK-LAB/tree/integration/aiwork-current) · [历史归档](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/README.md)

本页规定仓库导航和引用职责，不另立产品定位或验收状态。

| 引用 | 用途 | 不等于 |
| --- | --- | --- |
| `main` | 稳定基线，只接收获准且精确候选通过复验的改动 | 当前未验收的 V2 候选 |
| `integration/aiwork-current` | 唯一长期现行前后端集成，独立本地工作树并行 | Release 或真实宿主通过 |
| `archive/aiwork-history` | 旧分支提交、标签对象的可恢复索引 | 生产源码线；严禁合到 main |

- 日常接续看[当前状态](../PROJECT_CURRENT.md)和[现行集成候选](aiwork-v2/INTEGRATION-CANDIDATE.md)。借助 `git ls-remote --heads origin` 核实当前分支，不复用旧分支或写死的 SHA。
- 历史原件读[引用清单](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/refs.json)或[标签对象](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/tag-objects.json)，不要复制到现行 docs/history 形成第二份索引。清理前核对原对象可达、远端未变化和外部引用。
- `history-archive`、`integration-current` 是已建立的非发布带注检查点，不代替正式版本标签或全量验收。公开发布必须另行授权。不提交原始日志、真库、令牌、缓存和私有路径。

2026-11-03 冻结审计原件见[历史归档精确提交](https://github.com/DTALEX66/AI-WORK-LAB/tree/d162dba5951a9b567062127f6acc6f6cf9110558/docs/audits-20261103-cloud-audit)；23文件 Git blob 与集成基线逐项一致，仅退役现行副本，不清理既有历史对象。

## 合入或发布前

按[贡献流程](../CONTRIBUTING.md)核对同一候选的构建字节、已跟踪产物、安装包、全量回归与权限边界。[历史审计状态](AUDIT-STATE.json)仅对应原候选，不能替当前集成放行。在实机、真实宿主、人工签收缺失时保持分别待验。
