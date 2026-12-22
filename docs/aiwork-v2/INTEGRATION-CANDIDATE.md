# AIWORK V2 当前集成候选（2026-12-21）

本分支将 [V2 原型与能力映射](README.md) 与正式 [工作台](../../apps/workbench/) 及 [后端](../../backend/)放在同一树。项目定位与边界以 [PROJECT_CURRENT](../../PROJECT_CURRENT.md) 与 [INTEGRATION_POLICY](../../INTEGRATION_POLICY.md) 为准。专业执行留给外部软件；不把 AAOS 的人机双向学习功能迁入。

- **当前构建身份**：核对本次检出的真实 HEAD，并用 [正式产物登记](../../config/rebuilt-artifacts.json) 中 `apps/workbench/build/main.js` 的 `expected_sha256` 核验构建字节。不要用本页的历史读数判定当前构建。
- **已验证范围**：[第一批安装与浏览器证据](../acceptance/20261221/BATCH-1-EVIDENCE.md#5-设计新建控件在视口外与-drawer-遮挡本轮改动)记录该次 Windows 隔离安装、工作台浏览器路径与覆盖边界；[§10 本批上传](../acceptance/20261221/BATCH-1-EVIDENCE.md#10-本批上传已完成)是该批推送及读回结果，§§7–8 是提交前记录，不代表上传仍未完成。
- **尚未放行**：该批 Windows 局部验证不等于全量回归、正式主线验收或真实外部宿主验收。不要创建正式 Release。未接入的能力仍按原能力对照与实际 API 证据区分。
- **历史沿革（不作为现行产物校验）**：V2 交接基线 `5771ac0884c833efa71f7bf9dd23a1a470293889`；后续累计候选在 37 个路径上推进，并修正 V10 合成授权夹具的作用域。该旧候选曾以 Vite 6.4.6 重建并核对 SHA-256 `8bc3e0162e0c60f91266aa1c0e269a41f0079b23b3372c75782fece27e95582d`；V07/V12/V33 筛选回归 54/54，修正后 V10/V33 联跑 17/17，未放宽生产授权门禁。
- 历史分支和标签见 [历史索引](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/README.md)。不得把历史索引分支并进 main。

## 2026-12-22 独立桌面参考与工程验证增量

新桌面交互原型已单列为 [V3 桌面参考](../aiwork-v3-desktop-reference/REFERENCE-STATUS.md)。这是完整可离线打开的合成演示，不覆盖 V2 正式工程，不将模拟状态、浏览器存储、外部工具、知识授权或审稿视作实际业务执行。原型源码、必要样片、25 张原演示截图与三份原浏览器结果有清单摘要；运行日志、用户资料与凭据不入仓。

本轮实际工程变更：终态任务禁止错误返工、结果版本与专业验收绑定、固定原件字节/MIME 校验、跨进程恢复、资源与撤权回归；安装来源仅在 AIWORK 自己的 wheel RECORD 能证明实际导入文件大小与摘要时认定 packaged。原来 5 个安装来源反例失败，修复后全部通过；相关真实 Windows source 测试 23 项通过。Vite 6.4.6 / TypeScript 5.6.3 两次重建同摘要。安装态、正式治理、真人/专业宿主与最终发布另行验收，不能以旧候选回执自动放行。当前仍为独立候选，集成分支同步须重新走版本化出站门禁。
