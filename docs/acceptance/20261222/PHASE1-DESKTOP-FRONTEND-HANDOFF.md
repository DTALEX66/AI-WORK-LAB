# Phase 1 正式 Windows 桌面前端 · 交接件（2026-12-22）

本文件是本轮 Phase 1 的**交接入口**：只陈述实测到的读数、已修的问题、未闭合的项与下一轮的起点。
本机路径与账号名一律写占位符（`<repo>` / `<user>`）；证据目录里的运行产物一律留在
`<repo>/.project-local/`，不提交、不外发。

- 实施工作树：`<repo>/.project-local/worktrees/phase1-20261222-mcode`（detached）
- 基线提交（= 本轮候选的父提交 = **推送前**的远端 `integration/aiwork-current` 尖端）：`472ae4bc53aed83be85c2d549f24a22490a85fac`
- 证据目录：`<repo>/.project-local/phase1-20261222-refine/`（本地运行产物，不入 Git）
- 本轮未提交、未推送、未合并、未发版、未跑远程 CI 的部分，以本文件写入时点的 Git 读数为准

## 1. 本轮做了什么

在正式 V3 桌面前端上做**统一视觉升级与缺陷修复**，不做新后端能力：

1. **默认主色改为白橙**。珍珠白底（`#f7f7f8` / `#ffffff` / `#f0f2f4`）+ 活力橙（`#f47c32`）为默认；
   深石墨降级为**可选的专业审稿预设**（可保存、可持久化、可一键恢复默认），不再是首启默认。
   品牌橙拆为「填充 `#f47c32`」与「文字 `#b3490f`」两支，后者对选中底也达标。
2. **首页首屏重做**。首启从「巨大标题 + 两个空白卡片」改为「从这里开始」+ 诚实说明 +
   6 个真实入口（灵感 / 资料与提示词 / 提示词资产 / 品牌与系统 / 项目 / 成果画布）+ **按需展开**的需求表单；
   有历史项目时增加「最近在做什么」摘要（待审、进行中作业、最近交付成果、可继续项目），
   全部取自本机服务读回，读不到写「未读回」而不是写 0。空库如实为空。
3. **W02–W05 缺陷修复**（逐条见 §3）。
4. **全站设计令牌统一**：导航、按钮、列表、菜单、抽屉、对话框、空状态、错误状态、选中、悬停、焦点
   走同一套令牌；默认窗口与真正全屏一致，没有靠缩字号或藏滚动条掩盖布局问题。
5. **审查区中性底布保留**：外观主题不覆盖、不染色、不滤镜化实际图片/视频/色彩校验内容。

## 2. 正式构建产物身份（本轮最终，全部回执绑定这一份）

| 产物 | SHA-256 | 大小 |
|---|---|---|
| `apps/workbench/build/main.js` | `58be04f71663d075ad8248cd7bf9bd635766516eb1eb8a7d1e3e02c2bc4fb6c4` | 869,757 B（gzip 237.53 KB） |
| `apps/workbench/style.css` | `35f04bed63fe9856e6a36bcdaecb21f84101b53c4cb81ebcca829da52ae8d3f6` | — |

矩阵收据的**两个源站**、W04 回执、W05 浏览器回执都逐字绑定了上面这两个哈希。
任何新验收必须重新绑定当前构建；旧回执不得冒充新候选。

## 3. 本轮定位并修复的问题（产品缺陷）

1. **W03 画布「标签变、画面不变」**：`result-canvas.ts` 自定义 `setTransform` 的等值守卫会丢弃排队帧，
   后续平移被钳位后不再产生新帧，变换从未落到 DOM。改为按上游语义直接应用排队帧。
   聚焦探针实测：100%→110%、`sceneInlineTransform` 变为 `scale(1.1) translate(-64.5px,-24.27px)`、
   img 高度 176→193.6 px、原图 naturalWidth/Height 不变（未重采样原件）。
