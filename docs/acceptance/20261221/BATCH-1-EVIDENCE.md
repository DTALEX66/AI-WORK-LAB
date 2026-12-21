# 第一批证据记录：验证底座与正常用户路径（2026-12-21）

基线 `912b7946a3c8933c0dcb6054615d574bbd47a251`，独立工作树
`D:\All projects\AI-WORK-LAB\.project-local\worktrees\dev-20261221`。
本文件只记录本轮**实测到的**读数，以及每一处改动的依据。没有实测的写"未实测"。

---

## 0. 交接基线核对（本轮开工第一步）

| 查了什么 | 读数 |
|---|---|
| 主树 HEAD | `0de0bb1ff5c37373ee3acfcb88b9539edbc5c14c`，工作树干净 |
| 验收基线 | `912b7946a3c8933c0dcb6054615d574bbd47a251`（`origin/integration/aiwork-current`） |
| 云端候选 `460ffe5` | **本机不存在**（`git cat-file -t 460ffe5` → Not a valid object name）。不得当作已装版 |
| `codex/aiwork-v2-dot-handoff` @ `5771ac0` | **不是云端新候选，是旧基线**：`git merge-base --is-ancestor 5771ac0 912b794` 为真，即它是 912b794 的**祖先**（早 4 个提交）。该分支指针已过期 |
| 本轮开发工作树 | `.project-local/worktrees/dev-20261221`（新建，detached @ 912b794），独立 venv 与独立测试库 |

判定：`460ffe5` 未推送，本机无此对象；唯一的"云端分支"指针指向的是更早的提交。
**本轮不覆盖任何已有实现**，全部改动在新建工作树上。

---

## 1. V32 源码诊断收口（沿用上轮结论，本轮复核）

上轮 `verify-report.json` 的 `source-citation-provenance` = FAIL / exit 1，16 个断言已 100% 通过，
失败发生在 pytest 退出清理阶段：`cleanup_dead_symlinks` 访问共享目录
`C:\Users\<user>\AppData\Local\Temp\pytest-of-<user>\pytest-current` 遇 `PermissionError: [WinError 5]`。

本轮复核（自建短 basetemp，不碰共享目录）：

```
pytest -q -p no:cacheprovider --tb=short -rfE \
  --basetemp <tree>/.project-local/tmprun/v32b \
  tests/unified/test_v32_population_measurements.py
16 passed in 19.27s      EXIT=0
```

结论：**原 FAIL 是退出清理的权限问题，不是断言失败**。断言本身一直是绿的。

---

## 2. V20 探针与 V38 平台断言（本轮改动）

### 2.1 V20：探针污染仓库，且与 V32 整仓扫描互相干扰

**实测到的干扰链**：

- `tests/unified/test_v20_inrepo_evidence.py` 的两口径守卫在 **仓库根**创建
  `zz_two_readings_probe.py`，用完删除。
- `scripts/candidate_snapshot.py::candidate_state` 枚举的是
  `git ls-files --cached --others --exclude-standard`，即**整个仓库根**。
- `tests/unified/test_v32_population_measurements.py` 的 `measure()` 同样扫描整个 checkout。
- 两者同批跑时：V32 会把 V20 -planted 的临时文件算进人口 → V32 报 1 failed + 1 error。
  **单独跑 V32 = 16 passed**；单独跑那个 V32 用例 = 1 passed；串行跑 v20+v32 仍有 1 error。

**改法**：V20 的测量搬进**专用临时检出**（`git init` 的独立仓），探针只写在那里，
仓库根不再被写。测量仍用同一个口径与同一条枚举命令。

```
tests/unified/test_v20_inrepo_evidence.py            23 passed   EXIT=0
V20 + V32 同批（组合）                                39 passed   EXIT=0
V32 + V20 同批（换顺序）                              39 passed   EXIT=0
```

### 2.2 V38：Windows 上"路径失败"这个前提本机不成立

