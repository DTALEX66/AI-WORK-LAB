# AIWORKLAB / AI-WORK-LAB — 当前状态（唯一顶层入口）

**WORK-LAB + DESIGN-LAB 已合并为 AIWORKLAB / AI-WORK-LAB。旧名称只用于历史追溯与迁移兼容，
不再是两个并行维护的产品，也不再各自持有生产权威。**

本文件是薄入口：只给结论、关键未完成项与可到达的链接。数字一律指向下方"唯一维护位置"里的
登记表，不在这里复制维护；本文件的每个数字都由 `scripts/check_project_current.py` 与寄存器
现值比对，对不上即为红。

- 本地工作台的设计任务人工交接已接通。两版原件、退回、测试签字与服务重启的验证范围见 `docs/CODEX-AUDIT-ENTRY.md` §15.70，使用入口见 `README.md`。完整融合首页及真人专业签字仍待验收。
- 最近正式全量核验：Windows 修复提交的收据、登记与干净树终端审计见 `docs/CODEX-AUDIT-ENTRY.md` §15.69。这张收据覆盖上批后端。当前业务验收阻断以 `config/blocker-register.json` 为准。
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
  `git ls-remote origin refs/heads/main refs/heads/audit/backend-closure-20261103 refs/tags/closure-20261104`
  现读，不在这里抄写——本行所在的提交本身就会被推上去，任何写死的 SHA 都会在下一秒落后一格。
  授权记录在 `.project-local/push-authorization-<日期>.json`（每次一份，最新的是
  `push-authorization-20261107.json`），按 `head_commit` 绑定被推的那个头，
  pre-push 守卫逐条核（blob 上限、危害扫描现跑），不用 `--no-verify`。合并前专门为"要被并入的那一格"
  跑了一次终端闭环审计（CLOSED 14/14 @ `f77ceac`），落地过程见 docs/CODEX-AUDIT-ENTRY.md §15.39。
  上一次"已推送到 origin 并被公开克隆独立复跑"的核验仍是 2026-11-02，见 §15.27——那条不描述本批。
- 依托提交：全量收据所测的那棵树是 `37adb870c6f9`（681 passed, 3 subtests passed in 3039.24s (0:50:39)，该收据自己的候选摘要 `e1a1cad2ff322211…`、7342 个文件；两个来源仓在测量期间逐字节未变）。注意 `docs/AUDIT-STATE.json` 的 `audited_candidate_files` 与 `audited_candidate_digest` 读的是**被审提交自己的 git 对象**，与收据的内容摘要不是同一口径；`working_tree_candidate_digest_observed` 才是同一口径、但读的是这次改绑之后的工作树——三个数各说各的，不可互换。
  本分支与 `main` 的真实 SHA 一律用 `git rev-parse HEAD` / `git rev-parse main` 自读，不要抄本文件任何数字
- 远程：`DTALEX66/AI-WORK-LAB`（public），**默认分支是 `main`**；2026-11-04 起远端多一条
  `audit/backend-closure-20261103`（`git branch -r` 现读两条：`origin/main` 与它，`origin/HEAD` 仍指 main）。
  那条融合批次分支已在 2026-11-02 按 owner「没问题就把分支合并到主线啊」退掉（退掉前核过：两指针互无独有提交，
  三个标签指向的提交全部在 `main` 历史内，恢复点即 main 尖端）；标签 `closure-20261102`、
  `fusion-candidate-20261102`、`cut-independent-20261102` 已推送；`.git/hooks/pre-push` 现在是
  "带授权记录才放行并逐项检查"的守卫，不再是一律拦截，也不用 `--no-verify`
- 入口三件套：本文件 + `README.md` + `AGENTS.md`（同在本仓根目录，读序见 `AGENTS.md` §1）

<!-- entry-figures:start -->
acceptance_blocked_by_boundary = 2
acceptance_confirmed = 41
acceptance_deferred_p3 = 3
acceptance_partial = 2
archive_credential_quarantined = 2
archive_excluded_raster_media = 344
archive_import_verified = 1131
archive_in_repo_bytes = 215124851
archive_in_repo_objects = 692
archive_manifest_rows = 7210
archive_objects = 1212
archive_recorded_not_copied = 93
archive_registered_not_migrated = 80
archive_source_hints = 1212
archive_unclassified_residue = 1
archived_excluded_cache_and_build = 515
archived_linked_in_archive = 11
archived_linked_in_repo = 1099
archived_objects_copied = 5279
archived_objects_duplicated = 306
authority_index_entries = 23
blocker_items = 8
byte_copy_rows = 1234
capability_families = 30
capability_implemented_verified = 18
capability_partial = 12
crlf_tracked_files = 121
distinct_paths_design = 4055
distinct_paths_union = 6774
distinct_paths_work = 2734
lf_tracked_files = 748
route_endpoints = 164
source_rows_design = 4476
source_rows_total = 7210
source_rows_work = 2734
spdx_claimed_files = 233
spdx_malformed_lines = 0
suite_test_files = 41
suite_test_nodes = 670
task_acceptance_clauses = 48
unsettled_files = 237
workbench_verdict_cases = 11
workbench_verdict_count = 11
<!-- entry-figures:end -->

上面这段不是手抄的：它由 `.venv/Scripts/python.exe -B -X utf8 scripts/check_project_current.py --write-block`
从寄存器现算并写回（派生值没变时报 `UNCHANGED` 且零字节写入），`--check` 逐条比对；
对不上就是红，不做"大致没错"。

## 一、现在成立什么

- 单一融合后端：统一信封、统一存储、只读验收门；两套旧生产权威已不是并行入口。
- 历史资产去向已逐条登记：来源仓逐仓去重的不同路径数、跨仓并集、总行数与本项目按字节持有的行数，
  一律取下方现算数字里的 `distinct_paths_work`、`distinct_paths_design`、`distinct_paths_union`、
  `source_rows_total`、`byte_copy_rows`，处置枚举与实际行值的差集为 0。
