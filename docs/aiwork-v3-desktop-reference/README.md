# AIWORK · 桌面演示

完整解压后，用 Windows 桌面 Chrome 双击 [index.html](index.html)。入口旁的 assets、JS 和 CSS 请保持相对位置。无需安装、登录、启动服务或联网。全屏演示建议按 F11。实际验证使用 Windows Chrome 159，未测其他浏览器。

首次打开是「潮汐回声」示例，可点「项目 → 空白项目」从零开始。完整步骤、实测截图、旧入口去向和未接入项见 [guide.html](guide.html)，也可从应用右上角「演示数据」进入。

- **A**　空白项目拖入下方展厅图，写下想法 → 打开混合项目 → 主海报对比 → 退回 V2 → 交付中核对另两项通过。
- **B**　海报对比 → 侧栏待处理 → 视频权限请求 → 查看授权范围并模拟决定 → 最近交件中定位宣传片 V2 → 播放与时间点批注 → 返回对比。
- **C**　预览已通过的导视展板 → 保存候选 → 选择「林间来信」→ 复用到本项目 → 换纸艺展品牌、资料和知识 → 先预览模拟授权，再撤权预览 → 固定当前版本。
- **纯 Agent**　左侧「项目 → 文档归档与巡检」，可筛选、看证据、比较和回退策略。点击顶部「组装本轮指令」开始。

首次演示后会记住工作位置。重演前可在「演示数据 → 重置演示」恢复初始状态，这会清除本原型自行保存的所有项目、草稿、缩略图和操作。使用相同浏览器、配置和文件路径。禁用存储、私密模式或清除站点数据会影响续接。

## 范围

仅使用演示素材。两个视频为本地制作的 30 秒无声样片。外部交件、技术检查、人工审稿、许可、模型、Agent、费用、策略评估、AAOS 授权与撤权均为模拟。本原型只保存浏览器状态，不读取真实库、不发指令、不操作宿主、不写数据库。请勿输入真实客户资料。

## 浏览器验证

[普通窗口与全屏截图记录](output/playwright/checks.json) · [全屏路径记录](output/playwright/full-paths.json)。work/demo.cjs 是可选的验证脚本，运行原型无需脚本。在已有 Playwright、Chrome 和 Node 的环境从本目录运行 node work/demo.cjs 或 node work/demo.cjs --full 可复核，前者会更新截图。使用原生窗口并关闭页面联网。窗口控制只用于设置和读取 Chrome 全屏，页面流程采用 Playwright 鼠标键盘，没有强制点击、页面脚本注入或改写状态。

## 素材

沿用本项目 AIWORK 图形标识与 V2 已有的 Lucide 图标，许可随附于 assets/LUCIDE-LICENSE.txt。海浪、导视、展厅与鲸的图片为本次合成，海报文字与版式为原型排版，静音样片由本机 FFmpeg 合成。宿主名称用于表示模拟交回来源。

## 宣传片审片

直接打开 [review.html](review.html) 进入展厅宣传片 V2 的第 9 秒。也可从画布顶部的「视频审片」进入。点右侧 00:14:00 的批注，查看展墙上的选区和对应的时间段。

- 按空格播放或暂停，左右箭头逐帧。I 与 O 设定入点、出点，循环按钮重复播放选段。R 后在画面拖框，C 写批注。时间码按分、秒、帧排列，样片为 24 fps。
- 「上版复核」可打开 V1 的开场意见。用并排和划线对照两个版本的相同时间码。两版同步播放以浏览器媒体时钟为准，没有针对重排镜头做自动匹配。
- 「整理返工单」从待修改的镜头、意见和复核项生成可核对的指令，附版本、时间码与参考帧。快照可在历史回看，临时草稿关闭后丢弃。只有选择「退回」才改变审稿结论。
- 「制作与交付」里可看脚本、分镜、素材与交付规格。用户选取的本地演示视频或音频通过浏览器临时播放，受浏览器编码支持限制。重新打开后只保留文件名，工程文件不解析。未生成真实代理、母版或竖版，未接剪辑软件。请只使用虚构样例。

[视频交互记录](output/playwright/video.json) 对应 work/video.cjs，额外的文件选择测试使用压缩包自带的 cut1.mp4。

正式工程手动回收边界：[PSD/XCF 固定原件保全](NATIVE-ORIGINAL-PRESERVATION.md)。这不是原型功能、Photoshop 接入或验收回执。

## Phase 3 candidate: native return and Observer read boundaries

- Native originals: [PSD v1 / XCF fixed-byte manual return](NATIVE-ORIGINAL-PRESERVATION.md). The same attempt/result endpoints are retained. A registered PSD is an opaque, size-bounded, fixed original; its validated PNG/JPEG preview is separate. The package does not open any creative host or certify professional editability.
- Observer client activity is the read-only `client_activity` projection of the existing Observer snapshot. A locally approved project, registered observe-capable client, and fresh exact source are required. Stale terminal history does not mask current valid evidence; unresolved old execution remains `STALE`. `UNKNOWN`, `UNAUTHORIZED`, and unavailable evidence must not become an actual zero. No new routes or agent control are added.
- Reproduction: the native return browser/three-start protocol is listed above; `tests/unified/test_v11_audit_rework.py` checks Observer freshness and scope using the actual loopback route. Keep browser source, packaged behavior, and committed-artifact attestations separate. An independent candidate is neither a release nor professional acceptance.
