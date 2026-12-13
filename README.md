# AIWORKLAB / AI-WORK-LAB

> 当前状态、能力和未完成项**只有一个入口**：
> **[PROJECT_CURRENT.md](PROJECT_CURRENT.md)** — 先读它，再读其他任何文件。
> 项目级执行规则见 [AGENTS.md](AGENTS.md)，执行边界与授权沿革见 [INTEGRATION_POLICY.md](INTEGRATION_POLICY.md)。

AIWORKLAB 是本地个人 AI 工作台。设计与维护工作流合并在同一工作区，可交接材料、回收结果、评阅版本并保存验收证据。

## 五分钟跑起来（本地，不联网）

```bash
# 1) 初始化工作区（幂等：只写一个"归属项目"标记；标记已存在就一字不改，也不碰别的文件）
python -m backend --init

# 2) 起后端：token 从 stdin 读，不进命令行、不落盘。缺这一步标记时服务不会自己造工作区，
#    而是回一条 WORKSPACE_NOT_INITIALIZED 的 json 与 next_action（这是新克隆上的第一步）
python -c "import secrets; print(secrets.token_hex(32))" | python -m backend

# 3) 真实 HTTP 启动探测：统一面 + 兼容面逐个路由读回，打印一条 json 判定
python scripts/boot_probe.py

# 4) 顶层入口防漂移：根入口引用的路径与数字，逐条与寄存器现值比对
python scripts/check_project_current.py --check

# 5) 全量回归（耗时以本机实际运行为准）
python -m pytest tests/unified tests/legacy -q
```

使用 Python 3.11 或更高版本。新检出不附带本机虚拟环境；若已创建 Windows 虚拟环境，可用
`.venv\Scripts\python.exe` 替换上面的 `python`。下面的 PowerShell 示例假定该解释器已经可用。

### 打开任务交接工作台

在仓库根目录运行以下 PowerShell 命令，打开启动输出中 `workbench` 给出的本机地址，进入 AIWORKLAB 总览。从总览可新建设计任务或维护任务，侧栏的「任务交接」可打开已有项目与任务。

```powershell
.\.venv\Scripts\python.exe -m backend --init
.\.venv\Scripts\python.exe -m backend --workbench
```

在「任务交接」选择或创建设计项目和方案，填写任务材料与验收要求。下载任务包并亲自交出后，点「我已交给执行者」。
收到 PNG 或 JPEG 原件后导入对应任务，运行技术核验。退回意见会随下一轮任务包导出。再次启动服务后，使用同一工作区即可打开历次交付。

专业验收由评阅人在本机终端签字。运行下面的命令，按提示填写界面「登记专业验收」显示的结果编号，再把输出的 `APPROVAL_MINTED` 编号填回同一版本。如使用了自选工作区，请将第一行的 `workspace` 换成该目录。

```powershell
$approvalRoot = Join-Path 'workspace' '.project-local/ai-work-lab'
$resultId = Read-Host '结果编号'
.\.venv\Scripts\python.exe scripts/human_approval.py --store (Join-Path $approvalRoot 'unified.sqlite3') --ledger (Join-Path $approvalRoot 'human-approvals.json') --result-id $resultId
```

### 维护任务交接

从总览的「工作与维护记录」打开任务，或选择本机工作项目创建维护任务。填写复现材料和验收要求后，可单独下载任务说明。生成并下载维护任务包后，填入已获本机授权的编号。实际交出任务包后，登记与执行者约定的目标版本。

收到维护结果 JSON 后导入并运行技术核验。任务页保留每次核验及证据，重新打开后可以再次下载原任务包。

### 查看用量估价

在所选工作区的 `.project-local/ai-work-lab/observer-pricing.json` 保存报价清单，文件内容为 JSON 数组。每项填写 `provider`、`model`、`source`、`observed_at`、`valid_until` 和 `billing`。提供方和模型须与用量样本完全一致，同一组合只填一项，时间须为带时区的 ISO 8601 时间。按量报价使用 `billing: "metered"`，并填写三字母 `currency` 和每百万 token 的 `input_per_million`、`output_per_million`。订阅报价使用 `billing: "subscription"`。

在总览点「读取用量估价」。金额只采用报价有效期内可核实的输入和输出用量。报价到期、订阅计费或样本覆盖不全时，界面显示对应状态。

Observer 的本机 API `/api/work/observer/evidence-range` 支持 `view=workflow-envelope`。提供已登记证据目录内的文件绝对路径 `handle` 和预期 `expectedDigest`，即可读回小于等于 64 KiB 的工作流证据封套摘要。返回的状态和等级来自封套声明，引用的产物仍需逐件核验。

### 离线备份与恢复工作区

先完全退出工作台并停止此工作区的后台任务和外部写入。用启动工作台的同一 Python 环境执行：

```sh
python -m backend.workspace_backup create "原工作区路径" "新备份目录"
python -m backend.workspace_backup verify "备份目录"
python -m backend.workspace_backup restore "备份目录" "新工作区目录"
python -m backend --workspace "新工作区目录" --workbench
```