- 置顶区已立：根级 `AUTHORITY-INDEX.md` 收 `23` 条 2026-10 当时两仓各自的"任务·规划·权威索引"，
  原件逐字节复制进 `docs/authority-202610/`；每条记来源仓、原路径、版本或日期、SHA-256、字节、
  现在的定性与替代关系。检查器会**重算每个原件的摘要**并与表里记的比对，摘要一旧就红。
- 历史区已迁入：按 owner 规则（缓存与构建不要、其他按历史/文档归档进本仓）把来源内容复制进
  `docs/history/sources-20261101/`，逐条去向在 `MANIFEST.csv`（行数 = `archive_manifest_rows`，全覆盖）：
  逐字节复制 = `archived_objects_copied` 行、同字节去重指回已复制件 = `archived_objects_duplicated` 行、
  本仓已按字节持有 = `archived_linked_in_repo` 行；
  `123` 张截图与照片（64,092,364 字节）按 owner 2026-11-01「截图照片去掉」移出 Git，先搬进本机隔离区；
  owner 2026-11-02 又裁定「历史记录归档 文档形式归档就行 去掉其他格式的」，于是**这类二进制连隔离区也不再留存**——
  本仓保留的是摘要与逐条登记（`linked_location` 已清空并在 reason 里写明原因），删除时点这些原件的其余副本
  只在来源仓自己的对象库与工作树里，来源仓一旦删除即无第三份。`38` 个 SVG 是图形不是照片，仍按文档留仓。

  `EXCLUDED_BY_OWNER_RULE` 的 `515` 行由三部分构成：`390` 行缓存/构建、`123` 行截图与照片
  （64,092,364 字节）、`2` 个字体二进制（17,313,940 字节，曾进隔离区，现随"去掉其他格式"一并移除），
  移动前后各现算一次摘要。另有 `archived_linked_in_archive` 行原来只记成"与统一归档逐摘要相同、
  不搬第二份"——本轮（2026-11-02）现算过：文档格式的那些行已把同一字节补采进历史区，或改记成指向仓内原件的
  别名；剩下的 `archived_linked_in_archive` 全是容器包、Word 文档与一张位图，按「去掉其他格式的」继续只留摘要、
  字节与位置。第二遍自己抓出的三处错法（扩展名白名单漏了 SVG 与无扩展名 JSON、同摘要别名仍记成外部链接、
  `LINKED_ARCHIVE` 的登记摘要属于归档根对象而不是来源仓同名文件）逐件记在 docs/CODEX-AUDIT-ENTRY.md §15.25。
  三处缺陷都是复验时抓到并修好的：`37` 行原判"本仓已持有"只凭台账 `sha256_source`，而改后文件让
  本仓实际持有的是修复版本、原始字节无处可寻（已补采并逐行复验摘要）；`1` 个 260 字符以上的
  长路径文件首轮静默丢失（已用 `\\?\` 前缀重写，并按行复验，不再用集合式抽查）。
  第三处是本轮按 blob 逐分支头核对抓出的：来源仓一条特性分支上有、`main` 上没有的一份
  reduced-motion 契约测试，导入按工作树走时它不在磁盘上，所以既没进本仓也没进登记——
  台账 `2639` 对登记表 `2638` 那一行差就是它（DESIGN-LAB 的 7 个分支头 `0` 缺口）。
  已从来源对象库按 blob 补采进仓并登记摘要，它在融合仓的位置是
  `docs/history/sources-20261101/work-branch-feat-ledger-truth-20261027/apps/observer/frontend/src/reducedMotion.contract.test.ts`
  （来源侧路径与 ref 记在同一行的台账与登记里，不在这里当本仓路径引用），
  登记生成器的人群口径同时改成"工作树 ∪ 台账"，并把这条不变式的反例改为读现值而不是记死数字。
  同一次核对里"950 / 151 个摘要对不上"不是缺口而是版本差：那是被后续版本覆盖的中间态，只存在于镜射里，
  路径集合比对之后确定的未吸收代码就是这个文件。
  第四处不是复制缺陷而是**人群口径的盲区**：覆盖登记枚举的是来源仓的工作树（跟踪 + 未跟踪但未被忽略）
  与归档台账，而来源仓自己 `git-ignore` 掉的路径两边都不在——所以 `--plan` 报 `unmanaged 0` 时，
  `.ui-reference`、`.hermes`、`.workbuddy` 这些目录里的内容其实从未被任何登记表称过。本轮按"除 `.git`
  之外的每个文件"重扫两仓，先按扩展名与路径规则分桶（构建与缓存、位图、其他格式、文档），只给文档桶算摘要，
  再和登记表现值做联合判定：**登记行都没有的 101 个**、以及**台账只链到统一归档根的文档件**，一起补采进
  `docs/history/sources-20261101/`，写后逐个现算摘要复验，台账改记 `COPIED`；已按具名规则处置的行
  （构建/仓库元数据、或本仓持现行版的版本差）不动，因为摘要不同 ≠ 内容缺失。落盘前对补采字节做过凭证形态扫描，
  命中 0 处。分桶读数与逐件清单一律取 `docs/history/sources-20261101/MANIFEST.json` 的
  `source_ignored_sweep_20261102` 块，不在这里抄第二份。
- 统一归档的正文对象也已进仓，防的就是"任务漂移"：`1212` 个唯一对象现在**每一个都有具名去处**，
  不再有 `ARCHIVE_ONLY` 这种"没决定"状态——`692` 个正文对象（`215,124,851` 字节）逐字节进
  `docs/history/archive-objects-20261101/`、按摘要命名、写后现算复验（失败 0）；`93` 个容器包
  （513 MB，其中最大一个 **135,878,909 字节已越过 GitHub 单文件 100MB 硬限**，push 必被拒）
  不入 Git 但逐个记摘要+字节+成员数+位置；`344` 个位图媒体按「截图照片去掉」排除。
  这条不变式由检查器守：出现未知处置、`ARCHIVE_ONLY`、或"标了进仓却不在盘上/摘要不符"，直接红。
- 顶层每个目录都必须在入口三件套里被说明（`ROOT_DIR_UNDOCUMENTED`），未说明即红——
  一个没人解释的目录就是下一个 Agent 靠猜的地方。
- 统一归档（`D:\All projects\Project Archiving`，只读）与本仓已逐摘要对账：`1212` 个唯一对象中
  `1131` 个**只在归档里有一份副本**（约 `1.06 GB`），`80` 个已登记但未迁入，`1` 个停在未归类；
  本仓 `migration/copies.json` 的 `962` 个来源摘要与归档对象摘要**交集为 0**——两边的字节不是同一批。
  逐条见 `migration/archive-object-reconciliation-20261101.csv`。
- 机器可核证的验收与追溯：`migration/task-acceptance.csv`（48 条验收子句）、
  `migration/capability-family-register.csv`（30 个能力族）、
  `migration/audit-item-closure.csv`（A/F 审计项闭环）、
  `docs/CODEX-AUDIT-ENTRY.md`（含逐轮实测与收回记录）、`docs/AUDIT-STATE.json`。

## 二、尚未成立（不要当成已完成）

| 类别 | 现状 | 权威位置 |
|---|---|---|
| 能力验证状态 | `IMPLEMENTED_VERIFIED` 与 `PARTIAL` 并存，PARTIAL 每条都写明缺什么 | `migration/capability-family-register.csv` |
| 验收子句 | `CONFIRMED / PARTIAL / BLOCKED_BY_BOUNDARY / DEFERRED_P3` 分列，不合并计成"通过" | `migration/task-acceptance.csv` |
| 待裁决来源 | `237` 个文件停在 `REGISTERED_GAP` / `OWNER_DECISION_PENDING` | `migration/source-unsettled-groups-20261101.md` |
| 阻断项 | 验收门 `REFUSED`，blocking `L10#0`（owner 决定队列） | `config/blocker-register.json`、`docs/AUDIT-STATE.json` |
| 界面（STITCH 前端） | 未做：本批只做本地后端 | `migration/ui-entry-disposition.csv` |
| 真实宿主写入 / 模型推理 / 真实私有数据迁移 / 真人专业验收 | `NOT_RUN`，按边界如实记录 | `docs/CODEX-AUDIT-ENTRY.md` §5、`migration/deferral-register.json` |
| 系统级出站隔离 | 未证明（无防火墙/沙箱配置；云端会话模型上下文可离开本机这一限制仍成立） | `INTEGRATION_POLICY.md` §2 |
| workbench bundle | 离线可重建，产物已重新被 Git 跟踪；`scripts/check_workbench_bundle_drift.py` 能赋的具名判定、数量与覆盖关系由 `scripts/check_project_current.py` 从工具源码与 `scripts/falsify_workbench_bundle_gate.py::VERDICT_CASES` 现算（派生块 `workbench_verdict_count` / `workbench_verdict_cases`，逐名名单见 §二 表后的 fenced 块），入口名单、工具字面量、覆盖集三者双向比对，多一个名字、少一个 case 或散文里再抄一个数量都红；`test_v33` 另守工具与声明集这一对。新增的 `SANDBOX_CLEANUP_REFUSED` 是"真实构建 + 受控注入的清理拒绝"，只证明拒绝分支可达、输出被保留，不冒充真实系统故障发生，也不冒充真实构建验收（后者是 `test_v36` 的真构建） | `tests/unified/test_v33_workbench_bundle_truth.py`、`tests/unified/test_v36_workbench_bundle_rebuild.py`、`scripts/falsify_workbench_bundle_gate.py`、`scripts/check_project_current.py` |
| 顶层入口自身 | 本文件与 `README.md`、`AGENTS.md` 是本轮新建；`HEAD 2312963` 那 `2 failed` 已全部定位并各自修好（`test_v16…does_not_relamp_them`：寄存器里一个行号指针随 `migrate_sources.py` 漂移，重发布；`test_v23…machine_independent_part`：台账查键只按本机绝对根剥前缀，克隆里剥不出来，改为按路径结尾取且要求唯一）。收据已在这两个修复之后重取，它测的是哪棵树、读数多少，一律看本文开头「- 依托提交：」那一行与 `migration/audit-item-closure.csv` 的 运行收据 / 受测候选摘要 两列，本行不抄第三份（抄过的地方在下一次改绑后就变成了假陈述，§15.51 记了这一次） | `.project-local/audit/20261031-fullclosure/CLOSURE-STATE.json`、`docs/CODEX-AUDIT-ENTRY.md` §15.23 |
| 归档原件的唯一副本 | `1131` 个对象（约 `1.06 GB`）目前只在统一归档里有；归档自己的 `完整性校验报告.json` 仍写 `source_file_set_unchanged: true`，而它点名的 `2031` 条来源路径现在**一个都不存在**（`D:\All projects\Record` 已消失，`xiangmuguidang` 是空目录）——那句话对今天的磁盘已不成立，归档不可再被当作可清理的副本 | `migration/archive-object-reconciliation-20261101.csv`、`_归档管理\完整性校验报告.json` |
| 删掉两个来源仓之后本仓还能不能独立跑 | **切割机制成立且有守卫**：三根收进 `scripts/source_roots.py` 一处解析，设 `AWL_SOURCE_ROOT_WORK/DESIGN/ARCHIVE` 指向不存在的路径即全仓进入切割态，**一个字节都不改**；闸门在两态下各自给出可区间的具名结论（`SOURCE_REPO_ABSENT`/rc=3、无收据与无安装报告的具名拒绝、真漂移 rc=1 三类互不塌陷），由 `tests/unified/test_v31_independence_cut.py` 与 `tests/unified/test_v23_clone_repro.py`（克隆里真跑 clone-safe 集）守着。**这一格现在有了自己的节点**：`tests/unified/test_v23_clone_repro.py::test_a_fresh_clone_rebuilds_the_published_coverage_populations`在一份 detached 克隆里跑两趟 `build_source_coverage.py --check`——不设开关时来源根解析到克隆的兄弟目录，必须回 `rc=3 / NOT_RECOMPUTABLE_HERE`（错的根要是具名缺席，不能变成一份更小的人群），设了 `AWL_SOURCE_ROOT_*` 指向本机真实只读仓时必须回 rc=0。§15.52 把这条判据从 rc=1 追到两处根因（目的地的机器路径 + 我这版锚规则自己的嵌套错），克隆侧的最终读数在 §15.53：主检出与两份临时根独立克隆的 `--check` 全部 `rc=0`、`drifted=[]`、`rows_changed` 两侧为 0，跑完克隆自身 `git status` 为空——这一格的"跨检出能不能重算"到此是测过的，不是推定的 | `tests/unified/test_v23_clone_repro.py`、`tests/unified/test_v31_independence_cut.py`、docs/CODEX-AUDIT-ENTRY.md §15.32 |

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
| 运行 | 已核：164 端点逐路由实测（`migration/route-surface.csv`），loopback HTTP |
| 外部 Agent / 宿主真实往返 | 未做：`NOT_RUN`，不拿合成回执冒充 |
| 迁移恢复 | 已核（合成夹具与副本）：崩溃注入下旧字节不被半写；真实私有数据迁移仍 `NOT_RUN` |
| 安装态 | 已核：wheel 安装后读回通过，含随包发布的领域包校验器可载入 |
| 用户验收 | 未做：真人专业签字是 Human Gate，不由 Agent 代签 |