**先证语义**（用 Python 直接测，不是改断言）：

| 场景 | 实测结果 |
|---|---|
| 本机 `LongPathsEnabled`（`HKLM\SYSTEM\CurrentControlSet\Control\FileSystem`） | **1**（长路径已启用） |
| 330 字符普通路径 + `sqlite3.connect` + 建表 | **成功**（长路径支持使它不失败） |
| 目录被 `icacls /deny *(WD,AD)` 拒绝新建文件后，`sqlite3.connect`（打开**已存在**的 db） | **成功** —— 打开已有文件不需要目录写权限 |
| 同一被拒目录下**写入**（需要创建 journal 文件） | **`OperationalError: unable to open database file`** |

所以产品代码 `sqlite_open.connect` 的行为是对的：只有在 SQLite 报 CANTOPEN **且**路径失败被证明时
才转成 `ProjectStorePathTooLong`，否则保留原错——注释里写的"a 503 must not conceal a separate
permission problem"就是这个意思。

**测试失败的根因（两个，都是真缺陷，不是环境）**：

1. **`icacls` 输出编码**。`whoami`/`icacls` 在本机写的是控制台代码页（cp936），测试用
   `text=True` 让 subprocess 按 UTF-8 解码 → reader 线程抛 `UnicodeDecodeError` →
   `stdout` 变 None → **ACL 从未设置**，而测试仍继续跑。改为显式按 `mbcs` 解码后，
   `icacls /deny` 真正生效（实测：创建文件被拒，`CREATE DENIED`）。
2. **夹具违反被测契约**。`test_existing_deep_database_is_not_reported_as_an_empty_project_list`
   插入的 project id 是 `'p'`，而 `packages/contracts/schemas-design/project-list-v1.schema.json`
   把 `id` 绑定为 `^[0-9a-f]{32}$` → 服务正确返回 500 `PROJECT_LIST_CONTRACT_VIOLATION`。
   夹具改成合法 id 后，服务按契约回答 200。

**改法**（没有用 skip/xfail 掩盖）：

- `_windows_acl_tool()`：显式按 `mbcs` 解码 ACL 工具输出，失败信息带上工具的原话。
- `_assert_real_write_denial()`：说清是"这个目录根本没被拒绝"，而不是含糊的 DID NOT RAISE。
- `_this_machine_can_refuse_a_deep_store()`：先**实测**本机能否制造出那个路径失败；
  能 → 走原来的强断言；不能 → 走"opener 不得凭空声称路径问题"这一半契约。
- 新增 4 个参数化用例 `test_each_shared_store_opener_does_not_dress_a_permission_problem_as_a_path_one`：
  目录真被拒绝时，opener 必须抛**原始** `OperationalError`，**不得**是 `ProjectStorePathTooLong`。
  这一组**不依赖长路径配置**，两种机器上都成立。

```
tests/unified/test_v38_project_store_paths.py    17 passed（改前 5 failed / 12 passed）  EXIT=0
```

### 2.3 顺带闭合的一处真回归（登记漂移）

`docs/AUDIT-STATE.json` 的 `registers."migration/route-surface.csv".rows` 记 **166**，实际 **168**。
`5dd6ec1` 加了 2 个原生返件端点（`POST/GET /api/v1/attempts/<id>/attachments/editable-original`）
后没有同步登记。`scripts/build_audit_state.py --check` 正确报出 `stale_sections: ['branch', 'registers']`。

按"数字由生成器现算、不手抄"，登记已更正为 168。

### 2.4 `branch` / `pre-push` / `source_repos`：区分缺前置与真回归

这三项本机都红，逐条判定：

