# AIWORKLAB / AI-WORK-LAB — 当前状态（唯一顶层入口）

**WORK-LAB + DESIGN-LAB 已合并为 AIWORKLAB / AI-WORK-LAB。旧名称只用于历史追溯与迁移兼容，
不再是两个并行维护的产品，也不再各自持有生产权威。**

日常启动、构建和现行索引读回以本仓为边界。项目入口、能力、验收与阻断登记随本仓跟踪。旧仓和外部归档接入已停止，整仓镜像、旧交接基线和运行资源中的归档清单已清退。连接器读取本项目自身的精简证据，迁移历史见审计 §15.111–§15.114。

**本轮 R11 源码候选（集成线交接、未发布）**：最新权威、精确源码、历史视觉证据、调研与未完成项见[最终交接](docs/acceptance/20261224/DOT-FINAL-HANDOFF.md)。尚未重建正式 bundle，旧绑定收据只代表旧候选；不能将 R11 源码交接当新构建、Windows 实机或 owner 签字。历史云端融合见[接续记录](docs/CODEX-AUDIT-ENTRY.md#dot-cloud-candidate-20261223)。

**后续实施方法**：[成熟开源方案优先与自研例外](INTEGRATION_POLICY.md#owner-reuse-first-20261225)；本轮只更新权威，现冻结与验收状态不变。

本文件是薄入口：只给结论、关键未完成项与可到达的链接。数字一律指向下方"唯一维护位置"里的
登记表，不在这里复制维护；本文件的每个数字都由 `scripts/check_project_current.py` 与寄存器
现值比对，对不上即为红。

- 本地工作台的设计任务人工交接已接通。两版原件、退回、测试签字与服务重启的验证范围见 `docs/CODEX-AUDIT-ENTRY.md` §15.70，使用入口见 `README.md`。完整融合首页及真人专业签字仍待验收。
- **Phase 1 正式 Windows 桌面前端本轮已交付**：默认主色改为白橙（深石墨降为可选专业审稿预设）、首页首屏重做为真实入口与近况摘要、W02–W05 缺陷修复；绑定最终构建跑出真 Chrome 矩阵 **298/298 PASS**（普通窗 + 真正全屏）、W04/W05 专项、外观 22 项全绿、独立安装门禁 overall PASS。构建哈希、逐条修复与未闭合项见[交接件](docs/acceptance/20261222/PHASE1-DESKTOP-FRONTEND-HANDOFF.md)与[审计 §15.144](docs/CODEX-AUDIT-ENTRY.md)。**界面尚未经 owner 的视觉与功能签字**，签字前不开始新增后端任务。
- **已绑定的全量工程收据**见下方「依托提交」、[审计 §15.142](docs/CODEX-AUDIT-ENTRY.md#15142-新提交的工程收据与重绑) 与 [机器审计状态](docs/AUDIT-STATE.json)。收据仅覆盖所绑定的提交；先用 `git rev-parse HEAD` 核对本次目标，不把历史绿灯当当前候选的复跑。
- 历史核验：云端审计后端批和第六批续（分支 `audit/backend-closure-20261103`）的本地读数以**逐条记录**为准，
  不在这里用"全绿"一句话盖过去：收据的 `passed/failed/deselected` 看下面「- 依托提交：」那一行（派生，
  不手抄），16 条判据的 verdict 与逐条 rc 看 `docs/CODEX-AUDIT-ENTRY.md` §15.53（六块读数由
  `collect_readings.py` 现填）与 §15.57（第六批续的四件事，读数由 `collect_1557_readings.py` 从收据、
  审计文档、运行日志、清单与一次现读的注册表现算）。这一批跑过多张全量取证，`receipt-archive/` 里
  现存的全部文档在 §15.57 第五部分按摘要点名；**现行认证的那一张不在散文里编号**——Ordinal 是我会数错的
  那种现值，而摘要、头与 `failed` 由 `check_project_current.py::receipt_line` 从收据自己派生。
  失败的那几张各带一条到五条红，红的原因逐张点名写在 §15.53 的第十四、十五、十六部分与 §15.57 第五部分
  （漏重发布依赖读数、登记表绑了一张失败测量、克隆模拟装置缺一路、清单 sha 停在改动之前），
  没有一张被写成"环境抖动"。独立复审到第 4 轮：
  第 3 轮判 `FAIL` 给出两条阻断（复审记录读侧不校验 `reviewed_sha`、清单按绝对路径把整份检出排除掉），
  第 4 轮在可写克隆里各造一次反例确认两者已修好，判 `PASS_WITH_FINDINGS`、阻断 0、未核实 0，
  并把第 3 轮没跑完的腿跑到出读数（原文逐字留在 `docs/audits-20261106-independent/review-03.md`、
  `review-04.md`，结论由 `config/independent-reviews.json` 逐轮登记）。closure 册「独立复审」列只从那份
  记录现数得出：被复审报告点名的格才带 verdict，其余一律 `NOT_RUN`，哪几格被点名、共几格都不抄在这里——
  那个分布由 `scripts/build_audit_item_closure.py --check` 每次重算，写进散文就成了下一个要重新发现一遍的现值。
  **2026-11-06 按 owner 单句「推送」、2026-11-07 按 owner 单句「全部上传」各推了一次，两次推的都只有
  这一条分支**——`main` 的快进并入、注释标签、Release、可见性与分支保护改动、删分支、远程 CI 都不在
  那两句话里，需要 owner 另行明确授权（授权只按其 `head_commit` 覆盖那一次推送，不依据仓库历史上传
  记录推定新的授权，见 §15.49；「全部上传」那次可上传面是怎么被现读确定下来的见 §15.56——本仓
  `main` 当时与远端同格、六个标签已全部在远端，所以"全部"落下来只剩这一条分支）。
  上一次"已推并被并入"仍属 2026-11-04 那一批（owner「推送吧」+「合并并打标签」，PR #1 由快进自动标为
  MERGED）。远端到底在哪个头，用
  `git ls-remote --heads origin`（旧批次分支和原标签查[历史归档](https://github.com/DTALEX66/AI-WORK-LAB/blob/archive/aiwork-history/docs/history/branch-consolidation-20261221/README.md)）
  现读，不在这里抄写——本行所在的提交本身就会被推上去，任何写死的 SHA 都会在下一秒落后一格。
  授权记录在 `.project-local/push-authorization-<日期>.json`（每次一份，最新的是
  `push-authorization-20261107.json`），按 `head_commit` 绑定被推的那个头，
  pre-push 守卫逐条核（blob 上限、危害扫描现跑），不用 `--no-verify`。合并前专门为"要被并入的那一格"
  跑了一次终端闭环审计（CLOSED 14/14 @ `f77ceac`），落地过程见 docs/CODEX-AUDIT-ENTRY.md §15.39。
  上一次"已推送到 origin 并被公开克隆独立复跑"的核验仍是 2026-11-02，见 §15.27——那条不描述本批。
- 依托提交：全量收据所测的那棵树是 `b5e1bfcd7a8d`（旧完成数以其原始收据为准，不是下方现行台账的声明用例数；该收据自己的候选摘要 `521cc12bcb4ab0ad…`、912 个文件；来源仓状态按收据登记）。注意 `docs/AUDIT-STATE.json` 的 `audited_candidate_files` 与 `audited_candidate_digest` 读的是**被审提交自己的 git 对象**，与收据的内容摘要不是同一口径；`working_tree_candidate_digest_observed` 才是同一口径、但读的是这次改绑之后的工作树——三个数各说各的，不可互换。当前云候选未取得所指旧收据原件；闭环登记的四个测量字段明确保留未在本机测量状态，历史锚不等同本候选验收。
  本分支与 `main` 的真实 SHA 一律用 `git rev-parse HEAD` / `git rev-parse main` 自读，不要抄本文件任何数字
- 远程：`DTALEX66/AI-WORK-LAB`（公开），默认分支为 `main`。[云端仓库治理](docs/CLOUD-REPOSITORY.md)区分稳定基线、唯一集成线和历史归档；实际 SHA 用 `git ls-remote --heads origin` 读回，不把旧审计分支当现行入口。
- 入口三件套：本文件 + `README.md` + `AGENTS.md`（同在本仓根目录，读序见 `AGENTS.md` §1）

<!-- entry-figures:start -->
acceptance_blocked_by_boundary = 2
acceptance_confirmed = 42
acceptance_deferred_p3 = 3
acceptance_partial = 1
blocker_items = 6
capability_families = 30
capability_implemented_verified = 18
capability_partial = 12
crlf_tracked_files = 94
lf_tracked_files = 740
route_endpoints = 189
spdx_claimed_files = 268
spdx_malformed_lines = 0
suite_test_files = 73
suite_test_nodes = 798
task_acceptance_clauses = 48
workbench_verdict_cases = 11
workbench_verdict_count = 11
<!-- entry-figures:end -->

上面这段不是手抄的：它由 `.venv/Scripts/python.exe -B -X utf8 scripts/check_project_current.py --write-block`
从寄存器现算并写回（派生值没变时报 `UNCHANGED` 且零字节写入），`--check` 逐条比对；
对不上就是红，不做"大致没错"。

## 一、现在成立什么

AIWORKLAB 已在两个来源仓移走后通过启动探针。应用、工作台与现行索引均从本项目加载。工作树中的来源镜像和归档副本已清退。复制登记使用逻辑来源编号与项目内相对路径，原摘要保留。旧覆盖表、语义映射与旧缺口索引已从工作树清退，历史字节可从本仓 Git 与本地恢复补丁取得。现行接线由本项目回归验证，见审计 §15.117。正式交付仍需使提交中的工作台产物与当前构建一致，并完成新提交的全量验收，见审计 §15.111–§15.112。

- 单一融合后端：统一信封、统一存储、只读验收门；两套旧生产权威已不是并行入口。
- 顶层每个目录都必须在入口三件套里被说明（`ROOT_DIR_UNDOCUMENTED`），未说明即红——
  一个没人解释的目录就是下一个 Agent 靠猜的地方。
- 机器可核证的验收与追溯：`migration/task-acceptance.csv`（48 条验收子句）、
  `migration/capability-family-register.csv`（30 个能力族）、
  `migration/audit-item-closure.csv`（A/F 审计项闭环）、
  `docs/CODEX-AUDIT-ENTRY.md`（含逐轮实测与收回记录）、`docs/AUDIT-STATE.json`。

## 二、尚未成立（不要当成已完成）

| 类别 | 现状 | 权威位置 |
|---|---|---|
| 能力验证状态 | `IMPLEMENTED_VERIFIED` 与 `PARTIAL` 并存，PARTIAL 每条都写明缺什么 | `migration/capability-family-register.csv` |
| 验收子句 | `CONFIRMED / PARTIAL / BLOCKED_BY_BOUNDARY / DEFERRED_P3` 分列，不合并计成"通过" | `migration/task-acceptance.csv` |
| 来源裁决 | 直接裁决队列已清空，已登记的来源缺口按各自去向处理 | `config/unregistered-adjudications.json` |
| 阻断项 | 当前阻断与已披露的缺口按现行阻断登记区分；此前的本机 ACL 残留已退役，见[审计 §15.141](docs/CODEX-AUDIT-ENTRY.md#15141-本机-acl-残留的授权恢复与闭环)。这不是对当前候选的全量验收或对真实宿主的放行。 | [阻断登记](config/blocker-register.json)、[本机事件现况与处置](config/operational-blockers.json)、[验收子句](migration/task-acceptance.csv) |
| 界面与联调 | 仓库已有本地工作台，可进入设计与维护的任务交接；旧界面能力去向看登记，不将工作台存在当成 STITCH 融合界面已交付。Phase 1 桌面前端本轮修复已交付且有回执，仍待 owner 视觉与功能签字（见 §一 与交接件）。 | [工作台入口](README.md#打开任务交接工作台)、[旧界面去向](migration/ui-entry-disposition.csv) |
| 真实宿主写入 / 模型推理 / 真实私有数据迁移 / 真人专业验收 | `NOT_RUN`，按边界如实记录 | `docs/CODEX-AUDIT-ENTRY.md` §5、`migration/deferral-register.json` |
| 系统级出站隔离 | 未证明（无防火墙/沙箱配置；云端会话模型上下文可离开本机这一限制仍成立） | `INTEGRATION_POLICY.md` §2 |
| workbench bundle | 离线可重建，产物已重新被 Git 跟踪；`scripts/check_workbench_bundle_drift.py` 能赋的具名判定、数量与覆盖关系由 `scripts/check_project_current.py` 从工具源码与 `scripts/falsify_workbench_bundle_gate.py::VERDICT_CASES` 现算（派生块 `workbench_verdict_count` / `workbench_verdict_cases`，逐名名单见 §二 表后的 fenced 块），入口名单、工具字面量、覆盖集三者双向比对，多一个名字、少一个 case 或散文里再抄一个数量都红；`test_v33` 另守工具与声明集这一对。新增的 `SANDBOX_CLEANUP_REFUSED` 是"真实构建 + 受控注入的清理拒绝"，只证明拒绝分支可达、输出被保留，不冒充真实系统故障发生，也不冒充真实构建验收（后者是 `test_v36` 的真构建） | `tests/unified/test_v33_workbench_bundle_truth.py`、`tests/unified/test_v36_workbench_bundle_rebuild.py`、`scripts/falsify_workbench_bundle_gate.py`、`scripts/check_project_current.py` |
| 顶层入口自身 | 本文件与 `README.md`、`AGENTS.md` 是本轮新建；`HEAD 2312963` 那 `2 failed` 已全部定位并各自修好（`test_v16…does_not_relamp_them`：寄存器里一个行号指针随 `migrate_sources.py` 漂移，重发布；`test_v23…machine_independent_part`：台账查键只按本机绝对根剥前缀，克隆里剥不出来，改为按路径结尾取且要求唯一）。收据已在这两个修复之后重取，它测的是哪棵树、读数多少，一律看本文开头「- 依托提交：」那一行与 `migration/audit-item-closure.csv` 的 运行收据 / 受测候选摘要 两列，本行不抄第三份（抄过的地方在下一次改绑后就变成了假陈述，§15.51 记了这一次） | `.project-local/audit/20261031-fullclosure/CLOSURE-STATE.json`、`docs/CODEX-AUDIT-ENTRY.md` §15.23 |
| 删掉两个来源仓之后本仓还能不能独立跑 | **切割机制成立且有守卫**：三根收进 `scripts/source_roots.py` 一处解析，默认进入切割态，旧来源环境变量已停用；闸门在两态下各自给出可区间的具名结论（`SOURCE_REPO_ABSENT`/rc=3、无收据与无安装报告的具名拒绝、真漂移 rc=1 三类互不塌陷），由 `tests/unified/test_v31_independence_cut.py` 与 `tests/unified/test_v23_clone_repro.py`（克隆里真跑 clone-safe 集）守着。**这一格现在有了自己的节点**：`tests/unified/test_v23_clone_repro.py::test_a_fresh_clone_rebuilds_the_published_coverage_populations`在一份 detached 克隆里跑两趟 `build_source_coverage.py --check`——不设开关时不查找兄弟目录，必须回 `rc=3 / NOT_RECOMPUTABLE_HERE`（错的根要是具名缺席，不能变成一份更小的人群），旧版曾能通过 `AWL_SOURCE_ROOT_*` 指向真实只读仓重算。§15.52 把这条判据从 rc=1 追到两处根因（目的地的机器路径 + 我这版锚规则自己的嵌套错），克隆侧的最终读数在 §15.53：主检出与两份临时根独立克隆的 `--check` 全部 `rc=0`、`drifted=[]`、`rows_changed` 两侧为 0，跑完克隆自身 `git status` 为空——这一格的"跨检出能不能重算"到此是测过的，不是推定的 | `tests/unified/test_v23_clone_repro.py`、`tests/unified/test_v31_independence_cut.py`、docs/CODEX-AUDIT-ENTRY.md §15.32 |

§二 那张表里 workbench 的具名判定逐名如下；这份名单不是人抄的现值，而是被
`scripts/check_project_current.py::workbench_verdict_findings` 拿去与工具里真正能赋的
字面量、`scripts/falsify_workbench_bundle_gate.py::VERDICT_CASES` 的覆盖声明做三方双向比对的一份输入，
少一个、多一个、或散文里再抄一个数量都让 `--check` 变红。数量本身只在派生块里现算。

<!-- workbench-verdicts:start -->
`MATCH` / `IGNORED_ARTIFACT` / `BUNDLE_UNTRACKED` / `BUNDLE_ABSENT` / `COMMIT_BLOB_ABSENT` / `NODE_ABSENT` / `VITE_ABSENT` / `SANDBOX_CLEANUP_REFUSED` / `BUILD_FAILED` / `DRIFT` / `UNCOMMITTED_BYTES`
<!-- workbench-verdicts:end -->

## 三、证据分级（不拼接旧成绩）

下表记录上一轮已经取得的证据；本轮代码和测试改动尚未取得自己的全量收据，不能沿用为本轮终验。

| 级别 | 本次状态 |
|---|---|
| 文档 / 登记 | 已核：登记互相勾稽，7 台生成器 `--check` 全 rc=0 |
| 代码 | 已核：静态与反例断言在套件内 |
| 构建 | 已核：Python 侧可导入安装（离线隔离安装 PASS，见 `config/isolated-install-verdict.json`）；`apps/workbench` bundle 离线可重建，且"committed 字节 == 现构建字节"由 `scripts/check_workbench_bundle_drift.py` 现算、`tests/unified/test_v36_workbench_bundle_rebuild.py` 断言（该行曾写"不可重建"，是 §15.50 之后没跟着改的旧状态，见 §五 1 ②） |
| 运行 | 历史全扫按原绑定收据读取。当前 [路由登记](migration/route-surface.csv)有 189 条端点登记，表示云端融合候选实际隔离 HTTP 范围（102成功、87领域拒绝、0缺陷、0未构造，18变体），不代替外部专业宿主、Windows或真人验收。后者按[集成候选](docs/aiwork-v2/INTEGRATION-CANDIDATE.md)区分同版本证据。 |
| 外部 Agent / 宿主真实往返 | 未做：`NOT_RUN`，不拿合成回执冒充 |
| 迁移恢复 | 已核（合成夹具与副本）：崩溃注入下旧字节不被半写；真实私有数据迁移仍 `NOT_RUN` |
| 安装态 | 历史 wheel 已安装并读回；[原隔离安装裁决](config/isolated-install-verdict.json)不授予当前候选安装资格。当前候选须另核 wheel 和安装产物。 |
| 用户验收 | 未做：真人专业签字是 Human Gate，不由 Agent 代签 |

## 四、唯一维护位置（防止出现第二套当前权威）

| 内容 | 唯一位置 | 其他文件只做 |
|---|---|---|
| 项目身份与当前结论 | 本文件 | 引用，不改写口径 |
| 能力族与验证状态 | `migration/capability-family-register.csv` | 链接 |
| 验收子句逐条状态 | `migration/task-acceptance.csv` | 链接 |
| 项目内复制去向及摘要 | `migration/copies.json` | 链接 |
| 阻断与延期 | `config/blocker-register.json`、`migration/deferral-register.json` | 链接 |
| 端点面实测 | `migration/route-surface.csv` | 链接 |
| 审计项闭环与逐轮实测 | `docs/CODEX-AUDIT-ENTRY.md` | 追加小节，不改写历史 |
| 执行边界与授权沿革 | `INTEGRATION_POLICY.md` | 定点放行，不整份重写 |

## 五、下一步

Phase 1 桌面前端本轮的交付内容、构建身份、回归读数与未闭合项集中在
[交接件](docs/acceptance/20261222/PHASE1-DESKTOP-FRONTEND-HANDOFF.md)；该轮界面尚待 owner 的视觉与功能签字，
签字前不新增后端能力。

1. **独立交付核验。** 与两个原仓的切割已完成。应用启动、工作台重建、安装包、项目内索引及冻结候选完整回归的复验证据见审计 §15.111–§15.124。当前目标先用 Git 核实；已绑定的工程收据见[审计 §15.142](docs/CODEX-AUDIT-ENTRY.md#15142-新提交的工程收据与重绑)，不替代新候选的实测。
2. **完成正式验收。** 按 §三 核验候选字节、工作台离线重建、完整测试套件及终端审计，随后同步唯一登记。历轮取证方法与结果见[审计记录](docs/CODEX-AUDIT-ENTRY.md)，区分工程回归、业务就绪、真实宿主与真人签字。
3. **处理仍登记的验收阻断。** 以 `config/blocker-register.json` 为入口，按 `config/operational-blockers.json` 核验本机阻断。产品试用、真实宿主或模型联调以及专业签字的范围见 §二。
4. **交付到项目仓库。** 按 `INTEGRATION_POLICY.md` 核对当批授权和交付边界，再同步确认过的版本。提交、远端状态和历史证据以 Git 与审计登记为准。