## 四、唯一维护位置（防止出现第二套当前权威）

| 内容 | 唯一位置 | 其他文件只做 |
|---|---|---|
| 项目身份与当前结论 | 本文件 | 引用，不改写口径 |
| 能力族与验证状态 | `migration/capability-family-register.csv` | 链接 |
| 验收子句逐条状态 | `migration/task-acceptance.csv` | 链接 |
| 来源文件去向（含未迁原因） | `migration/source-coverage-work.csv`、`migration/source-coverage-design.csv`、`migration/copies.json`、`migration/archive-object-reconciliation-20261101.csv` | 链接 |
| 阻断与延期 | `config/blocker-register.json`、`migration/deferral-register.json` | 链接 |
| 端点面实测 | `migration/route-surface.csv` | 链接 |
| 审计项闭环与逐轮实测 | `docs/CODEX-AUDIT-ENTRY.md` | 追加小节，不改写历史 |
| 执行边界与授权沿革 | `INTEGRATION_POLICY.md` | 定点放行，不整份重写 |
| 对账的**方法与输入**记录（不是行级真值） | `migration/archive-object-reconciliation-20261101.json` | 1212 个对象的逐行真值在同名 `.csv`；入口数字由 `scripts/check_project_current.py` 现算，不从本文件抄 |
| 来源历史归档处置及原运行快照 | `docs/history/sources-20261101/MANIFEST.csv` | 同目录 `MANIFEST.json` 留存当时快照；现行处置与入口数字从 CSV 逐行现算 |
| 「删掉来源仓还剩什么」的后果清单（2026-11-01 读数） | `migration/source-deletion-inventory-20261101.json` | 判断能否找回 git 历史时**只读它新增的 `status_20261102` 一节**：本轮实测它列出的镜射路径 10 条已全部不存在（0 条在位），那些恢复点已被 owner 裁定移除 |
| P1 迁移快照（**已退役**，血统件） | `migration/p1-coverage.json` | 现行真值在 `migration/capability-family-register.csv`、`migration/route-surface.csv`、`migration/requirement-traceability.csv`；它 32 个 source_keys 里 19 个没有后继行，不得据它判断当前状态 |
| 统一归档原件 | `D:\All projects\Project Archiving`（**只读**） | 只引摘要，不整包复制、不反向清理 |