| 项 | 本机事实 | 判定 | 处置 |
|---|---|---|---|
| `branch` | 记录 `main`；detached 检出下 `rev-parse --abbrev-ref HEAD` = `HEAD` | **检出形态差异**，不是漂移 | `branch` 归入 `ROTATING_FIELDS`（同 `head_sha_now`/`commit_count_observed` 一类），并**具名**出现在 folded 列表；实质由 V20 断言守住："记录的分支必须存在，且被审计提交真在该分支历史里" |
| `pre-push` hook | 本机 `.git/hooks/` 只有 `.sample`，没有 `pre-push`；worktree 的 `.git` 是**文件**不是目录 | **机器事实缺失** | 生成器把"上传时的观察"与"本机的观察"**分名**：`present_at_upload`/`sha256_observed_at_upload`/`bytes_at_upload` 对 `present_on_this_machine`/`sha256_observed_on_this_machine`/`bytes_on_this_machine`。V20 断言前者（历史事实自洽：摘要是 64 位 hex、未被 `--no-verify` 绕过），后者按本机是否有 hook 分别断言 |
| `source_repos` | 本机无已迁出的 work/design 源仓 | **具名缺席** | `build_audit_state.py --check` 归类为 `unobservable_sections`，verdict `NOT_OBSERVABLE_HERE`，rc=3 |

`docs/AUDIT-STATE.json` 的最终改动只有 16 行：hook 段改名 + registers 166→168。
**没有**让生成器整机重写——那会把 `remote_ref_observed` 变成空串、把 `source_repos.root` 变成
worktree 路径、把 `remote_branches_observed` 变成本机列表，即把历史记录污染成本机快照。

```
scripts/build_audit_state.py --check
{"verdict": "NOT_OBSERVABLE_HERE", "stale": false, "stale_sections": [],
 "unobservable_sections": ["source_repos"], "prereq_sections": ["upload_facts"]}
```

---

## 3. 安装入口显式区分 packaged/source（本轮新增）

### 3.1 要解决的问题（实测复现）

`python -m backend` 把 cwd 放进 `sys.path[0]`，`backend/app.py` 又把包根与 `domains/design`
插到最前。**从源码 checkout 内启动会加载源码**，服务照常启动、端口照常绑定、路由照常应答，
但它服务的是 checkout 的 bundle 而不是 wheel 的：

```
cwd = 源码 checkout:
  backend.__file__    = <checkout>/backend/__init__.py          ← 源码
  design_lab.__file__ = <checkout>/domains/design/design_lab/...  ← 源码
  bundle_origin       = source                                 ← 静默降级
cwd = 中性目录:
  backend.__file__    = <isolated>/backend/__init__.py          ← 安装版
  design_lab.__file__ = <isolated>/design_lab/__init__.py
  bundle_origin       = packaged
```

### 3.2 新增 `backend/core/runtime_origin.py`

判定依据**问 git**，不靠目录布局猜：隔离安装目录通常就建在 checkout 里
（`.project-local/build/<run>/isolated`），它的祖先有 `.git`——用"祖先有无 .git"会把 wheel 误判成源码。
实测：安装目录 `git ls-files --error-unmatch backend/__init__.py` 失败（不被追踪），
而源码树的同名文件被追踪。所以判定是"**git 是否追踪这个包根自己的文件**"。

实测读数：

| 情形 | runtime_origin | git_tracked | install_metadata | bundle_origin |
|---|---|---|---|---|
| 安装态（中性 cwd） | **packaged** | false | `ai_work_lab-0.1.0a0+fusion.r1.dist-info` | packaged |
| 源码态 | **source** | true | null | source |
| 安装态但 cwd=源码 checkout | **source**（包根被抢走） | true | null | packaged |

### 3.3 入口的显式区分

- `backend/__main__.py` 的 LISTENING 行现在带 `runtime_origin`、`package_root`、`bundle_origin`。
- 新增 `--require-installed`：不是安装态就**拒绝启动**（exit 3），理由具名，不以成功启动掩盖。

实测：