2. **W04 关闭专注评审后位置丢失**：原实现只保存窗口滚动量，而真正滚动的是文档；打开弹层时文档变矮，
   滚动被浏览器钳到 0。改为记录 opener 视口位置、关闭后按差值回位，回位期间临时关闭 `overflow-anchor`。
   回执实测 185.6 → 185.6 完全复位。
3. **W05 视频回件被误判为「媒体非法」**：本机 ffprobe 启动器指向错误路径，`ffprobe` 启动即失败，
   后端把「工具起不来」当成「容器不合格」返回 422。`backend/core/video_return.py` 增加启动器预检：
   启动不了返回 503 `VIDEO_RETURN_PROBE_UNAVAILABLE`，不再甩锅给用户上传的视频；
   探针新增 `--ffprobe` 显式指向可用二进制。
4. **首页首屏**：见 §1.2。
5. **大面积橙色包边**：整页容器被程序化聚焦时画了 2px 品牌橙描边，首启首页变成一整圈橙框。
   容器改为 1px 中性描边，可操作元素仍用品牌橙焦点环；同时补 `scroll-padding-top` / `scroll-margin-top`，
   滚动定位不再把控件停在顶栏下。
6. **安装门禁 19/20**：pytest 退出清理吃共享临时目录（WinError 2）与临时根下的兄弟目录被误收集。
   修复限定在 pytest 临时目录与收集边界（`TMPDIR/TEMP/TMP`、`--basetemp`、`--confcutdir`），
   **不删测试、不 skip、不改断言**；RIR 合同改为「导入文件 == 规范源文件或逐字节相同」。

### 探针判据（与产品缺陷分开记账，未借判据删业务断言）

- 缩放断言同步读高度 → 改为轮询等待 rAF 落帧（Panzoom 在 rAF 里写 transform）。
- 全屏断言严格相等 → 改为 ±2 px 容差（本机 125% DPI 下 outerWidth 与 screen.width 差 1–2 px）。
- 打开专注评审用鼠标点击会触发 Chromium 自身滚动 → 改用键盘激活，判据改为「opener 视口位置复位」。
- 外观检查跨窗口沿用上一窗口保存的主题 → 每个窗口先恢复默认外观再断言默认是珍珠白橙；
  深石墨改为「预设可选 + 可持久化 + 可一键恢复默认」。
- 首页标题随改版更新为「从这里开始」，并**新增** 6 个入口的存在性断言（加强，不是放宽）。

## 4. 验收读数（全部绑定 §2 的构建）

| 项目 | 结果 | 收据（本地 `.project-local/` 下，不入 Git） |
|---|---|---|
| 真 Chrome 路由矩阵（普通窗 + 真正全屏） | **PASS 298 / 298，0 失败，0 缺夹具**；画布两种窗口均通过；协作边界两模式确认 | `phase1-20261222-refine/pearl-desktop-09/browser/route-browser.json` + `pearl-desktop-09/fixture-run.json`（status PASS，browser_exit_code 0） |
| W04 固定版本并排对照 | PASS：字节核验、专注评审、同步缩放、三处注入负例、滚动复位、真全屏 2048×1152、0 写请求、0 页面错误 | `phase1-20261222-refine/w04-comparison-final2/receipt.json` |
| W05 视频审稿 | PASS：两版真实隔离视频（sha256 `25a1d35e…` / `79e93544…`），technical PASS/PASS，11 项拒绝各自成立，3 次真实 CLI 起服，真全屏时码面板 | `phase1-20261222-refine/w05-video-final2/cli.json` + `browser.json` |
| 外观（白橙）专项 | PASS 22 项（APPROBE_PASS） | `phase1-20261222-refine/appearance/probe.mjs` |
| 首页（空库首启 + 有历史） | PASS：首启 6 个真实入口、表单按需展开；有历史时项目清单、续接入口、近况摘要均取自读回 | `phase1-20261222-refine/home-populated-final/home-populated.json` |
| 前端单测 / 壳回归 / 形状提示覆盖 | 全绿（`unit.mjs`、`appshell.mjs`、`shape-notice-coverage.mjs`） | — |
| 独立安装门禁 | **overall PASS**：source-audit 3/0/0，installed-behavior 16/0/0，environment-health 1/0/0；legacy-regression 行对安装件 0 失败 | `<worktree>/.project-local/build/phase1-20261222-mcode-04/verify-report.json` |
| 仓库治理（推送前） | `check_project_current --check` PASS；四个生成器 `--check` rc=0；`build_test_census --check` 724/724；`test_repository_push_gate.py` 与 `test_v20`、`test_v32` 全绿 | 见本文件 §6 |