## 五、下一步

上批 Windows 全量收据与改绑已在 §15.69 完成。以下第 1 项保留历轮取证说明；本次工作台改动的验证范围见审计入口 §15.70。

1. **本批仍需重取全量收据并改绑登记表。** 每一轮收紧都要再来一遍，因为收紧本身就是活代码。收据所测的那棵树只写在两处：本文开头「- 依托提交：」那一行（由 `scripts/check_project_current.py::receipt_line` 从收据现算）和 `migration/audit-item-closure.csv` 的 运行收据 / 受测候选摘要 / 测量时刻UTC 三列。本节从前抄过第三份，抄的那份在两次改绑之后就成了假陈述——外部复审在 `f616fb5` 抓到的是同类（散文抄件 与派生块 不符），这一格是它没看到但同一形状的另一处，见 §15.51。
   判据口径沿用上一轮定下的那条并且仍然成立：收据不要求点名 HEAD，只要求「收据的提交是 HEAD 的祖先，且其间每个动过的跟踪文件都是文档或生成登记表，逐个点名」；代码或测试出现在那个区间就是 `FAIL`。
   本轮记下两件事，一件结清、一件换了形状：① `migration/source-coverage-*.csv` 的**跨检出重建已实测结清**——最后一次改到生成器的提交上，同一份 `build_source_coverage.py --check` 在主检出与两份放在系统临时根的独立克隆里都是 `rc=0`、`drifted=[]`、`rows_changed {work:0, design:0}`，跑完克隆自身 `git status` 为空；曾被发布的差额（当时读数 work `2764` vs `2734`、design `4488` vs `4476`）有两个根因，`copied_index()` 的绝对路径身份判等已在 §15.33+ 改掉并由 `test_v14_registers.py` 守着，剩下的半条在 §15.52 挖出并修掉（目的地按「正在运行的检出」剥前缀，再按仓名切）。这句话现在不靠散文钉在某个 SHA 上：`tests/unified/test_v23_clone_repro.py::test_a_fresh_clone_rebuilds_the_published_coverage_populations` 每次都从当前树克隆一份到临时根，先要求无来源根时具名拒绝（`rc=3 NOT_RECOMPUTABLE_HERE`）、再要求带来源根时回 `rc=0`，它在收据人群里，所以每个被认证的提交都重测一遍；② `apps/workbench` 的 bundle 重建与产物字节已被 `scripts/check_workbench_bundle_drift.py` 现算核住（`MATCH`，`committed_digest == rebuilt_digest`），根因是通用 `build/` 忽略规则把该产物吞成看不见（§15.50）。本轮在这格上的缺口换了形状：那个工具当时能赋的具名判定（数量是上一批的历史读数，见 §15.53，本入口不重抄）里，先前只有三个真被 anything 观察到过——`COMMIT_BLOB_ABSENT`、`BUNDLE_ABSENT`、`BUILD_FAILED` 只出现在它自己的 docstring 里。现在每个可赋判定各有节点与 case：集合、数量与覆盖关系均由 `scripts/check_project_current.py` 从工具与反例脚本现算，并与本入口 §二 的 fenced 名单三方双向比对；`scripts/falsify_workbench_bundle_gate.py` 把各个态逐个摆到工具面前（Git 可见性态用一次性仓库、工具链缺席态、`BUILD_FAILED` 用一个退出非零的桩 vite、`DRIFT` 与 `UNCOMMITTED_BYTES` 用本检出的真字节并按摘要恢复、`SANDBOX_CLEANUP_REFUSED` 用真实构建加受控注入的清理拒绝），并声明它自己覆盖了哪些名字；`tests/unified/test_v33_workbench_bundle_truth.py::test_every_verdict_the_tool_can_assign_is_put_in_front_of_the_gate` 把这份声明和工具里真正能赋的判定字面量做**双向**比对，工具能赋却没被摆出来的名字会让守卫变红，声明里留着工具发不出的名字也红。两条都在本轮按下过真实的反例（合成文本一条、真文件加一个 `ELEVENTH_NAME` 一条）。
   同一批里另外三处"具名集合里有成员没人走过"的形状也各自闭合了：staleness 的五个状态由
   `tests/unified/test_v04_design_loop.py::test_the_five_staleness_states_are_all_reachable_and_two_are_not_the_absent_one`
   逐个走到并要求集合与可达集相等（两个函数层状态的红侧见 `.project-local/edits-20261106a/falsify_staleness_states.py`）；
   closure 生成器不再能把一次失败的测量绑进登记表（`_receipt()` 只接受全绿候选，被拒的逐名报在
   `red_receipts_not_bound`，`--check` 那步同样拒），并有节点用"红比绿新"的真实形状与"只剩红的就什么都不绑"两侧按下；
   `build_audit_item_closure.py` 出表前逐行核 `PASS` 必带具名未验证项，空边界即 `rc=2`。
   开跑一张收据之前先跑 `.project-local/edits-20261106a/preflight_receipt.py`（重发布六步 + 干净树 +
   13 道闸门 + 十个会被新提交悄悄改陈旧的关注节点），这是第 5、6、7、8 张各付过一次 47-50 分钟学费之后换来的顺序。