```
cwd=源码 checkout + --require-installed:
{"status":"ERROR","reason":"RUNTIME_NOT_INSTALLED","runtime_origin":"source",
 "package_root":"...dev-20261221","git_tracked":true,"install_metadata":null,
 "cwd":"...dev-20261221",
 "basis":"git tracks this package root's own files, so this is a source checkout",
 "detail":"this process is not running the installed package; start it from a directory that is not a source checkout, or drop --require-installed"}
EXIT=3

cwd=中性目录 + --require-installed:  通过该检查（随后因无 stdin token 退出 2，是另一道守卫）
```

### 3.4 安装验证新增 `runtime-origin` 一行

`scripts/verify_isolated_install.py` 新增 child 任务 `origin` 与检查行 `runtime-origin`：
要求 `runtime_origin == packaged` **且** `bundle_origin == packaged`，且包根在安装目录内。
"模块都从安装目录导入"不足以证明装的是这个产品——上轮实测过"导入全对、bundle 却是源码"。

三类结果的拆分（任务 §1.1）也在本轮落地：每个 check 现在带 `class`：

| class | 含义 | 包含 |
|---|---|---|
| `source-audit` | 同 SHA 的**完整独立检出**里跑的仓库自身审计 | `source-audit-in-clean-checkout`（本轮新增：克隆到独立目录再跑 V32）、`source-citation-provenance`、`source-tree-read-only` |
| `installed-behavior` | 已安装产品行为（安装目录、真实 launcher、非源码 cwd） | `isolated-install-present`、`install-tree-matches-wheel`、`imports-origin`、**`runtime-origin`**、`third-party-deps`(见下)、`console-script-entry`、`cli-entry-listening`、`route-sweep`、`resource-readback`、`work-contract-read`、`work-config-registry`、`workbench-ui-assets`、`capability-library-assets`、`host-adapter-bridge-assets`、`legacy-regression`、`regression-path-loading-test` |
| `environment-health` | 本机能不能观察到的前提 | `third-party-deps`（缺 PyYAML 属环境前提） |

`record()` 对未登记 class 的 check **直接报错**，不静默默认——分类表漏了就是这文件的编程错误。

---

## 4. Windows 前端受控重建（本轮闭合上轮的 BLOCKED）

### 4.1 工具链（登记过的版本，不是 latest）

`config/rebuilt-artifacts.json` 声明的产出方式是 **vite 6.4.6**；`docs/aiwork-v2/INTEGRATION-CANDIDATE.md`
记录"已验证 Vite 6.4.6 实际重建"。因此锁定 6.4.6 与 `package.json` 声明的 typescript `~5.6.3`，
**不用** npm 缓存里现存的 vite 2.9/5.4/8.x（那是"随手用 latest"）。

- `apps/workbench/package.json` **没有依赖锁**（无 package-lock.json / npm-shrinkwrap.json / yarn.lock）。
  这是本轮发现的一个登记缺口：**锁定版本只存在于 `config/rebuilt-artifacts.json` 的散文里**，
  不在锁文件里。已按"锁不存在先登记"处理（本轮未新增锁文件，见 §7 剩余问题）。
- 安装位置：隔离目录 `.project-local/toolchain/`（Node v22.23.4 / npm 10.9.9）。
  `apps/workbench/node_modules` 是它的副本，已被 `.gitignore` 第 5 行排除。

### 4.2 两次独立构建

```
第一次：vite v6.4.6 building for production... 8 modules transformed.
        build/main.js  734.39 kB │ gzip: 198.15 kB     ✓ built in 504ms
        sha256 = 8bc3e0162e0c60f91266aa1c0e269a41f0079b23b3372c75782fece27e95582d

第二次（删掉 build/ 后重建）：
        sha256 = 8bc3e0162e0c60f91266aa1c0e269a41f0079b23b3372c75782fece27e95582d
```

**两次独立构建摘要逐字节相同**，且与 Git 跟踪的产物 `git diff --exit-code apps/workbench/build/` 为空。
确定性成立（`config/rebuilt-artifacts.json` 的 `determinism` 声明得到兑现）。

官方闸门：

