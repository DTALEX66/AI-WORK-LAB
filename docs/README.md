# AI-WORK-LAB 文档索引

[云端仓库治理](CLOUD-REPOSITORY.md) · [V2 当前候选](aiwork-v2/INTEGRATION-CANDIDATE.md)。历史归档通过治理入口进入，不复制到本分支。

回到[当前状态](../PROJECT_CURRENT.md) · [启动工作台](../README.md#打开任务交接工作台) · [复验步骤](../CONTRIBUTING.md#新检出复验)

## 当前登记

| 要查什么 | 从哪里查 |
|---|---|
| 接口与实际调用 | [接口核对](../migration/api-contract-check.json) · [端点登记](../migration/route-surface.csv) |
| 需求与界面去向 | [需求追溯](../migration/requirement-traceability.csv) · [界面入口](../migration/ui-entry-disposition.csv) |
| 验收与延期 | [任务验收](../migration/task-acceptance.csv) · [延期项](../migration/deferral-register.json) |
| 已测版本与历史结论 | [受测版本](AUDIT-STATE.json) · [审计记录](CODEX-AUDIT-ENTRY.md) · [审计项对账](../migration/audit-item-closure.csv) |

## 2026-10-29 验收基线

这些原件由登记脚本或测试读取。保留原文和行号，日期表示来源版本，不表示当前进度。

- [需求确认](acceptance/20261029/00_阅读顺序与需求确认.txt) · [独立审计条款](acceptance/20261029/03_CODEX_独立审计提示词.txt)
- [界面映射](acceptance/20261029/04_原界面入口映射.csv) · [能力分期](acceptance/20261029/05_能力族分期.csv) · [需求清单](acceptance/20261029/11_需求追溯.csv)
- [前后端约定](acceptance/20261029/08_前后端交接约定.json) · [任务验收定义](acceptance/20261029/09_任务分期与验收.json)

## 历史交接

2026-11-03 云端审计的冻结历史包（23份）由[可恢复历史归档原件](https://github.com/DTALEX66/AI-WORK-LAB/tree/d162dba5951a9b567062127f6acc6f6cf9110558/docs/audits-20261103-cloud-audit)提供；现行源码不重复携带，原审计引用保留当时的路径。

[STITCH 设计提示词](archived-handoff-20261029/01_STITCH_完整前端提示词.txt)和 [ZCODE 后端提示词](archived-handoff-20261029/02_ZCODE_本地后端闭环提示词.txt)仅供追溯。旧阅读说明与历史审计记录中的相对位置按当时目录书写，查原件请用本页链接。授权与执行边界以[项目策略](../INTEGRATION_POLICY.md)和当前用户指示为准。