2. owner 对 `237` 条待裁决来源做批量判定（含 32 条阻断 `L10#0` 的）。
3. ~~统一归档 `1212` 个对象与融合仓的逐摘要对账~~ 已建成 `1212` 行逐条登记；
   ~~那 `1131` 个只在归档里的对象要不要按摘要迁入本仓~~ owner 已定（「确保内容全部归档到仓库」）：
   正文对象已逐字节进仓并复验摘要，件数与字节以本文件派生块的 `archive_in_repo_objects` /
   `archive_in_repo_bytes` 为准——2026-11-02 撤下 2 个含第三方预签名凭据的归档原件之后，
   进仓数比本节初写时少 2 个，这里抄死数字正是下一轮要重新发现一遍的成本来源；`344` 个位图按「截图照片去掉」排除，
   `93` 个容器包只登记摘要与成员数（最大一个 135.9 MB 超 GitHub 单文件硬限，进仓即无法推送）。
   ~~那 93 个包的长期去处待定~~ owner 2026-11-02 的「文档形式归档就行 去掉其他格式的」已经把这条裁掉：
   容器包属"其他格式"，不再考虑进仓，原件继续留在只读的统一归档里，本仓只保留摘要、字节数与成员数登记。
4. 界面与外部宿主往返仍需新的明确授权；在那之前保持 `NOT_RUN`。
5. **删除两个来源仓之前必须先回答的三件事**（本仓不替 owner 决定，也不会在未授权时动手）：
   - ~~来源仓 `.git` 历史与 LFS 载荷的镜射要指定长期去处~~ 已按 owner 2026-11-02
     「历史记录归档 文档形式归档就行 去掉其他格式的」裁定并执行：本机 `.project-local` 下的
     非文档格式镜射全部移除（`2` 个 tar 共 5.07 GB、`2` 个全 refs bundle 0.50 GB、来源仓 `.git`
     pack 副本 0.74 GB、LFS 载荷与运行库 0.32 GB、位图与字体隔离区 81,406,304 字节），
     清单在 `.project-local/runs/format-cleanup-20261102.json`。**删除时点的存活副本**是两仓各自的
     `.git`（各 3 个 pack、`96`/`23` 个 ref、LFS 对象库都在）与各自的 GitHub 远端；因此
     "删掉来源仓之后还能不能找回 git 历史"的答案现在是**不能**——历史以本仓的文档形式归档与逐条
     摘要为准，这正是该裁定选择的取舍，不是疏漏。
   - `237` 条待裁决来源与 `1131` 个归档唯一副本，删了就没有第二次机会；先判定再删。
   - **与两个原仓的切割已完成，且这一轮起由单一开关可复验**：运行面与测试面（`backend/`、`domains/`、`packages/`、
     `apps/`、`tests/`）里**没有任何一处再写出那两个仓的绝对路径**；上一轮留下的最后两个真实依赖
     （`test_v22` 用来源仓字节做主体、`test_v17` 把项目注册到宿主 WORK-LAB）已分别改绑到仓内原件与
     仓内 fixture 根。仍写出这些路径的只剩 `scripts/` 里的迁移生成器（本轮静态扫描 7 个文件）——它们的职责就是读来源，
     来源不在时必须给**具名结论**而不是崩溃或假绿。这一轮把来源根收进 `scripts/source_roots.py`
     一处解析（三个环境变量 = 开关，不改任何字节），上面那句"机制未查"因此作废：当时那份克隆读到的
     是兄弟派生拼写，而克隆恰好放在同一父目录下，读到了真实来源仓，所以为缺失场景准备的
     `SOURCE_REPO_ABSENT` / rc=3 从未触发。现在实测到的是它按设计触发（rc=3、不产出 `drifted`），
     `migrate_sources --plan` 同途。剩下的跨机缺口换成了另一件事，见 §二 同一行与 §15.30。
     删除来源仓后还有一件事必须做：覆盖登记里那 `archived_linked_in_archive` 行现在记的是「统一归档根下
     的原件本轮复验一致」，那个根一旦被删，这些行的证据必须由重发布改成「本机不存在、未复验」——
     `build_source_coverage --check` 会在重发布之前拒绝，这条线是被守卫的，不是靠记得去做。
   - 本仓的独立性以 §二 最后一行与 docs/CODEX-AUDIT-ENTRY.md §15.26、§15.27 的实测结论为准；
     凡是依赖来源仓的测试都会显式点名前置，不会静默跳过或报错伪装成通过。