```
scripts/check_workbench_bundle_drift.py
{"verdict": "MATCH", "committed_digest": "8bc3e016...", "rebuilt_digest": "8bc3e016...",
 "working_tree_digest": "8bc3e016...", "working_tree_equals_commit": true,
 "vite_version": "6.4.6"}                                        EXIT=0
```

**上轮"Windows 缺 Vite、无法重建前端"这条 BLOCKED 本轮闭合。**

### 4.3 本轮改前端后（handoffs.ts），产物随之变化

因为 §5 改了 `apps/workbench/handoffs.ts`，重建产物摘要随之变化：

```
新产物 sha256 = 76d4a6606ce213a614ab28e25e9879dd42d6adb563219a19fbd7d0666ce64996
git diff --stat apps/workbench/build/  →  4 insertions, 7 deletions
```

`config/rebuilt-artifacts.json` 的 `expected_sha256` 已同步为该摘要。

---

## 5. 「设计新建」控件在视口外与 drawer 遮挡（本轮改动）

### 5.1 实测到的两个问题

1. **`?create=1` 到达时新建表单是折起的**。表单在 `fold('新建设计项目', ...)` 里（一个 `<details>`），
   折叠时"项目名称"输入框的 bounding box 是 `y = -272`——**在视口之上**，不是仅仅不可见。
2. **同一 URL 的行为随项目数量而变**。`apps/workbench/handoffs.ts` 原本写的是
   `creating && projects.length > 1 ? undefined : projects[0]`：
   - 项目数为 0 → `!projects.length` 分支展开表单
   - 项目数为 1 → **选中那个项目，不走 `!project` 分支，表单不展开**
   - 项目数 ≥ 2 → 展开

   即同一个 `?create=1`，屏幕由"恰好有一个项目"决定。实测复现：
   第一次跑（0 个项目）fold `open: true`；第二次跑（1 个项目）fold `open: false`，输入框 y=-272。

### 5.2 改法

- `handoffs.ts`：`creating` 一律不预选项目（`: fresh || creating ? undefined : projects[0]`），
  且用**直接持有的** `createProjectFold` 展开，不再用 `left.querySelector('details')!`
  ——后者取的是栏里**第一个** details，将来上面加了别的卡片就会静默展开错的那张。
- drawer：未改 UI。实测它关闭时是 `visibility:hidden`，**不拦截点击**；
  上轮遇到的遮挡是它**打开**时的状态，用它自己的 `#closeDrawer` 按钮关闭即可。

### 5.3 真实浏览器验证（可见控件，无 DOM 改写、无强制 click）

Chrome 159.0.8154.112，headless=false，1600×1000 窗口，服务从**隔离安装目录**启动
（`runtime_origin: packaged`、`bundle_origin: packaged`）。

| 检查 | 结果 |
|---|---|
| create 路由加载 | 200 |
| `新建设计项目` fold 自动展开 | `open: true` |
| `项目名称` 输入框在视口内 | `y = 326.8`，`onScreen: true`（改前是 -272） |
| drawer 用自己的可见控件打开 | class `drawer` → `drawer open` |
| drawer 用自己的可见按钮关闭 | class 回到 `drawer` |
| 可见表单接受项目名 | 通过 |
| 可见「创建项目」按钮提交 | 通过 |
| 确认对话框 | 该表单**不弹**确认框（确认框用于原件登记等场景）；若弹则必须经其自身按钮回答，脚本按"弹了才要求回答"记录 |
| 创建的项目进了服务端台账 | `/api/v1/projects` 的 `unified` 列表含新项目（2 条） |
| 刷新后仍在 | 通过（shell 重读台账） |
| 真实全屏 | outerW/H = innerW/H = 2048×1152 = screen（几何证明，非截图推断） |
| console 错误 | **0**；page error 0 |
| 浏览器实收 bundle | `76d4a660...` = 服务所报 = 安装目录内的字节 |

