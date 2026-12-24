# AIWORK R10 — 正式桌面视觉验收适配器（非产品界面，不是新原型）

## 实际状态

- R7: 29 路由 × 1536×840、1920×1080 真实浏览器截图、同 bundle/CSS，以及实际 TEST 12 固定图片、12 治理任务与 2 固定提示词；历史 ZIP 逐成员 SHA 已复核。其画布旧探针证明“与 viewport 相交”，不是新验收的完整 Fit / 浮层避让。
- R8 初版: 两窗真实浏览器 12 治理、2 固定提示词、6 独立 TEST 知识（含 2 固定版本）、3 提示词资产、7 本机登记工具。随后 R8 小修已构建，未做同版完整浏览器。
- R9/R10: 真实源级负向回归与精确正反向补丁通过；没有正式 TSC/Vite/浏览器最终验收。
- 本工具只校验数据合同/几何规则。纯用例使用合成几何，不是浏览器；`historical-audit.json` 是真实旧回执文件复核，而非当前运行。云端 Linux `/usr/bin/chromium --version` 退出 127：缺本体；缓存 TS 5.9.3/Vite 5.4.21 与项目声明 TS ~5.6.3/Vite ^6 不一致；不同阶段补充 TS5.9.3 仅同一旧 BufferSource 兼容错误。无安装、无新 clone、无模型或真库操作。

## 恢复和准入

1. 从已存在的隔离正式 f523  checkout/archive 恢复，核对 **完整** base commit/tree（`expected-r10-source.json` 内）。先应用 `AIWORK-f523-to-R8-cumulative-source-only.zip` 再应用 `AIWORK-R8-to-R10-cloud-cumulative.zip` 的 `r8-to-r10.patch`。若已有精确 R9，改用 `r9-to-r10.patch`，不能两份都应用。不要把14文件小包当完整仓库。`verifySourceTree` 只验证14个变更/新增源路径，额外的完整基线与没有无关差异必须由正式 Git/原件校验；保留其回执。
2. 用项目现有锁定/正式工具链增量构建与 TSC，记录实际命令、TS/Vite 版本、前后 source digest、退出码、`build/main.js` SHA。禁止借旧 bundle。当工具链欠缺或 Chromium 仍不可启动，停止真实运行，报告 `BLOCKED`；不下载安装或绕授权。
3. 只使用原有隔离 TEST workspace 和探针。先校验该 workspace 的启动回执与 fixture ID/确切列表；`bindRun` 要求 official startup receipt 的 loopback host/port/workspace 与显式 TEST 夹具一致，且 local bundle、实时 `/workbench/main.js`、`style.css` SHA 一致。buildReceipt 必须真实记录 `baseCommit,baseTree,baseVerificationSha,sourceDigest,bundleSha,typescriptVersion,viteVersion,command,exitCode`; 生成回执前后检查源码；适配器不能代替官方 build provenance。禁止真实工作库。
4. 本工具不启动服务/安装工具/创建任何资产，也不自建伪造测试端点。优先复用已有正式 backend 和 R7/R8 的合成持久化夹具，若未找到，严格使用原种子脚本在新授权 TEST workspace 小范围准备（费额外授权时先停止）。

## 如何接入现有探针（避免重复造轮子）

`visual-contract.cjs` 无外部依赖，供现有 Playwright 脚本 require。把它与 `expected-r10-source.json` 放在该次既有 D 盘隔离 run 中。原证据 ZIP 内已有 `matrix.cjs`、`canvas/probe.cjs`、`governance/probe.cjs`、`prompt/probe.cjs`、`resource/probe.cjs`；不要仅复制带旧机器硬编码路径的脚本后声称当前通过。保留其真实 fixture 路由、实际版本/内容 SHA、并发与取消断言，按当前正式测试环境参数化原路径。

```js
const gate = require('./visual-contract.cjs');
const expected = require('./expected-r10-source.json');
const run = await gate.bindRun({base, sourceRoot, sourceManifest:expected,
  buildBundlePath, buildReceipt, fixture:{scope:'SYNTHETIC_TEST_ONLY',id:fixtureId,workspace:testWorkspace},
  serverReceipt});  // 真实 backend LISTENING 回执，不手填
// 普通矩阵可直接使用这个 guard；不要与已有 route.continue() 处理器叠加。
const guard = gate.installReadOnlyGuard(ctx, base); await guard.attach();
// 在原探针完成其真实 goto/click/fit 状态后执行，expect 必须引用实际 seed receipt 的 ID。
const expect = {route:'current-work',scenario:'governance-selected',ids:expectedTaskIds,
  selectedId:targetTaskId,unobserved:true,density:{'1536x840':9,'1920x1080':12}};
const snapshot=await gate.captureStable(page,{route:expect.route,scenario:expect.scenario,expect});
const jpeg=await page.screenshot({path:actualScreenshotPath,type:'jpeg',quality:92});
const row=gate.recordSnapshot({run,expect,snapshot,ledger:guard.ledger,screenshotBuffer:jpeg,
  browser:{name:'Chromium',version:browser.version(),mode:'real browser synthetic fixture'}});
// 保留 row.issues、截图和失败；不要只记录 exit=0。结束时验证执行期间文件未变：
await run.verifyUnchanged();
```