6. **推送与标签（owner 2026-11-03「同时打一个标签再推」）**：第一次续推落在 `31605d7`，恢复点是附注标签 `closure-20261103`（解引用到 `31605d7bf012`）；本轮改绑与登记的提交在同一句授权下继续推同一分支。**两端当前关系一律用 `git ls-remote` 现读，不抄本行数字**：写入本行时远端 `main` = `31605d7bf012`，本地 `HEAD` = `6b0cfbfbe96f`（本地领先 5 个提交）。`--no-verify` 未使用，守卫三条检查逐条现跑（授权 head 相等、最大单文件 33082203 字节 <100MB、公开面危害 rc=0，见 §15.32）。独立性现行读数取自 **§15.32 的最终态重测**（克隆 HEAD `6b0cfbf`，三个环境变量一设即切割态、`no_bytes_rewritten_verified=True`）：克隆可跑集 25 文件，对照 `363 passed, 1 warning, 3 subtests passed in 470.33s (0:07:50)`，处理 `361 passed, 2 skipped, 3 subtests passed in 160.37s (0:02:40)`，因开关而红 0 个、只在没开关时红 0 个，10 道闸门两态全具名无 traceback。仍归 owner 的两件小事不变：那条 integration 分支要不要删（远端分支删除是新的共享状态动作，本仓不动手）、远端保持 public 还是转 private（本轮按知情后的「全部上传」执行，未擅自改可见性）。
7. **安全收尾两件（owner 侧，我不代办）**：GitHub 四条 `aws_temporary_access_key_id` 告警仍处于 open，
   关闭它们是一次安全背书动作；若要确认这些第三方 key 的现状，请走 AWS 侧核查，不要把值贴进任何会话。
   仓库侧该做的已做：两个含值的归档对象已从公开面撤下并具名登记（`QUARANTINED_CREDENTIALS`，
   摘要留档、有反向守卫），凭据扫描族清单已补全并提升为跟踪脚本 `scripts/check_public_hazards.py`，
   豁免只能来自 `config/secret-scan-adjudications.json` 里绑定文件摘要的逐条裁决。
   已推送这一事实无法用删文件撤销——见 docs/CODEX-AUDIT-ENTRY.md §15.28。