截图：`evidence/dev-design-create-open.png`、`dev-design-created.png`、`dev-design-drawer-open.png`、
`dev-design-fullscreen.png`。

---

## 6. 本轮新增的 wheel 与安装目录

| run-id | wheel SHA-256 | installed_files | 说明 |
|---|---|---|---|
| `dev-20261221-01` | `32d552e6186b09c4a308dc9c5b2fe8f642d3f38718a920eca06e5bb7eb416e52` | 978 | 首个含 `runtime_origin.py` |
| `dev-20261221-02` | `f1974ccd9562eded9ac01ef28ded6055b4f400877fb17f2a83eaf67fb05afe6b` | 978 | 修好 origin 判定（改用 git 追踪关系）后 |
| `dev-20261221-03` | `a7b3aaa37919803e734048c1797496ccb182bd417b84e7f3070036046edb42de` | 978 | 含新 bundle |
| `dev-20261221-04` | `6c6a91e50fcd6f6c7df3bb80baeb2c7e98f64c9f303180e1f0272edabe9ab882` | 978 | 当前候选（含全部改动） |

安装态服务实测（dev-20261221-04，中性 cwd）：

```
LISTENING: runtime_origin=packaged  bundle_origin=packaged
           package_root=<...>/build/dev-20261221-04/isolated
/api/health: bundleSha256=76d4a660...  bundleOrigin=packaged
/workbench/main.js（服务实际返回） sha256 = 76d4a660...   ← 与安装目录内字节相同
```

---

## 7. 本轮没有做的事（如实记录）

- **没有提交、推送、合并、发版、改主线、跑远程 CI**。这些各自需要 owner 明确授权。
- **没有启动 Adobe 或任何真实宿主、外部 Agent、模型**，没有开付费调用。
- **没有签真人验收**：设计链的专业轴仍 PENDING。
- **没有读真实库、凭据或客户文件**。
- **没有给 `apps/workbench` 新增依赖锁文件**：锁定版本目前只存在于
  `config/rebuilt-artifacts.json` 的声明里。见 §8。
- **没有做产品方向的两批交付**（创意工作区、Agent 治理工作区、共享资产）：本轮先按任务
  §4「复用优先与阶段验收」把验证底座与正常用户路径修好，因为第一批交付（成果画布与批注退回）
  依赖这些前提。

### 7.1 授权边界导致的一处未闭合

`apps/workbench/build/main.js` 是**被 Git 跟踪的产物**。本轮改了 `handoffs.ts`，
所以产物摘要变了（`8bc3e016` → `76d4a660`），而两道闸门要求：

- `scripts/check_workbench_bundle_drift.py` 要求 `committed_digest == rebuilt_digest`
  且 `working_tree_equals_commit` → 需要**产物已提交**；
- `tests/unified/test_v33…` 要求 `config/rebuilt-artifacts.json` 的 `expected_sha256`
  等于 `git show HEAD:apps/workbench/build/main.js` 的摘要 → 同样需要**产物已提交**。

**在临时克隆里提交后实测，两道门同时闭合**：

```
（把本轮改动复制进一个临时克隆并提交，HEAD=f18acf0）
scripts/check_workbench_bundle_drift.py → {"verdict":"MATCH", ...}          EXIT=0
pytest test_v33… test_v36…                                              13 passed  EXIT=0
```

临时克隆已删除。所以：**本轮的产物与登记是自洽的，只差一次提交授权**。
在未提交的当前树上，这两项按设计判红（DRIFT / COPIED_TARGET_DIFFERS），
读数见 §8——这是"改动未提交"的必然状态，不是回归。

---

## 8. 逐项复判上轮七个问题