对于 canvas 延迟请求计数、取消与模拟故障路由，保留原专用 guard 的请求拦截/时间延迟逻辑，仅把真实日志明确传为 `{writes,external,pageErrors,badHttp:[{status,path}]}`，各阶段以真实起止位置保留日志增量（完整 run 日志继续保留，勿丢弃前序故障）；其中未观察数组不得写成空以假通过；外部和非 GET/HEAD 要拦截+记账，而非仅记录。预定故障只允许准确已声明的 GET 路径（`expect.faultPath`），标记为注入故障，不冒充实际业务故障。`recordSnapshot` 额外验证：12选中 cap 拒绝时 `existingFacts={capRejected:true,readRequests:0}`；batch 实际 `peak:2,fixedImages:12,cancellationMax:实际观察<=2,offscreenReads:实际非当前可见ID请求数量`；这些必须来自原探针真实测量，不是照抄数字。Prompt 真实固定正文 SHA 从 seed/readback 原始固定 `prompt_text` UTF-8 计算，不取截图或页面自报状态。两版本分别选择 ID、浏览预览、在**明确隔离的浏览器权限和测试剪贴板**中点击真实复制按钮，读取剪贴板 SHA（`existingFacts.copiedSha256`）；不发送、不签署、不覆盖真实用户剪贴板。如读剪贴板不可用则报告未验证，而不是用预览摘要冒充。

### 同版 29×2 + 专项

`gate.ROUTES` 为29路由映射，`captureStable` 检查正式 app dataset、渲染根、确切中文标题、无当前可视加载状态、实际 fixture IDs/选择状态；稳定三次才允许取证，超时仍返回红项，不把占位截图算成功。默认标题据R7实际正式标题；知识提示词范围显式 `heading:'提示词库'`，成果画布标题允许项目名后缀。矩阵只提供 `{route,scenario:'route'}`，不需全部页有假数据。UI 样式真实采用 `data-palette=aiwork-v3` **及 `data-appearance=pearl`**：历史 shell `data-scheme=dark` 是旧路由结构属性，不能误认当前深色。再校验实际背景、主/次按钮、活动导航，不以 token 单独证明视觉。

必须额外在两桌面尺寸保存实际专项（`gate.TARGET_SCENARIOS`）：

- 治理：12 TEST 任务实际项目/状态/日期、选中精确 ID、外部未观察、明确筛选空。密度至少 9 / 12 完整可见行（阈值可产生真实红项，不因版式改动自动放行），检查独立 inspector scroll 与主从宽度/对齐。
- 知识：6实际条目 ID、固定两版本 Latest/Recommended，不替代来源；真实空库/筛选空/指定遭阻 GET 故障三种状态与新增/导入、清条件、重读（只看操作，不自动写）。
- 工具：7登记真实ID，检视来源/授权和固定入口；不调用工具。
- Prompt：2独立固定结果分别按精确ID＋正文SHA＋实际复制SHA，选中项必须在自身列表完整可见。旧签署证据不自动更新。
- 画布：12真实固定图片混PNG/JPEG比例。Fit 后全部卡片矩形必须在视口且不被浮动工具或缩略导航盖住；需真实预览时检查 12 img 并由既有探针核原件 SHA/尺寸。保留 12 cap拒绝、8批次并发2/切页取消/可见范围约束等原真实业务断言。
- `validateTransition(before,after,{kind,sameRecord})`：由原探针捕获同一实际候选/尺寸的前后状态。新选择不得跳主从宽度/旧滚位；同记录再读需确实从非零独立滚位验证保留；Prompt 真实版选择不滚整页。每尺寸至少 governance/knowledge/tools/prompt 切换 + governance/knowledge 同记录滚位。真正不溢出时记明观察值，不伪造滚动。

`validateBatch(rows,{transitions})` 统一检查同一 sourceDigest/bundle/CSS、截图SHA、实浏览器身份、58个唯一路由、32个重点状态、前后滚动证据、同尺寸统一顶栏/侧栏和实际错误日志；缺任一则 `REVIEW_REQUIRED`。几何/数据全部满足也只标 `AUTOMATED_GEOMETRY_AND_FIXTURE_PASS_HUMAN_VISUAL_REVIEW_REQUIRED`，仍要人工看整套真实截图、对比R7/R8，检查美感、字体与视觉层次，再做真实Windows宿主验收。它不声称专业软件能力或原生安装闭环。

## 允许独立运行的纯检查（已实际执行）

`node contract.test.cjs` — 正负纯合成几何/合同验证；不调用真实 UI。`python audit-historical.py <R7证据ZIP> <R8证据ZIP>` — 逐 SHA 检查既有真实证据，不新拍。`recovery-audit.json` — f523 历史增量、wheel、旧门禁只读审计，不包含可替代当前前端依赖的产物。