8. **云端审计第二批（N17 静默默认族 + 来源覆盖身份）之后仍然开着的口子**（现读，勿当已完成）：
   N05 仍是 PARTIAL——Linux 原生复跑 `NOT_RUN`（本机无 Linux 解释器，远程 CI 需 owner 另行授权）。
   §15.35 点名的两条本仓自己的口子（`backend/v1.py` 行号注释、`acceptance`/`data_origin` 静默）已收口；
   本批把请求体与查询面上其余 8 处静默默认改成具名 400（actor / expected_version / input_refs /
   expectedDigest / offset·limit / 两处环回门 / `produced_at` 拼写 / `plan_candidate` 六个列表字段），
   10 支反证逐支点名红、还原逐字节相同。**本批新查清但没收口的三处**：
   (a) `producedAt` 与 `produced_at` 都是"缺席即不检查"，省略生产时刻可绕过 `RESULT_STALE`，
   设计面与 WORK 面（`repair_verification.validate_external_result`）当时并不同形——work 面把这一项
   列为必填，缺了就 422；只有设计面是静默跳过。设计面现已收口：缺席不再是"没比较"，而是
   `binding.staleness_assessment` 的具名状态，随 201 回执发布（CURRENT / STALE / 三类
   NOT_EVALUATED_*）；把必填加到设计面是对**外部工具交付合同**加严，需 owner 定，不由执行器代答；(b) `_query_params()` 仍用 `dict(parse_qsl(...))`
   塌缩重复 GET 参数，N02 在任务面修掉的同一件事在 observer/search 面上还在；(c) 全量收据里那
   1 条 `SyntaxWarning`（`<unknown>:5: invalid escape sequence '\ '`）来自覆盖登记器 `ast.parse`
   的一份源文本，改它要动 `tests/`，而收据后的允许改动名单不含 `tests/`，故留给下一批
   （定位法：`python -W error::SyntaxWarning`）。登记抖动也记着：`source-coverage-*.csv` 的
   `authority` 列一度是 `scripts/build_source_coverage.py:NNN` 这种自引用行号，builder 每加一行就让它们
   集体位移（值由现算，不是说谎）；已改成符号写法并与 `resolve_authority_cite` 的判据同批收紧，
   行数不在这里抄——抄一次就要重新发现一次。两项**按延后写而不是抹平**：小游戏领域包（13 包里唯一
   `INVALID`；校验器的理由分两类，一类是信封没声明 `files.*`（其中一部分元素其实在磁盘上，缺的只是声明），
   另一类点名的元素在磁盘上根本不存在，只能由真人写或由真实运行产出——枚举与条数由
   `test_v24` 现算，登记在 `migration/deferral-register.json` 的 `design.minigame_domain_pack`；
   该包的迁移记录是 9 条逐字节相同的来源复制件，任何改动都要走声明返工 +
   台账补采，那是 owner 的决定而不是执行器的）与 workbench 离线构建（曾记为 `picomatch`
   `MODULE_NOT_FOUND`、需网络安装：实测依赖闭包在本机的 npm 存储里齐备，构建可离线跑且两次
   摘要相同，真正的原因是该产物被通用 `build/` 忽略规则挡住了 Git 的视线，已按 §15.50 收口）
   ——包与检查都没删。后续批次里已经收口的三件不再列为待办：重复 GET 参数现在被
   `_query_params()` 具名拒绝（五个 GET 面共用同一判据，N02 在任务面修掉的同一件事不再只在任务面成立）、
   覆盖登记器 `ast.parse` 的那条 `SyntaxWarning` 已消、`source-coverage-*.csv` 的 `authority` 列改成
   `file::name` 后由 `resolve_authority_cite` 与 v14 节点双向守着。
   引用这一族到此为止的可查面：散文与登记里剩下的行号由
   `scripts/measure_citation_population.py` 的两个模式现查（自有散文 `--check-own-cites`、
   登记发布锚点 `--check-register-cites`），不再靠"谁记得去看"。自有散文那一面含仓库根的 `.md`
   与 `pyproject.toml`——安装树布局的理由写在 pyproject 的注释里，用行号指本仓代码，之前没有任何东西
   重算过那几条。人群面按形态分列文件数（`files_with_account_mentions`、`files_with_absolute_paths`、
   `files_with_account_mention_and_path`、`files_with_line_cites`）："含账号名的文件"与"含机器绝对路径的
   文件"是两个不同人群，前者才是 218 那一格，两者的交集才是 168 那一格；拿一个数去核另一句话必然对不上。
   自有散文那一面还含 `docs/` 第一层（我们自己的审计史），它里面两条不再成立的锚点是**具名声明**下来的，
   不是改写的：已提交的历史读数不回改。声明与许可豁免都在 `config/citation-exemptions.json` 一处，
   工具与守卫共读同一份数据，判据仍各写一遍；清单文件缺失是**拒绝判定**，不是"允许一切"。
   两个 `--check` 模式现在返回判据（有未声明的损坏、或清单里有过期豁免即非 0），"我跑过了"不再等于"没问题"。
   真人/owner 项未动：未决与个人决定项按上面派生数读（正文不抄数，抄一次就要重新发现一次）、L10#0 验收门仍
   `REFUSED`、L20#0 真实宿主、真人专业签字、模型推理、真实私有数据迁移、L00#2 出网隔离、推送与
   远程 CI、来源仓删除与告警、GitHub 四条 key 告警、机器路径守卫的人群。最后一项现在是有闸门的分类而不是
   一句"未分类"：非冻结面上只剩 `config/adapter-registry.json` 的 4 处探测绝对路径（由"路径旁边必须仍是
   未探测/未合格"的相邻性规则管），其余落在冻结来源输入与逐字节复制件里——动它们等于改写来源记录，
   要 owner 决定；把账号名**或本机的绝对路径**写进本仓自有文件会被节点当场判成泄漏——两个形态都扫，
   因为 token 判据大小写敏感而路径判据不是，小写拼法的路径正是从自有测试夹具里抓出来的那一条。**本批推送状态**：已按 owner「推送吧」+「合并并打标签」推到
   `origin/audit/backend-closure-20261103`、`--ff-only` 并入 `main`、打注释标签 `closure-20261104`，
   PR #1 自动标为 MERGED（远端头用 §开头那条命令现读；授权记录按 `head_commit` 绑定被推的头）。
   发布 Release、改可见性或分支保护、删分支
   都不在那两句授权里，未动。

   **#25–#33 的逐轮实测从 docs/CODEX-AUDIT-ENTRY.md §15.40 起逐节追加**（append-only，
   不回头改已提交的读数）。
   上传状态不写在本文件里——分支头的现值每推一次就变一次，要用 `git ls-remote origin refs/heads/main
   refs/heads/audit/backend-closure-20261103 refs/tags/closure-20261105^{}` 现读（§15.44 定的规矩）。
   锚点这一族到此收口：`migration/source-coverage-*.csv` 的 `authority` 列、
   `migration/api-contract-check.json` 的 `handler位置` 与 `migration/requirement-traceability.csv`
   的 python 位置列都是 `file::name`；仓库自身状态改由 `repo:branch` 向 git 现问，登记不再把
   `.git/` 里的字节当实现位置（分离检出时那种引用会绿着说假话）。
   下一格起手项：`#36` 与 `#37` 已在本格收掉，本仓可自修的后端项到此是"每个数能现查、每个判据能失败"
   这一状态，剩下的都带外部条件——
   小游戏领域包要真人写设计内容（元素枚举与条数由 `test_v24` 现算，登记在 deferral 册的
   `design.minigame_domain_pack`）、workbench 离线重建的依赖闭包要在有本机 npm 存储的机器上才起得来
   （构建本身实测可离线跑，产物与漂移判据已在本仓）、
   `producedAt` 改成必填要 owner 定外部工具合同、Linux 复跑（N05 因此 PARTIAL）、以及上面逐条点名的
   真人/owner 项。引用这一族的教训留在闸门里而不是只留在话里：人群从 `git ls-files` 现取
   （手工清单曾漏掉 `requirement-traceability.csv`，也漏过 `docs/history/`），读不到的跟踪件必须点名
   （深路径上的一个冻结件曾被普通读当成不存在，于是分母少一格），账号名人群不得把公开仓库主名
   `DTALEX66` 算进来，别人的名字（大小写不同的 `Alex …`）也不得算成本机账号；文件数必须说清是哪个
   形态、哪个分母，否则同一个句子里的两个数会互相顶掉（§15.45 的 218 与 168 就是这么分家的）。
   清扫面已补齐：收据自己的 `--basetemp` 根会被扫。
   其余人群不变：真人/owner 项、`237` 未决 + `32` 个人决定项、L10#0 验收门 `REFUSED`、
   L20#0 真实宿主、模型推理、真实私有数据迁移、L00#2 出网隔离、来源仓删除与告警、GitHub 四条 key
   告警、Linux 复跑（N05 因此 PARTIAL）。