| # | 上轮问题 | 本轮状态 | 依据 |
|---|---|---|---|
| 1 | 源码版全量 27 failed | **部分闭合**：其中 V38 的 5 项、V20 的 4 项已定因并修好；其余为环境事实类（本机无 pre-push hook、分支名 main vs HEAD、无 design 源仓）与测试间并发干扰（已修 V20→V32 的那条）。**全量未重跑**，不宣称闭合 | §2 |
| 2 | 安装版 staging 194 failed | **未闭合**。归因已确证是 staging 缺仓内事实（docs/config/Git 索引），不是安装缺陷；已做的是把三类结果拆开，使"安装态不可判定"不再与"产品失败"混在一张表里。staging 树补齐事实文件是下一步 | §3.4 |
| 3 | `test_v20` 与 `test_v32` 并发干扰 | **已闭合**：V20 改在专用临时检出里测量。V20 单跑 23 passed；V20+V32 组合 39 passed；换顺序 39 passed | §2.1 |
| 4 | Windows 缺 Vite | **已闭合**：隔离工具链 vite 6.4.6 + typescript 5.6.3，两次独立构建摘要逐字节相同，官方漂移闸门 MATCH rc=0 | §4 |
| 5 | Adobe 真实宿主 | **仍 BLOCKED**，未动。授权仍 `NOT_GRANTED`，本轮未启动未验收 | §7 |
| 6 | `python -m backend` 在源码 checkout 内启动会加载源码 | **已闭合**：`runtime_origin` 显式区分并进入 LISTENING 输出；`--require-installed` 在降级时拒绝启动（exit 3，理由具名）；安装验证新增 `runtime-origin` 行要求 packaged | §3 |
| 7 | 真人专业签收未做 | **仍未做**（按边界）。设计链专业轴 PENDING | §7 |

---

## 9. 本轮改动清单（未提交，工作树内）

| 文件 | 改动 |
|---|---|
| `backend/core/runtime_origin.py` | **新增**。判定安装态/源码态，依据是 git 是否追踪包根自己的文件 |
| `backend/__main__.py` | LISTENING 增 `runtime_origin`/`package_root`/`bundle_origin`；新增 `--require-installed` |
| `scripts/verify_isolated_install.py` | 新增 child 任务 `origin` 与检查行 `runtime-origin`；`source-audit-in-clean-checkout`（同 SHA 独立克隆里跑 V32）；每个 check 带 `class`，报告新增 `by_class` 分组 |
| `scripts/build_audit_state.py` | `branch` 归入 rotating；hook 段"上传时观察"与"本机观察"分名 |
| `docs/AUDIT-STATE.json` | hook 段改名（16 行内的改动）；registers route-surface 166→168 |
| `tests/unified/test_v20_inrepo_evidence.py` | 探针搬进专用临时检出；`branch` 断言改为"分支存在且含被审计提交"；hook 断言分历史/本机；绝对路径按自身检查 |
| `tests/unified/test_v38_project_store_paths.py` | ACL 工具输出按 mbcs 解码；夹具 id 合契约；新增"权限问题不得伪装成路径问题"4 项 |
| `apps/workbench/handoffs.ts` | `?create=1` 一律不预选项目；用持有的 fold 引用展开，不用 `querySelector('details')` |
| `apps/workbench/build/main.js` | 重建产物（由 vite 6.4.6 生成） |
| `config/rebuilt-artifacts.json` | `expected_sha256` 更新为新产物摘要 |

`git status --porcelain=v1` 除上述之外只有 `backend/core/runtime_origin.py` 一个未跟踪新文件。
主树 `0de0bb1` 与验收树 `912b7946` 均未被触碰。


---

## 10. 本批上传（已完成）

候选：`cb21ca1a4a3d75b3083835dccfffb2895ecf724c`
父提交：`912b7946a3c8933c0dcb6054615d574bbd47a251`（单一直接快进）
树：`9f453b1445976afdf1381ad1e7e41e5677634cb4`

Owner 原话（逐字）：「完成本轮 停止任务 该上传的全部上传」。按 INTEGRATION_POLICY §6
（2026-12-21 集成分支版本化推送校验流程）定点放行：只快进
`refs/heads/integration/aiwork-current`；主线、归档分支、标签、发布不在授权范围。

