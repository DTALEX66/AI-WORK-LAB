# AI-WORK-LAB 本轮融合执行策略（LOCAL_ONLY_NO_REMOTE_ACTIONS）

版本：2026-10-29 R1（由本地后端融合执行任务在 P0 写入）
依据：`docs/archived-handoff-20261029/02_ZCODE_本地后端闭环提示词.txt` §0 与
`docs/acceptance/20261029/09_任务分期与验收.json`；用户 2026-10-29 会话内补充决定见文末。

## 1. 执行边界

| 项 | 状态 |
|---|---|
| 远程仓库写入（push/force-push/远程分支/标签/PR/Release） | **禁止**；2026-10-31 owner 会话内决定对**首次上传**与**仓库描述更新**放行（见 §6），force-push / 改历史 / PR / Release 仍禁止 |
| 云构建 / 远程 CI / 远程部署 / 发布 | **禁止**（§6 的首次上传不含云 CI 触发、部署或发布） |
| 任何渠道上传项目、数据、日志、任务包（API/网盘/邮件/消息） | **禁止**；§6 只放行 Git 首推到 owner 自有远程仓，日志与运行库仍只落 `\.project-local\` |
| 自动 clone/fetch/pull | **禁止**（§6 不含 fetch/pull：远程仓当时为空，无合并来源） |
| 包下载 | 默认禁止；**用户 2026-10-29 会话内明确改为“缺工具可以下载”**（见 §4） |
| 遥测 / 崩溃上报 / 云索引 / 远程执行 / 自动 Agent 派发 | **禁止** |
| 本地 loopback HTTP（127.0.0.1 绑定） | 允许（统一后端验证必需） |
| 本地分支创建 / 目标仓源码修改 / 本地验证 | 允许 |
| 默认 commit / 合并 main / 重写历史 | **不执行**（工作树用基线清单+SHA-256 绑定）；**首次 commit** 由 §6 放行，重写历史仍不执行 |
| WORK-LAB、DESIGN-LAB 来源仓 | **只读**（状态、冻结字段、历史、本机作品不得改动） |
| AAOS、ASTRYN | 不在写入范围 |
| E:/F: 盘 | 无精确路径授权不访问 |

## 2. 出站隔离声明（如实记录，不夸大）

- 本轮执行策略禁止联网外传；所有 Git 操作均为本地。
- **未证明系统级出站隔离**：未安装/未配置防火墙规则、进程沙箱或容器隔离。
- 执行本任务的模型为云端模型（ZCode 会话模型），发送给模型的上下文可能离开本机；
  提示词与 Git pre-push hook 不能阻止该通道。此限制如实登记，不宣称已消除。
- ZCode 客户端自身的遥测/索引行为无法在本轮完全确认关闭；已确认的边界：
  本任务未主动调用任何网络上传命令，未执行 git push，未创建远程资源。

## 3. 防误操作 pre-push hook

状态：**待设置**（设置前先检查并保全本仓现有 hooks 与 core.hooksPath；只在本仓内变更，
提供恢复记录；此措施仅防误操作，不代替出站隔离，不覆盖 API 上传）。

## 4. 用户会话内补充决定（2026-10-29，优先于任务包默认）

1. 用户确认 `D:\All projects\DESIGN-LAB`、`D:\All projects\WORK-LAB` 本地内容**多于云端提交**
   → 保留本地现状为迁移来源，不回退到历史锚点；锚点 9882a89c（DESIGN）/ a8cc2fb（WORK）
   仅作研究参照，本地增量（锚点→HEAD 差异 + 未提交改动）单独成册。
2. 用户指认共用外置库索引位于 `D:\All projects\OS External Configuration`
   （00-registry/project-tool-index.yaml 等）→ 已勘察登记。
3. 用户明确「缺工具可以下载」→ 允许为缺失工具执行**最小必要下载安装**；
   每次下载记录工具名、版本、来源、用途。核心后端仍优先标准库与本地已有依赖。

## 5. 数据边界

- 真实凭证、原生认证库、私有会话、API key、模型权重、用户作品：不入 Git、不复制。
- 数据迁移只用：用户批准的工作区副本、既有公开样例、合成夹具。
- 审计与运行产物只落在 `D:\All projects\AI-WORK-LAB\.project-local\`（非云同步目录）。

## 6. 用户会话内决定（2026-10-31）— 首次上传与仓库描述更新

Owner 原话（逐字）：「完成后上传到仓库  更新描述」。这是会话内指令，无外部任务包、无源哈希，
按 §4 的先例登记；本节只**定点放行**下列三个动作，其余边界不变。

放行的动作：

1. 对目标仓做**首次 commit**（此前 HEAD unborn，候选全部是未跟踪文件）。
2. 首次 **push** 到 owner 自有且当时为空的远程仓 `DTALEX66/AI-WORK-LAB`（HTTPS/SSH 由本机
   既有 GitHub CLI 凭据提供，本仓不读取、不打印、不复制任何凭证明文）。推送对象是当前工作分支
   `integration/local-fusion-20261029`，不创建 PR、不合并、不打标签、不发 Release。
3. 更新该远程仓的**仓库描述**（GitHub About），如实写明「融合候选、QODER 自测完成、
   待 Codex 独立复审、不是已发布产品」。

不放行（继续禁止）：`--force` / `--force-with-lease`、改写已推送历史、`git fetch/pull/clone`、
云 CI 触发、部署与发布、把 `.project-local\` 内的数据库/日志/证据/任务包上传到任何渠道。

### 授权追加：2026-11-02 全部上传、双端一致、分支收敛到 main

Owner 原话两次：「先全部上传  双端仓库保持一致   该合并的合并」，随后「没问题就把分支合并到主线啊」。
放行的动作，逐条限于此：

1. 把本地 `main` 与当时的工作分支推到 `origin`（同一提交），并推送本轮三个标签。
2. 把远端默认分支从 `integration/local-fusion-20261029` 改为 `main`。
3. 核对两指针互无独有提交、三个标签所指提交均可从 `main` 到达后，**退掉那条分支**（本地与远端），
   恢复点是 `main` 的尖端；这是一次可恢复的共享状态动作，不删任何提交对象。
4. 刷新 GitHub 仓库描述为当前实测状态。

不放行也不被这次授权覆盖：`--force`、改写已推送历史、删除 `D:\All projects\WORK-LAB` 或
`DESIGN-LAB`、把远程仓改可见性（保持 public 是 owner 知情后的选择）、发布与部署、上传 `.project-local\` 内容。

推送方式：不使用 `--no-verify`。`.git/hooks/pre-push` 从"一律拦截"改为"仍执行检查并要求授权记录"的守卫，
授权记录必须把 `head_commit` 绑到被推的那个提交；换提交时先证明增量只在
`docs/`、`migration/`、四个根 `.md` 与两本生成物登记之内，否则守卫继续拦。

防误操作 hook 的处置：pre-push hook **不删除、不用 `--no-verify` 绕过**。做法是按 SHA-256
登记后把原文件临时移出 `.git\hooks\`，完成这一次授权推送后再逐字节放回原位并复核摘要——
即 §3 的「防误操作」作用在推送之后立即恢复，本节不把它当作出站隔离证据。

推送前的机器可读审读（逐文件现算，数字只写在证据 JSON 里，不手抄）：
`.project-local\push-20261031\prepush-hazard-scan.json`（凭证形态命中数）、
`public-exposure-scan.json` 与 `personal-identifier-detail.json`（个人标识与真实邮箱）、
`candidate-before-doc-edit.json` / `candidate-after-regression.json`（候选摘要与逐文件差）、
`push-state-*.json`（分支、提交、树、hook 摘要、远程回读）。

公开性后果（如实声明，不轻描淡写）：该远程仓可见性是 **PUBLIC**，首推后候选内容可被公网读取与
索引。判定依据是逐文件扫描而非印象：凭证形态 0 命中；真实邮箱 0 个（首轮把
`…@1440.png` 这类文件名误判为邮箱，已在第二轮过滤）；用户目录绝对路径只出现在
`config/adapter-registry.json` 与 `packages/contracts/schemas/workflow/software-update-postflight.schema.json`
两处，而这两个文件在 owner 自有的公共来源仓 WORK-LAB 中已被 Git 跟踪且与 HEAD 无差异，
因此本次上传没有新增该标识的暴露面。两个来源仓同为 PUBLIC。

仍然成立且未被本节改变：系统级出站隔离未被证明；云端会话模型的上下文可能离开本机；
来源仓只读；E:/F: 盘不访问；真实用户数据迁移、真实宿主写入、模型推理、外部执行器资格、
STITCH 前端、真人签字仍按 `docs/CODEX-AUDIT-ENTRY.md` §5 的 NOT_RUN/BLOCKED/DEFERRED 记录。

### 授权追加：2026-11-03 续推 main 并打一个恢复点标签

Owner 原话：「同时打一个标签再推」——在 §6 上一节那次「先全部上传 双端仓库保持一致」仍然成立的前提下，
这一句放行的是两件事：把本地 `main` 的新尖端再推一次，以及**创建一个标签并推送它**。标签是一次新的
共享状态动作类型，所以单独记：

1. 推送 `main`：本轮第一次续推是 `ff34884..31605d7bf012`，远端 `refs/heads/main` 现读
   `31605d7bf012`；其后的改绑与文档提交在同一句授权下继续推同一分支，最终读数记在
   `docs/CODEX-AUDIT-ENTRY.md` §15.32 与 `.project-local` 的推送授权记录里，不在这里抄第二遍。
2. 创建附注标签 `closure-20261103`（标签对象 `dfa9051b8979`）并推送，解引用指向
   `31605d7bf012`；它是本轮的恢复点，标签信息里写明它取代 `cut-independent-20261102` 那条已被
   §15.29 作废的读数。
3. 推送方式不变：不使用 `--no-verify`；`.git/hooks/pre-push` 三条检查现跑——
   `push-authorization-20261102.json` 的 `head_commit` 等于被推提交、最大单文件 33082203 字节 < 100MB、
   公开面危害 rc=0：扫 7284 个跟踪文件，findings 17（adjudicated 6 / example-literal 11 / unadjudicated 0），blocking 0。换提交时增量若离开 `docs/`、`migration/`、`config/`、根 `.md`
   与生成登记表，守卫继续拦，除非那部分代码由一张 `failed==0` 的收据覆盖且收据提交是 HEAD 的祖先
   （本轮即是这种情形，收据头写进同一份授权记录的 `code_delta_covered_by_measurement`）。

不放行的仍然不放行：不改写已推送历史、不移动或删除已推送标签、不 `--force`、
不删 `D:\All projects\WORK-LAB` 或 `DESIGN-LAB`、不改远端可见性（保持 PUBLIC 是 owner 知情后的选择）、
不发布、不部署、不上传 `.project-local\` 内容、不触发远程 CI。
标签 `closure-20261103` 之后若 `main` 又前进，**不重打这个标签**；新的恢复点用新名字。

实测细节与推导过程记在 `docs/CODEX-AUDIT-ENTRY.md` §15.32（含推送后第一次刷新暴露的假绑定、
以及测试沙箱跨会话累积的成因与夹具）。

### 2026-12-21 集成分支版本化推送校验

Owner 批准恢复可审计的推送校验；本批只可将经过检查的归档和门禁候选快进到 `integration/aiwork-current`。旧本机 hook 未恢复；下列是替代流程，不把历史 §6 的授权、收据或文件摘要当成本批有效。主线、归档分支、标签和发布不在此流程的授权范围。

- [校验器](scripts/check_push_gate.py)只读检查单一直接快进：绑定仓库、分支、远端旧 SHA、当前干净检出的新 SHA 和树。任何变更都应重新绑定证据；扫描未读完、敏感信息未处理、单个文件达到 100 MB 或缺有效授权/受测回执，一律拒绝。
- 验证日志与授权文件留在本机或隔离环境，不提交、不外发。操作人根据当批 Owner 决定创建 `aiwork.push-authorization/v1` 记录（`repository, ref, candidate, base, expires_at, authorized`）。JSON 不会自行证明用户身份，也不能替代 Owner 授权。独立运行覆盖新增代码和包内容的测试，保留原始报告；`aiwork.push-receipt/v1` 记录 `candidate, base, tree, failed, checks`，其中 `governance_tests`、`wheel_parity` 的 `exit_code, report, sha256` 分别绑定本批真实报告。每份报告使用 `aiwork.push-check/v1`，正文也必须声明同一 `candidate, base, tree`、对应检查名、零退出码和至少一项已验证断言。
- 普通 Git 操作可在**独立检出**先记录现有 `core.hooksPath`，检查无其他已用守卫后设置 `git config --local core.hooksPath .githooks`，并设置 `AIWORK_PUSH_AUTHORIZATION`、`AIWORK_PUSH_RECEIPT` 为授权和回执文件的绝对路径；`AIWORK_PUSH_PYTHON` 可指定经核实的 Python。不要覆盖他人 hook 或改全局 Git 配置。不使用 `--no-verify`。
- 云端仅在同一精确提交上执行 `python -B scripts/check_push_gate.py --candidate <新SHA> --expected-base <旧SHA> --authorization <授权文件> --receipt <回执文件>` 通过后，才可用官方 GitHub 连接更新已核对的集成 ref。更新前重读远端旧 SHA，禁止强推；更新后读回新 SHA、父提交与树。该脚本是出站操作门禁，不宣称是 GitHub 服务器强制保护或系统级出站隔离。

### 授权追加：2026-12-21 本轮收口上传（集成分支版本化推送校验流程下）

Owner 原话（逐字）：「完成本轮 停止任务 该上传的全部上传」。这是会话内指令，无外部任务包、
无源哈希，按 §4 的先例登记；本节只**定点放行**下列动作，其余边界不变。

放行的动作：

1. 把本轮候选提交快进到 `refs/heads/integration/aiwork-current`。候选是
   `932956f097193fb25210023ca28bb326acfe0c1b`，其父提交正是该 ref 的当前尖端
   `912b7946a3c8933c0dcb6054615d574bbd47a251`（单一直接快进）。本轮先读了远端：
   远端当时只有 `main`（`0de0bb1`）、`archive/aiwork-history`（`d162dba`）、
   `integration/aiwork-current`（`912b7946`）三条分支。
2. 走完上一节（2026-12-21 集成分支版本化推送校验）的流程：生成
   `aiwork.push-check/v1` 报告与 `aiwork.push-receipt/v1` 收据、生成
   `aiwork.push-authorization/v1` 授权记录、`scripts/check_push_gate.py` 通过，
   然后才用官方 GitHub 连接更新那一条 ref。更新前重读远端旧 SHA，禁止强推；
   更新后读回新 SHA、父提交与树。
3. 授权记录与收据留在本机 `.project-local/`，**不提交、不外发**。

不放行的（继续禁止）：`--force` / `--force-with-lease`、改写已推送历史、
删除或移动已推送标签、`main` 的快进并入、PR、Release、发布、部署、触发远程 CI、
上传 `.project-local/` 的任何内容（数据库、日志、报告、截图、任务包）、
改动远端可见性。

本轮同样未做、也不在授权范围内的：启动任何真实宿主（Adobe）或外部模型、
签真人验收、读真实私有库或凭据、访问 E:/F: 盘。

本批候选的实测依据（留在本机，不入 Git）：

- 隔离安装验证 `scripts/verify_isolated_install.py`：`overall=PASS`，
  `failed_required=[]`、`blocked=[]`；三类结果分开读：
  `source-audit` 3 pass（仓库自身的引用守卫在**同 SHA 的完整独立检出**里 16 passed）、
  `installed-behavior` 15 pass（含新增的 `runtime-origin`：
  `runtime_origin=packaged` 且 `bundle_origin=packaged`）、
  `environment-health` 1 pass。
- 公开面危害扫描 `scripts/check_public_hazards.py --check --commit <候选>`：
  954 个跟踪文件全部读完，findings 5（全部 example-literal），`blocking` 0，rc=0。
- 工作台前端：按 `config/rebuilt-artifacts.json` 声明的 vite 6.4.6 与
  `package.json` 的 typescript ~5.6.3 在隔离目录重建，两次独立构建摘要逐字节相同；
  `scripts/check_workbench_bundle_drift.py` 判 `MATCH`、rc=0。

<a id="owner-reuse-first-20261225"></a>
### 2026-12-25 Owner 补充：成熟开源方案优先与自研例外

Owner 本轮明确：“加一个任务 AIWORK项目也这样做 更新到权威里”，即在独立 AIWORKLAB / AI-WORK-LAB 项目同样执行成熟开源方案优先、合法复用、迁移和必要复刻、自研最后的原则。本节只更新该项目实施方法与公开权威文档；不恢复已冻结的项目开发，不改变当前 R11 源码候选状态、能力、数据或已有未完成项，不授予安装、执行、调用模型或真实专业宿主等新的权限。

- 对每项能力先核现有合格实现、已登记供体及真实接口，已满足者直接复用。未满足时必须先调研、比较并核实成熟开源项目、可合法复用的模块、组件库、算法、工具、技能、插件以及官方开放协议/API/SDK/CLI/MCP 等；选择满足实际功能、稳定性、兼容性、许可、安全、成本、维护和本地运行边界的方案。优先直接引入经过验证的组件/模块或以薄适配复用正式接口，必要时按模块迁移；不因已有东西可自研而重复建设，也不强制替换已稳定合格的成熟方案或进行无明显价值的高成本迁移。完整上游项目仅在实际必要且不破坏统一工作台、合同和权限边界时考虑，不能把整套专业软件或另一 Agent 平台默认搬进 AIWORK。
- 代码、资产、算法、组件和模型许可分别核实；本仓 MIT 不自动覆盖外部项目和传递依赖。记录固定上游链接、版本/提交、源路径/blob/摘要、作者署名、许可证/SPDX/NOTICE、依赖锁定与传递许可闭包、安全及授权评估、实际使用落点、模型或素材独立条款。许可不明或不兼容时，仅按允许的公开规范、开放接口和行为参考，选择合适替代或合法独立复刻；不得复制未获授权的源码、资产、模型权重、付费服务或绕过授权。确无满足实际必要功能和兼容、安全、许可、维护要求的成熟方案时，才对剩余缺口最小自研，登记比较结果、理由、未覆盖部分、实际接口及回退；复杂未达资格项留既有未来扩展，不用表面替代冒充完成。
- 项目定位保持：专业设计、制图、视频、生成、3D/2D 和 Agent 自身执行均交给外部专业宿主或 Agent；AIWORK 负责灵感与需求整理、提示词资产和版本、工具/插件/技能/规则资源、任务交接、固定成果回收与审稿、过程证据、版本比较、治理和验收。创意成果画布适合统一审阅固定媒介版本，Agent 治理仍是独立任务/流程/证据/授权界面，不能强行做成同一种画布。成熟治理能力优先适配，按真实模型和外部 Agent 的能力与可观察证据决定约束强弱；不伪造执行、许可、预算或费用。前端延续白橙桌面工作台（可选专业审稿预设），普通桌面窗与全屏实测、不另建移动或专门窄窗口版；统一现有正式入口，前后端不另建第二业务系统或数据库。AAOS 为独立项目，只通过明确授权、固定版本的知识引用合同连接，不迁入 AAOS 整套平台、真实库或私有资产。
- 采用证据沿现有 `migration/copies.json`、能力/验收寄存器、`apps/workbench/vendor/`、对应来源/许可证登记和 `docs/CODEX-AUDIT-ENTRY.md` 实际记录；复用方案比较只是研究，不是运行或验收资格。已下载、已接入源码、安装、授权、真实运行、真人专业验收分别核实；使用同候选真实前后端、构建字节、权限反例、固定版本、持久化/重启、失败与回退证据，不改变现有测试与门禁。优先共享锁定依赖、现有合格产物与项目隔离目录的增量复验，不重复全量 clone、模型、运行时、专业宿主、缓存或构建输出；真实数据、凭据、私有会话、用户作品和大型运行产物不入公开仓库，不为本原则改变既有权限。
- 本次只允许将本原则和必要导航的公开文档增量更新到现行 `integration/aiwork-current`，按本文件既有集成分支版本化推送校验流程核对精确候选；不动 `main`、`archive/aiwork-history`、标签、发布、远程 CI、真实数据或其他项目。无本次开发/验收发生，不改历史审计状态、旧绑定收据或能力资格。