9. **上一批按名字交下来的四件事，现在的落点**（逐条以文件与符号为准，前三项读数见 §15.57；
   长路径修复及其反例见审计入口最新追加条目）：
   - ✅ `scripts/falsify_workbench_bundle_gate.py::run_tool` 的 `NODE_ABSENT` 一腿：种植前先数提供者，本机实删 2 条；
     没得可删时返回本脚本自己的具名拒绝 `NODE_PROVIDER_NOT_REACHABLE`（rc 10，不进 `VERDICT_CASES`，
     因为那张表声明的是**工具**能发的判定），并在旧字节上按下过"照样报 OK"的那一侧。
     守卫节点在 `tests/unified/test_v33_workbench_bundle_truth.py`。
   - ✅ raster 夹具的 Windows 路径预算：`tests/unified/test_v24_capability_evidence.py::_staging_root`
     自己花钱买预算——够短不动、超预算换到临时根之下、连最短根也放不下才 `PATH_PREREQUISITE_UNMET`
     且不残留。同一台机器同一条深 `--basetemp` 的前后对照：旧字节 `1 failed`
     （`WinError 3`，被拒的那条 307 字符），新字节 `1 passed`。本机 `LongPathsEnabled=0x0`（现读注册表）。
   - ✅ 残骸树：两处被当成一件事的东西分开了。① `tests/conftest.py::CLONE_NAME` 第一版选不到任何
     `awlclone-<pid>-<purpose>` 名字，所以"清扫"从未碰过它们；② "清不掉"不是权限而是路径形式——树里
     有越过 260 的重建 staging 路径，普通 Win32 路径连遍历都失败，`_win_long_safe()`（仅 nt）走通后
      证明给出 None。`remove_sandboxes` 现在先检查目录遍历、文件读取、链接和各条目删除权限；检查不过报
      `<name>:REFUSED(原因)` 且不开始删。检查后权限或目录仍可能变化；依赖父目录权限即可删除的 Windows
      条目也可能被保守拒绝，不能把这一时点检查称为无条件保证。
     回收读数：190 个目录 1011.55 MiB → 剩余 0，拒绝 0、失败 0、回收 100.0%。
      后续复核发现克隆退出回调及其他清理出口曾绕开检查，现已接入同一拒绝门；新克隆使用唯一目录，
      不清理旧同名目录。会话清扫还要求目录由当前进程创建且文件系统身份未变，避免选中并发进程的目录。
   - SQLite 长路径诊断已在存储层实现，Windows 长路径与拒写场景已纳入正式全量回归；已有数据库不会再因普通路径不可达而被当成空列表。
     错误分类依据同一路径的系统访问对照与权限探测，不在派发层按长度猜。长路径与短路径拒写的实测和
     错误实现的反例见审计入口最新追加条目；统一后端启动时也对长路径和存储不可用分别给出具名错误。
     修复提交与全量收据见本页「依托提交」；验收登记与终端审计记录见审计入口 §15.69。
   - 🚫 本机一次合成权限测试留下拒绝恢复的隔离文件；这是本轮执行造成的，不是用户数据库。
      具名阻断和后续处理条件在 `config/operational-blockers.json`，验收门必须如实挡住；不得绕过权限拒绝。
   操作顺序上的硬规则保留并且又救了一次：**开跑全量收据之前先跑 `preflight_receipt.py`**
   （按依赖顺序重发布六步 → 要求干净工作树 → 13 道闸门 → 十个"会被新提交悄悄改陈旧"的关注节点）。
   第 10 张收据之前它 NO-GO 一次，拒的是"`cce0218` 之后又改了 v23 的拒绝面，而 `tests/node-census.json`
   里的 sha 停在改动之前"——`build_test_census.py --check` 只查"少没少"，读不出这种差额，收据那侧会
   把它算成 `register_drift`。此前第 5、6、7、8 张各为一次编排错误付了 13 到 50 分钟。
