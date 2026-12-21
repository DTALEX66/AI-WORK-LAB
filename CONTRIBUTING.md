# 怎么在本仓干活（入口，不是第二套权威）

项目当前状态以 [PROJECT_CURRENT.md](PROJECT_CURRENT.md) 为准，执行边界以 [INTEGRATION_POLICY.md](INTEGRATION_POLICY.md) 为准。[AGENTS.md](AGENTS.md) 规定读序和登记维护责任。本文维护分支、评审、验收和合并流程。

## 分支模型

| 分支 | 用途 |
|---|---|
| `main` | 稳定主线，只接收通过验收且获准交付的提交 |
| `integration/aiwork-current` | 唯一长期现行集成线；从其确切 HEAD 创建独立本地工作树 |
| `archive/aiwork-history` | 只供历史索引与恢复，不合到主线 |

- 不重写已推送的历史：`--force` / `--force-with-lease` / `commit --amend` 已推送的提交都是禁止动作。
- Git 检查点不等于发布。获准的 `history-archive`、`integration-current` 是非发布带注锚点；正式发布标签仍须指向经全量收据验收的候选，按现行权限单独放行。详见[云端仓库治理](docs/CLOUD-REPOSITORY.md)。

## 评审与合并

1. 从实际远端主线核对分支基线。评审说明列明改动目标、影响范围、保留和移除的内容，以及回退所用的 Git 提交。
2. 按改动面执行下表。提交交付级结论时记录受测提交、命令、退出码、通过数以及失败、错误、跳过和筛除数。工程收据、真实业务验收、部署与 CI 按各自证据记录。
3. 合并前核对工作树干净、主线可快进、收据覆盖实现和测试字节。收据之后的文档和生成登记改动，按终端审计的现行判据复核。远端主线已经分叉时，读回双方差异并重新验证合并候选。
4. 现行集成分支使用[版本化推送校验](INTEGRATION_POLICY.md#2026-12-21-集成分支版本化推送校验)，将本批授权和验证回执绑定到待推送 SHA。推送后读回远端 SHA，对比本地 `HEAD`，检查领先和落后均为 0、工作树干净。发生回退时用新的 revert 提交保留历史。

评审描述应能直接回答以下问题。

- **变更**：解决了什么，影响哪些目录和现有调用方。
- **验证**：哪一个提交、运行了什么、结果在哪里，哪些验收仍未实测。
- **合并**：目标分支、候选 SHA、授权范围、验收状态和回退位置。

## 资源与仓库整洁

- 资源由现行消费者读取同一份原件。清退副本前核对字节、调用路径、打包入口和验证口径，并在 `migration/copies.json` 记录原摘要与保留位置。
- 跟踪的构建产物只保留交付所需文件。改动输入后离线重建，并核对 Git blob、重建结果和生成物登记的摘要。
- 运行产物与原始收据放在 `.project-local/`。仓库只跟踪可公开的源码、配置、测试夹具、必要产物与索引。
- 每次合并前检查出站改动是否带入凭证、私有数据、生成缓存或重复源树，检查推送后的工作树与上游是否一致。

## 提交前必跑（按改动面选，别一律全量）

| 改了什么 | 必跑 |
|---|---|
| 任何代码/文档 | `scripts/check_project_current.py --check`（顶层入口与寄存器现算相等） |
| 寄存器/生成器 | 对应 `scripts/build_*.py --check`（比较模式，只写不比对的那台除外） |
| 测试文件（增删改） | `scripts/build_test_census.py --check` —— **减少节点必须显式 `--allow`** |
| 迁移与台账 | `tests/unified/test_v07_migration.py` 与 `scripts/migrate_sources.py --plan`。项目独立运行时确认历史命令报告 `SOURCE_REPO_ABSENT`，并按迁移演练检查未管理项 |
| 后端行为 | 对应的 `tests/unified/` 里那一版 `test_v` 文件 + `scripts/boot_probe.py` |
| 交付级结论 | 全量 `tests/unified tests/legacy`，然后重取收据并改绑登记表 |

串行跑重量级套件：并发的全量运行会因为 CPU、端口与 IO 争用造出**假红**，
不能拿它判定任何东西。

## 新检出复验

从项目根目录运行下列命令，用已有的 Python 3.11 或更高版本。先记下实际提交和工作树。不需要旧来源仓、固定盘符或历史运行目录。

```bash
git rev-parse HEAD
git status --porcelain=v1
python -B -X utf8 scripts/check_project_current.py --check
python -B -X utf8 scripts/build_blocker_register.py --check
python -B -X utf8 scripts/build_deferral_register.py --check
```

在可写的隔离检出中补做验收对账和启动探针。验收对账即使带 `--check` 也会在 `.project-local/` 写报告。启动探针固定用仓库内的 `.venv` 解释器，初始化隔离检出里的 `workspace/`，临时监听本机 8765；不要与另一个启动探针同时跑。新检出需要先备好 `.venv` 及 `pyproject.toml` 声明的依赖。空虚拟环境不能启动后端；可复用已准备的解释器/离线依赖，不自动下载。

```bash
python -B -X utf8 scripts/build_task_acceptance_register.py --check
python -B -X utf8 scripts/boot_probe.py
```

按本次改动面补测，不把入口检查当正式交付：

| 要验证 | 现行入口和证据边界 |
|---|---|
| 完整源码回归 | 环境已具备 pytest 时，运行 `python -B -m pytest tests/unified tests/legacy -q -p no:cacheprovider`。保留本次退出码与受测提交；无本次收据就保持待验。 |
| 工作台构建 | `python -B scripts/check_workbench_bundle_drift.py`；`NODE_ABSENT` 或 `VITE_ABSENT` 表示未进入构建，不是产物漂移，也不是通过。 |
| 离线安装 | 用本机已有构建工具运行 `python -B scripts/build_offline_install.py --run-id local-review`，再运行 `python -B scripts/verify_isolated_install.py --run-dir .project-local/build/local-review`。每次用一个新编号，核对本次目标提交、包摘要与实际安装收据。检查本次报告时显式使用 `build_isolated_install_verdict.py --check --report <本次报告路径>`；不用文件修改时间挑报告。无对应报告不能判通过。 |
| 历史迁移和正式收据 | `python -B scripts/migrate_sources.py --plan` 在旧来源缺席时会报告 `SOURCE_REPO_ABSENT`，不等于工程无法启动，也不等于迁移已复验。[机器审计状态](docs/AUDIT-STATE.json) 绑定已测提交；历史 R2 的盘符、退役登记和本机收据不作为新检出步骤。 |

## 提交信息

一次提交只做一件逻辑上的事，第一行说"为什么"，中文书写。
数字必须由生成器/寄存器现算——**不手抄**；手抄的数字会在下一轮悄悄变错，
这件事本轮已实测抓到过一次（`6687` 与并集 `6676` 的差）。

## 硬性禁止

- 删测试、放宽断言、用 `skip` 换绿；绕过 pre-push hook（`--no-verify`）。
- 把运行产物、临时数据库、原始日志或真实业务素材提交进 Git。测试只使用受控合成夹具或已明确具备纳入许可的资源。
- 打印或提交凭证明文、真实客户素材、真实个人信息。
- 未授权执行：提交、推送、合并、发布、远程 CI、上传数据各需 owner 分别授权，一次授权不延伸。

## 行尾与字节保真（本仓特有）

`.gitattributes` 是 `* -text`：Git 不做行尾转换。仓里有一批**纯 CRLF 的跟踪文件**
（含 `backend/v1.py`、若干 `packages/contracts/schemas-design/*.json`）与更多 LF 文件，
这个混合状态是**迁移血统**，不是随手写出来的：`migration/copies.json` 按字节记过这些文件的摘要，
`tests/unified/test_v07_migration.py` 会复验。**因此禁止"顺手统一行尾"**——
那会让已认证的复制摘要与磁盘不符。

现算的这个数不写死在本文件里：它就是顶层入口的数字段键 `crlf_tracked_files`
（口径：排除随包资源与 `vendor/`），
由 `scripts/check_project_current.py --check` 每次重算。新写的文件一律 LF；
**CRLF 文件数只许变少、不许变多**——变多说明有新文件写在了这条边界的错误一侧。