## 5. 未闭合项与需要 owner 决策的项（如实记录，不当作已完成）

1. **源码全量 751 项本轮未全量重跑**。历史读数（2026-12-22 20:42:52）为 751 项、60 失败 6 错误；
   66 条红项已分类：46 条为该工作树缺 `.venv`（环境类）、2 条 video-result 路由未登记、
   3 条 detached HEAD 锚点、3 条 bundle 基线未重绑、1 条 Python 版本基线（基线记 3.13.14，实测曾为 3.12.13）、
   1 条安装收据产出时机、10 条其它（登记漂移、旧收据缺席、嵌套 clone 同根因等）。
   安装门禁在安装件上同时记录了全量基线 188 失败 / 566 通过 / 6 错误。
   **本轮未擅自把任何一个红项改绿，也没有放宽任何门禁。**
   本轮已消除其中一条环境类红项：工作树内落地 3.13.14 虚拟环境后，
   `test_v20_inrepo_evidence.py` 23 passed。
2. **`tests/legacy/design/test_knowledge_library.py::test_two_simultaneous_revisers_cannot_both_land` 间歇失败**
   （未类型化 `ValueError: not enough values to unpack`；两次全量与 8 次单跑均通过），疑真实并发缺口，建议单独立项。
3. **首页摘要的「最近交付成果」读的是交付包（bundles）**，不读任务内的返回版本明细；
   首页不新增读回面。若要求首页直接列出最近固定版本，需要另立一次前端读回改动。
4. **本轮界面尚未经 owner 的视觉与功能签字**。按约定，前端审核通过前不开始新增后端任务。

## 6. 本轮上传（快进 `integration/aiwork-current`）

- 授权依据：owner 2026-12-22 会话内原话「做完本轮 全部上传 做好交接」，
  按 `INTEGRATION_POLICY.md` §6 的集成分支版本化推送流程定点放行：
  **只快进 `refs/heads/integration/aiwork-current`**；主线、归档分支、标签、发布、远程 CI、
  `.project-local/` 内容外发均不在授权范围。
- 推送前必须为绿的门禁与本轮读数见 §4 末行；推送使用 `scripts/check_push_gate.py` 同一守卫，
  **不使用 `--no-verify`**；授权记录与收据留在 `.project-local/`，不提交。
- 推送后的远端读回与授权边界记在 `docs/CODEX-AUDIT-ENTRY.md` §15.145（追加，不改写历史）。
  该节记录的是那两次推送当时的事实；此后若该分支继续前进，**当前远端尖端一律用 `git ls-remote` 现读**，
  不回改已写入的历史读数——写死的 SHA 会在下一秒落后一格。

## 7. 下一轮从这里接

1. 先跑 `git rev-parse HEAD` 与 `git status --porcelain=v1`，确认当前候选与工作树状态；
   本文件的读数只对 §2 的两个构建哈希与 §4 的收据成立。
2. 本轮的证据在 `<repo>/.project-local/phase1-20261222-refine/`（本机合成数据、`127.0.0.1`），
   不在 Git 里；换机复跑需重取收据。
3. 未获授权前不新增后端能力、不动 `contracts` / `storage` / `migration`、不改主线。
4. 组件与许可：Panzoom 4.6.0（MIT，含原始许可与 NOTICE）已归档在 `apps/workbench/vendor/panzoom/`；
   未引入整套 React 重写，保持原生 TypeScript + Vite。