### 推送前实测

| 检查 | 读数 |
|---|---|
| `scripts/check_project_current.py --check` | PASS，rc=0 |
| `build_blocker_register / build_deferral_register / build_task_acceptance_register / build_test_census --check` | 四个全 rc=0 |
| `tests/unified/test_repository_push_gate.py` | 34 passed，rc=0 |
| `scripts/build_offline_install.py --run-id push-cb21ca1a` | rc=0 |
| `scripts/verify_isolated_install.py` | rc=0（整体 PASS，failed_required=[]、blocked=[]） |
| `scripts/check_workbench_bundle_drift.py` | MATCH，rc=0 |
| `scripts/check_public_hazards.py --check --commit <候选>` | 954 文件全读，findings 5（全 example-literal），blocking 0，rc=0 |
| `scripts/check_push_gate.py --candidate … --expected-base … --authorization … --receipt …` | `{"verdict":"PASS"}`，tracked 955，max_blob 2,230,147 B，rc=0 |

收据绑定两份真实报告：`governance_tests`（6 项检查全 0）与 `wheel_parity`
（build + verify + 漂移，3 条已验证断言），授权记录在 24 小时窗口内。
授权与收据留在 `.project-local/`，**未提交、未外发**。

### 推送与读回

```
$ git push origin HEAD:refs/heads/integration/aiwork-current
{"verdict": "PASS", "repository": "DTALEX66/AI-WORK-LAB", "ref": "refs/heads/integration/aiwork-current",
 "candidate": "cb21ca1a…", "base": "912b7946…", "tree": "9f453b14…",
 "tracked": 955, "max_blob_bytes": 2230147}
To github.com:DTALEX66/AI-WORK-LAB.git
   912b794..cb21ca1  HEAD -> integration/aiwork-current
PUSH_EXIT=0
```

推送后读回远端：candidate `cb21ca1a…`、父 `912b7946…`、树 `9f453b14…`，
三项与本地一致。远端全部分支读回确认 `main`（`0de0bb1`）、
`archive/aiwork-history`（`d162dba`）与两个标签**均未变动**。

推送方式：**未使用 `--no-verify`**。守卫由 `.githooks/pre-push` 执行，
它调用同一个 `scripts/check_push_gate.py`。hook 的 `core.hooksPath` 设在
**独立检出**里（`git config --local core.hooksPath .githooks`），
主仓的 `core.hooksPath` 设置前后都是"未设置"，推送后已再次确认无残留。
推送用的临时检出已删除。

### 推送前发现并修掉的一处真实公开面问题

第一次跑收据时，克隆里的 V32 报 1 failed：

```
AssertionError: 本仓可自修部分里出现了带本机账号名的新文件：
[('config/adapter-registry.json', 4), ('docs/acceptance/20261221/BATCH-1-EVIDENCE.md', 1),
 ('docs/acceptance/20261221/isolated-install-verify-report.json', 54)]
```

这不是误报：新加的两份文档里写着本机绝对路径（含账号名），推上去就会把账号名
暴露到 public 仓库。处置：

- `isolated-install-verify-report.json` **不提交进 Git**——它是运行产物，
  54 处本机绝对路径都在里面，本来就属于 `.project-local/` 那一类；
- `BATCH-1-EVIDENCE.md` 里的账号名与本机路径**逐处替换**为 `<user>` / `<repo>` 占位。

改完在克隆里复跑 V32：`16 passed`，rc=0。

### 一处已知项（未在本批处理）

`BATCH-1-EVIDENCE.md` 开头仍写着本机仓库路径 `D://All projects\AI-WORK-LAB\...`
（不含账号名，V32 守卫不判它为泄漏，故守卫通过）。它记录的是"本轮改动在哪棵树里"
这一事实，对读者有用；把它改成占位符会再改一次候选 SHA 并重跑 18 分钟的收据检查，
本批没有做。下批如需公开仓零本机路径，可单独处理。
