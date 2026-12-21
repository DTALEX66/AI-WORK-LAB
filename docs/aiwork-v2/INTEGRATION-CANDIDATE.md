# AIWORK V2 当前集成候选（2026-12-21）

本分支将 [V2 原型与能力映射](README.md) 与正式 [工作台](../../apps/workbench/) 及 [后端](../../backend/)放在同一树。项目定位与边界以 [PROJECT_CURRENT](../../PROJECT_CURRENT.md) 与 [INTEGRATION_POLICY](../../INTEGRATION_POLICY.md) 为准。专业执行留给外部软件；不把 AAOS 的人机双向学习功能迁入。

- 来源：`5771ac0884c833efa71f7bf9dd23a1a470293889`，37 路径累计候选加 V10 授权测试夹具纠正，本说明不改变运行代码。
- 已验证：Vite 6.4.6 实际重建与 Git 产物 SHA-256 `8bc3e0162e0c60f91266aa1c0e269a41f0079b23b3372c75782fece27e95582d` 相符。V07/V12/V33 筛选回归 54/54；纠正 V10 合成授权的作用域后，V10/V33 联跑 17/17，生产授权门禁未放宽。
- 尚未放行：V2 候选全套回归、正式主线验收、Windows 与真实外部宿主。不要创建正式 Release。未接入的能力仍按原能力对照与实际 API 证据区分。
- 历史分支和标签见 [历史索引](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/README.md)。不得把历史索引分支并进 main。