备份与恢复均不覆盖已有目录。工具逐文件核对大小与 SHA-256，并用 SQLite 检查三个工作台数据库。
此版本只支持默认工作区布局；备份包含工作区标记和 `.project-local` 内的文件，包含可能敏感的本地数据，
未加密，不要公开分享。工作区之外引用的源文件、工具配置和宿主程序不随备份迁移。
这不是在线备份；不要在仍有后台任务时执行。请保留原工作区，直到在新工作区重新打开关键任务和原件。

统一工作台的 `GET /api/work/surface-map` 会报告 Control 写入能力是否可用。保留的 `POST /api/work/control/operations` 地址目前不接受 Control 操作合同，不能通过它比较或应用配置，也不能用它创建或派发任务。独立的本机 Control 服务支持的配置比较仅给出计划，不写入文件；它与统一工作台的可用性分开判断。

在工作台证据页点「读取能力探测记录」，可查看本工作区的探测结果、时间和候选版本。当前资格由能力目录结合有效期、数据来源和授权判断。

## 权威在哪里（不要在这里找状态）

| 想知道 | 去看 |
|---|---|
| 现在成立什么、还差什么 | [PROJECT_CURRENT.md](PROJECT_CURRENT.md) |
| 能力族与验证状态 | [能力族登记](migration/capability-family-register.csv) |
| 验收子句逐条结论 | [验收登记](migration/task-acceptance.csv) |
| 端点面实测 | [路由登记](migration/route-surface.csv) |
| 阻断与延期 | [阻断登记](config/blocker-register.json)、[延期登记](migration/deferral-register.json) |
| 逐轮实测及收据绑定 | [独立复审](docs/CODEX-AUDIT-ENTRY.md)、[机器审计状态](docs/AUDIT-STATE.json) |

这些表由 `scripts/` 下的 `build_…` 生成器现算，数字一律现算，不手抄。

### 路径与数据位置

现行代码、配置和索引路径从本仓根目录解析。运行产物保存在所选工作区的 `.project-local/`。

| 你读到的位置 | 它解析到哪个根 | 现在还在不在 |
|---|---|---|
| 正文与寄存器里的仓内路径（`backend/`、`docs/`、`scripts/`、`tests/` 等开头） | 本仓根 | 在；`scripts/check_project_current.py --check` 逐条要求存在，缺一条就红 |
| 能力族登记的「拟模块边界」列 | **不是磁盘路径** | 该列描述计划边界；找实现看「当前实现位置」与「验证证据」两列 |
| `.project-local/` 开头的产物路径 | 本机，Git 不跟踪 | 克隆里没有。被寄存器点名的那份必须留下——清理判据不是大小而是"有没有被点名"，见 `docs/CODEX-AUDIT-ENTRY.md` §15.24 第十一段 |

## 仓库布局（顶层每个目录都在这张表里，检查器会守住这条）

| 目录 | 是什么 | 属于 |
|---|---|---|
| `backend/` | 融合组合根：统一信封 + 兼容面委托 | 现行代码 |
| `packages/` | 跨域公共合同与能力内核（`contracts` / `capabilities` 等） | 现行代码 |
| `domains/` | 两个域的现行实现：`work/`（WORK 工作循环）与 `design/`（DESIGN 设计智能，含随包资源） | 现行代码 |
| `integrations/` | 外部工具与宿主 Adapter 的连接面 | 现行代码 |
| `apps/` | AIWORKLAB 工作台与前端构建产物 | 现行代码 |
| `scripts/` | 生成器、验收门、探测、隔离安装、顶层防漂移检查 | 现行代码 |
| `config/` | 阻断登记、适配器注册表等机器可读配置 | 现行配置 |
| `tests/` | 统一面套件 `tests/unified` 与迁移来的一般回归 `tests/legacy` | 现行测试 |
| `migration/` | 验收、能力、路由登记和退役记录 | 登记 |
| `research/` | 迁入的研究资料与 `RESEARCH-INPUTS.json` 合同 | 登记资料 |
| `docs/` | 审计入口、机器审计状态及历次独立复审 | 文档 |
| `vendor/` | 随包第三方件 | 惰性第三方 |
| `workspace/` | 运行期工作区（被 Git 忽略，本机数据） | 运行产物 |
| `AI-WORK-LAB_HANDOFF_20261029/` | 项目内验收与追溯基线 | 保留生成器读取的定义和对应证据，不按其中日期旧流程开展当前工作 |

旧交接说明里的 STITCH 提示词已移入[历史材料](docs/archived-handoff-20261029/)，文件名和原字节不变。它不是现在的前端需求或开工入口。当前任务从 [PROJECT_CURRENT.md](PROJECT_CURRENT.md) 开始；可用工作台按[启动步骤](#打开任务交接工作台)打开。

## 边界（如实，不夸大）

- 产品运行与验证默认本地；远程操作须按 [执行边界和当批授权](INTEGRATION_POLICY.md) 核对，不由本 README 放行。系统级出站隔离**未被证明**。
- 真实宿主写入、模型推理、真实私有数据迁移、真人专业验收签字仍是 `NOT_RUN`，
  按 `docs/CODEX-AUDIT-ENTRY.md` §5 与 `migration/deferral-register.json` 记录，不拿合成回执冒充。
- 命令、日志、数据库与临时夹具只落 `.project-local/`（Git 不跟踪）。
