# AGENTS.md — AIWORKLAB / AI-WORK-LAB 项目级执行规则

本文件只管**融合后的这一个项目**。它不覆盖用户级通用核心
（Qoder 用户配置目录里那份 `agents.md` 的 UNIVERSAL_AGENT_CORE），也不覆盖
[INTEGRATION_POLICY.md](INTEGRATION_POLICY.md) 里的执行边界；它负责的是：先读什么、
在哪更新、什么已经不再是现行规则。

## 0. 项目身份（不要重新推导这件事）

AIWORKLAB / AI-WORK-LAB 是独立的融合项目。开发、运行、索引与验收从本项目入口进入。旧仓记录集中在本项目的审计历史中。

## 1. 必读顺序（按序号读，不要跳）

1. [PROJECT_CURRENT.md](PROJECT_CURRENT.md) — 根入口（顶层权威只有那一份）：现在成立什么、还差什么、下一步。
2. [INTEGRATION_POLICY.md](INTEGRATION_POLICY.md) — 执行边界与授权沿革（含 §6 的首次上传放行）。 实施方法须沿[成熟开源方案优先与自研例外](INTEGRATION_POLICY.md#owner-reuse-first-20261225)：已有成熟合法可用方案优先，剩余缺口才自研；本轮不恢复开发。
3. [新检出复验](CONTRIBUTING.md#新检出复验) — 当前环境要跑的检查；[历史审计记录](docs/CODEX-AUDIT-ENTRY.md) — 逐轮实测与**收回记录**，旧流程只用于追溯。
4. [docs/AUDIT-STATE.json](docs/AUDIT-STATE.json) — 已绑定的受测提交和历史审计、上传观察（机器可读）。不是当前分支或当前授权；将受测提交与本次 `git rev-parse HEAD` 对照。
5. 与任务相关的**现行寄存器**（唯一维护位置见 §3），不要凭记忆报数字。
6. 验收与追溯生成器使用本仓 `docs/acceptance/20261029/` 中保留的基线定义。历史查证从上述审计入口进入。

任何旧任务包、旧报告、旧提示词、上一次会话的结论、分支名和提交数，**都不是 Authority**；
它们和寄存器冲突时，一律以寄存器为准。

## 2. 开工前确认（每次）

```bash
git rev-parse HEAD              # 当前真实 SHA 自己读，别抄文档里的数字
git status --porcelain=v1       # 保护已有改动；发现别人的未提交内容先弄清再动
python -B -X utf8 scripts/check_project_current.py --check
```

使用当前环境中的 Python 3.11+。新检出不包含虚拟环境；本机 Windows 已创建虚拟环境时，可显式改用 `.venv/Scripts/python.exe`，不假设 `python` 在 PATH。

## 3. 更新责任：一个内容只有一个维护位置

项目定位、能力、迁移去向、实现或验收状态**发生变化**时，必须同步更新下表对应的位置，
并且**只**更新那一处；其他文件改为链接或引用，不复制第二份状态。

| 内容 | 唯一维护位置 | 其他文件 |
|---|---|---|
| 项目身份与当前结论 | `PROJECT_CURRENT.md` | 引用 |
| 能力族与验证状态 | `migration/capability-family-register.csv`（由 `scripts/build_requirement_traceability.py` 生成）。列的解析根不同：`拟模块边界` 是从来源任务表逐字带来的**计划边界**，不是本仓磁盘路径；要在磁盘上找实现，看 `当前实现位置` 与 `验证证据` 两列 | 链接 |
| 验收子句逐条结论 | `migration/task-acceptance.csv`（`scripts/build_task_acceptance_register.py`） | 链接 |
| 项目内复制去向及摘要 | `migration/copies.json` | 链接 |
| 阻断与延期 | `config/blocker-register.json`（`scripts/build_blocker_register.py`）、`migration/deferral-register.json` | 链接 |
| 端点面实测 | `migration/route-surface.csv`（`scripts/probe_full_surface.py`） | 链接 |
| 审计项闭环与逐轮实测 | `docs/CODEX-AUDIT-ENTRY.md`（追加小节，**不改写历史**） | 追加 |
| 执行边界与授权 | `INTEGRATION_POLICY.md`（定点放行，不整份重写） | 追加 |

规则：

- **登记必须有人认领。** `migration/`、`config/` 下每个被跟踪的登记，要么被某个脚本读写，要么在 `PROJECT_CURRENT.md` §四 里声明它的角色与后继；两者都没有即 `REGISTER_UNDECLARED` 红。退役不删字节：在原文件里加一段具名状态（谁取代、实测缺口多大、哪些字段已失效），历史读数不改写，现行真值只在一个地方维护。
- **数字不手抄。** 登记表由生成器现算；改完内容就重跑对应 `scripts/build_*.py`，
  再用它的 `--check`（比较模式，只写不比对的那台除外：`build_requirement_traceability.py` 无 `--check`，
  由 `tests/unified/test_v16_traceability.py` 守）。
- **状态与验证分开。** 「实现未验证」「待迁移」「等价替代」「重复合并」「明确废弃」「未来能力」
  「冲突待裁决」是不同结论，不许合并成"已完成"。文档登记和延期不是能力交付。
- **PARTIAL 必须写明缺什么**，不能只标 PARTIAL。
- **不许用 mock、合成回执或模型自报补成"全通过"**；真实宿主往返、模型推理、真人专业签字
  按 `NOT_RUN/BLOCKED/DEFERRED` 如实记录。
- **顶层入口改动后要过防漂移检查**：`scripts/check_project_current.py --check` 必须 rc=0。
  数字段由同一支脚本的 `--write-block` 现算写回（读数没变时报 `UNCHANGED` 且不动字节），不靠人肉维护。
  这段标记之间的内容不要手写：手写数字正是下一轮要重新发现一遍的成本来源。

## 4. 验证要求（按改动面选，不无限全量）

| 改了什么 | 至少跑 |
|---|---|
| 顶层入口 / 寄存器结构 | `scripts/check_project_current.py --check` + 对应 `build_*.py --check` |
| 后端路由或内核 | 受影响的 `tests/unified/` 对应 `test_v*` 文件 + `scripts/boot_probe.py` |
| 迁移脚本与台账 | `tests/unified/test_v07_migration.py` + `scripts/migrate_sources.py --plan`。未管理项按受控迁移演练核对；旧来源缺席时记录 `SOURCE_REPO_ABSENT`，不宣称完成迁移复验。 |
| 交付级结论（新证据、改绑收据） | 全量 `tests/unified tests/legacy`，然后重新取收据并改绑登记表 |
| 收据判据 / 闭环审计的探针 | `tests/unified/test_v30_closure_audit_probes.py`（三个探针都要跑出自建仓库上的"能红"那一侧），再 `scripts/audit_objective_closure.py` 复跑；改这段判据时注意它上面那个提前 return 会不会让新分支变成走不到的死代码 |
| **任何一次删改测试** | `scripts/build_test_census.py --check` 必须 rc=0；确属有意减少才 `--allow` 重生成清单 |

> 这条是被一次真实事故逼出来的：本轮重建 `test_v29` 时按错误的下标切了文件，12 个节点只剩 3 个，
> **而 pytest 照样报通过**（活下来的三个都是绿的）。"套件绿"不等于"覆盖还在"，所以测试文件的
> 声明节点数被钉在 `tests/node-census.json`，少一个就红，删测试换绿会被写成拒绝。

红了就修根因。**不删测试、不降低断言、不用 skip 换绿**；绕不过去的限制写进
`config/blocker-register.json`，让验收门如实挡住，而不是把结论改软。

## 5. 边界（不可协商，逐条来自 INTEGRATION_POLICY.md）

- 本地执行为默认。提交、推送、合并、发布、远程 CI、上传数据各自需要 owner 的明确授权；
  一次授权不自动延伸到下一次。
- 已迁出的来源仓与外部归档由 owner 保管，历史核查只读。AIWORKLAB 的维护、运行与验收入口均在本项目内。
- 真实凭证、私有会话、原生认证库、用户作品不入 Git、不复制、不打印明文。
- 运行产物只落 `.project-local/`（Git 不跟踪），E:/F: 盘需精确路径授权。
- pre-push hook 不用 `--no-verify` 绕过。

## 6. 下一轮怎么接

从 `PROJECT_CURRENT.md` §五「下一步」取第一项，再到对应寄存器确认现值；
不要从上一轮的提示词或聊天摘要里推断当前状态。

## 7. 项目工程存储的正式入口

以下命令只使用本项目 `.project-local/`，不要手写清理目录。普通开发先跑受影响检查；正式交付再用
`build_offline_install.py` 的真实 wheel/隔离安装，不把缓存命中当作新候选的验收。

- 生命周期、租约、缓存/损坏状态与恢复检查：`python -B scripts/project_storage.py verify`；
  当前任务 `status`，回收预览 `plan`，仅在核对精确路径后 `gc --apply`（默认 dry-run），
  缺失/损坏对象按 `restore --help` 从可信同字节副本恢复。任务状态与租约在
  `.project-local/aiwork-storage/`，不写产品业务库。
- 正式离线构建：`python -B scripts/build_offline_install.py --run-id <新ID> --python <解释器>
  --setuptools-root <离线setuptools目录>`。同一完整输入身份可命中
  `.project-local/cache/build/` 的不可变 wheel；`--force-rebuild` 或 `--no-cache` 用于诊断。
  新 run 仍真实安装到自己的 `isolated/`，成功自动清除 pip scratch，失败保留报告与 scratch。
- 独立安装验收：`python -B scripts/verify_isolated_install.py --run-dir <run> [--skip-regression]`。
  默认 scratch 位于 `.project-local/task-runtime/isolated-verify-*`，成功自动清理、失败或
  `--keep-scratch` 保留；报告记录实际导入来源、RECORD 校验与清理状态。
- 删改回收逻辑后跑 `tests/unified/test_v39_project_storage.py` 与受影响测试；文档入口改后跑
  `scripts/check_project_current.py --check`，测试清单改后跑 `scripts/build_test_census.py --check`。
