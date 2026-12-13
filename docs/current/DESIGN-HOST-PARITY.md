# AI-WORK-LAB：建筑学长设计宿主操控对标

范围：对标建筑学长与 WorkBuddy 可观察的宿主控制和任务交付能力，独立实现；不复制对方应用、资产、私有接口或模型。生成效果图、营销说法、菜单出现、导出模型和实际控制原生宿主分开记录。工作台组织任务和核验；设计计算和原件继续在原软件完成。

## 证据与施工顺序

| 宿主能力 | 已看到的参考证据 | 本项目入口与验收 |
|---|---|---|
| Blender | 用户的桌面截图有「Blender 自动建模」；官方工具页另有可导入 Blender 的文件输出，两者不是同一事实。 | 首条直接操控：读取可编辑网格名称与尺寸；任务内选对象，设定轴向尺寸或沿轴移动；保存新 .blend，自动回收 PNG + 原件 + 读回。后续创建几何、旋转、材质/灯光/相机、批量操作和导出逐项补齐。 |
| SketchUp | 官方明确宣称桌面接管 SU 建模，另有 CAD 平面转 SU 与渲染插件；未在本机验证对方宿主控制。 | 用 SketchUp Ruby API 与可撤销操作；先墙体/开洞/组件变换，保存 .skp 副本，重开检查组件 ID、位置、单位。 |
| AutoCAD | 官方桌面宣称 CAD 绘图；在线「图转 CAD」「CAD 智能体」另列。 | 通过 AutoCAD 官方宿主 API；先图层/线与可编辑尺寸，保存 .dwg，重开对比实体、图层、坐标与标注。文件读写不登记为宿主控制。 |
| Rhino / Grasshopper | 官方桌面宣称 Rhino 控制；界面有 Rhino/GH 入口。McNeel 本身另有 RhinoCommon 和 Grasshopper SDK。 | 复用 Rhino 官方扩展：Rhino 曲线/曲面与 .3dm 单独核验；GH 参数/重算与 .gh 另测，不能互代。 |
| 3ds Max | 官方列渲染插件，用户桌面可见自动建模类别。 | 以宿主原生 SDK 为准：建/改网格、对象变换、场景 .max 保存和回开。插件安装和截图不计通过。 |
| Revit | 官方列 Revit 渲染插件，用户桌面有自动建模类别。 | Revit 宿主事务中跑墙/门窗等类型化 BIM 操作，保存 .rvt 副本，重开核对类型/标高/参数。导出图不计通过。 |
| Photoshop | 官方桌面宣称 PS 绘图；不等同现有插件已验证。 | 优先接已有 Adobe 宿主集成：图层、选区、批量修改与 .psd 回存，按原生宿主验收。 |
| 云端 / 图像生成 | 官网另列文字/图片建模、图转 CAD、实时渲染；桌面直控和云端生成不能混算。 | 可单独接已有工具，当前不列为已复刻的宿主操作。 |

最低验收：用户触发、绑定项目/任务/修订和输入 SHA、宿主实际运行、原件不覆盖、产物具备原生可编辑性、宿主重新打开并读回对象/尺寸或业务字段、结果版本与记录可恢复。先做功能对齐；随后升级统一回执、撤销/重试、批量和跨工具交接，不把产品改成单独的建模画布。

## WorkBuddy 对标

对齐任务工具选择、运行位置、任务组与结果回收；工作台核心仍是设计软件任务和工作流治理，不复制通用办公套餐。WorkBuddy 的[任务栏](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Task-Bar)把技能、连接器和权限放在同一任务入口；其[助理接入指南](https://www.workbuddy.cn/docs/workbuddy/Wecom-Guide)描述可调用已安装工具、MCP 与 Computer Use，[多端协同](https://www.workbuddy.cn/docs/workbuddyapp/features/Multidevice)说明在获授权的桌面任务上远程执行。这里的相关文档不是对某一设计软件直控成功的实测证据。

优先级：可测量的原生宿主 API 优先；界面操作只在缺原生接口时补位，并单独按真实界面/版本验收。远程跨设备调度独立排期，不与本地直控混为一种上线状态。

## 官方来源

- [建筑学长客户端](https://www.jianzhuxuezhang.com/app)、[工具大全](https://www.jianzhuxuezhang.com/tools)、[渲染插件](https://www.jianzhuxuezhang.com/ai/plugin_download)。
- [建筑学长云端自动建模](https://www.jianzhuxuezhang.com/tutorial/ccc75538e25b4c2fa0c58fd02e7a5242)、[图转 CAD](https://www.jianzhuxuezhang.com/tutorial/c59e12f18bbe481ca80849828d74f20b)。
- [Blender 4.3 CLI](https://docs.blender.org/manual/en/4.3/advanced/command_line/arguments.html)、[SketchUp Model Ruby API](https://ruby.sketchup.com/Sketchup/Model.html)、[Rhino / Grasshopper 开发文档](https://developer.rhino3d.com/)。

### 2026-12-12 宿主取证

- **Rhino/GH**：复核 [McNeel RhinoAI](https://github.com/mcneel/RhinoAI) 官方源码 c7f573c616786f4411977ad8df8285b2d9462bb1。插件源包含对象枚举、选择、文件保存以及 Grasshopper 摘要。官方接入流程需要已安装并授权的 Rhino；Rhino 8 从 PackageManager 安装 Rhino-MCP-Platform，由宿主 MCPConnect 提供 router 接入。只核对了源码与接口，本轮云端没有 Rhino 进程，也没有连上的 Windows/Mac 宿主。后续用已安装宿主做 3DM 的对象读回、写副本并重开；Grasshopper 用真实定义改参数、求解、保存再读。不得用离线 3DM 转换冒充验收。
- **Blender**：增加单轴欧拉角旋转，输入角度（度制），用 Blender 保存与读回，接收可编辑原件和 PNG 预览。现阶段不自动转换四元数/轴角对象。
- **Blender 空场景建模**：从任务输入对象名称及 XYZ 尺寸，无需源文件。生成原生、可编辑的长方体网格；结果自动回收预览和 .blend，重开核对尺寸、顶点与面数。它不包含自由文字自动生成任意模型，也不替代 Rhino、SketchUp 或 CAD 的宿主验收。
- **Blender → GLB**：成果审阅可将当前版本的 .blend 交给本机 Blender 原生导出 GLB。仅导出可见静态网格，不含相机、灯光或动画，也不替代原 .blend。导出固定到成果 ID 与原件摘要，成功后保存字节并可重启读回。空场景展台测试保留 8 个空间角点、原点与物体名称，6 个四边面转换为 12 个三角面；GLB Y-up 与重导入 Blender Z-up 轴向均核对。未验证其他接收软件或特殊单位设置。
- **GLB 单位与第二宿主**：Blender 4.3.2 的原生导出实测未套用场景的单位比例。工作台现把 Metric/Imperial 的场景比例转成 GLB 的米制根变换；未声明单位时保持 1:1。新旧导出缓存分开，避免把旧比例的文件再交付。使用 0.01 m/单位、偏离原点的测试场景，经已安装工作台导出、重启下载，独立 Blender 和 Godot 4.7.2 均读回真实尺寸与位置。这验证了静态 GLB 交换，不代表已能操控 Godot 编辑器或其他 CAD 宿主。
- **FreeCAD（新增的开源 CAD 宿主）**：云端 Linux 的已安装工作台调用 FreeCAD 1.0.0 原生 Python/Part 运行时。任务内新建名为「展台底座」的 Part::Box，参数为 1000 × 600 × 200 mm；退回后用首稿摘要定位原件，仅把宽度改为 750 mm 并保存二稿。服务重启后两版 FCStd 仍可下载，独立 FreeCAD 进程重新打开并另存可编辑修改；首稿原字节不变。技术预览是参数等轴投影，不是 GUI 截图；专业验收保持未签。限定该类型化操作和已由工作台生成的原件，不等于控制 AutoCAD、Rhino、SketchUp 或任意 FreeCAD 命令；Windows 尚未验证。
- **FreeCAD 中心通孔**：对已退回的本任务 FCStd 生成新版本。FreeCAD 使用原生 Part::Cylinder + Part::Cut，中心跟随箱体尺寸表达式，预览标记孔位。已安装 Linux 工作台以 1000 × 750 × 200 mm 展台为二稿，三稿开 Ø120 mm 走线通孔，重启后三版字节分别读回；独立 FreeCAD 另存，将孔径改到 Ø150 mm 并将箱体加宽为 800 mm，重新打开后验证孔仍居中、贯通和实体体积。通过的是一个类型化的中心圆通孔，不代表任意曲面、孔阵列或 Windows 已验。
- **FreeCAD 通孔返修**：从同一任务已退回且具有中心通孔的原生版本出发，在工作台改现有孔径，不重建零件或叠加第二个特征。云端 Linux 的四版任务把第三版的 Ø120 mm 改为第四版 Ø180 mm；箱体 1000 × 750 × 200 mm、孔中心 (500,375) mm、原点及原生对象 ID 保持，第四版仍是一个有效可编辑实体。独立冷启动下载四版分别核对原件摘要；不等于任意孔或专业/Windows 验收。
- **FreeCAD → 可编辑二维俯视稿**：成果页按原生 FCStd 摘要导出合成展台的 1:1 毫米 SVG。四版可分别下载；同一箱体的 Ø120/Ø180 两版是同心、实际镂空的可编辑路径，不是贴在预览里的白圆。云端 Linux 的已安装工作台重启后四版 SVG 字节一致；独立 Inkscape 1.4 读取平面毫米尺度并渲染验孔。导出只覆盖已验的参数箱体与中心通孔，不含尺寸标注、高度、材质或施工属性；未在 Illustrator 或 Windows 验证。
- **FreeCAD → STEP 实体交换**：已安装 Linux 工作台按 FCStd 成果版本启动原生 FreeCAD 导出最终实体，另起 FreeCAD 进程检查后存储 STEP；重启取回的是同一份字节，不覆盖 FCStd。四版由独立 Open CASCADE 8.0.1.1 Python 接收器验证毫米、单一有效实体、尺寸和体积；第三、四版分别实测 Ø120 与 Ø180 贯通。两个运行时不同，但均属 Open CASCADE 技术家族；没有验证其他商业 CAD、Windows 或参数历史迁移。
- **Inkscape 可编辑平面返稿**：对已退回的本任务 CAD 版，工作台在原毫米俯视稿上加入独立的可编辑标题层，调用本机 Inkscape 设置标题配色并保存 SVG、渲染 PNG，再自动回收为下一版；原 FCStd 和孔位保持不变。云端 Linux Inkscape 1.4 独立重开，可在副本上再改色，原字节不变。仅此类型化设计动作，不是通用操作接管，也非 Illustrator、真正设计签收或 Windows 验收。
- **本机宿主状态**：执行任务前在工作台本机实读 Blender 版本、FreeCAD Python/Part 导入及版本、Inkscape 版本。状态只含已找到、未找到、检查失败或未读回，不表示 Win/macOS 或商业宿主通过。云端 Linux 安装态实测三宿主缺失时禁用其新运行按钮，人工交接与历史原件/已缓存 STEP 仍可用；接口也拒绝新运行且不造结果。恢复宿主后同一任务可继续。

### 当前候选的验收边界

| 环境 / 宿主 | 已实测 | 未实测 / 恢复条件 |
|---|---|---|
| Linux / Blender 4.3.2 | 正式工作台对象读回、移动、旋转、改尺寸、创建网格；静态 GLB 米制交接（独立 Blender、Godot 读回） | 任意脚本、通用桌面接管、用户专有模型未验 |
| Linux / FreeCAD 1.0.0 | 四版原件、SVG/STEP 跨软件读回与参数孔返修；当前运行环境探测实际加载 Part | STEP 不保留建模历史；Windows FreeCAD 平台适配未验 |
| Linux / Inkscape 1.4 | Type-safe 单个活字标题与原生 SVG 返稿，原图形保留；历史原件可在宿主缺失时取回 | 任意 SVG 操作、Windows/macOS Inkscape 未验 |
| Windows 新候选 / macOS | 无本轮证据 | 需先核对对应宿主路径/二进制和打包，再在实际系统从工作台走建任务、执行、冷启动和独立重开；旧 Windows 包不代表此轮 |
| Rhino/GH、SketchUp、AutoCAD、Revit、3ds Max、Photoshop、Illustrator | 参考能力与接入方向，不是产品验收 | 已安装并授权的宿主和官方扩展/API；必须各自跑真实打开、编辑、另存和重开，保留原件与权限限制 |

本轮 174 条活路由均已实探，无缺陷响应或夹具限制。原登记行保留，新增的六条由实测结果追加；宿主控制接口的路由探测只验证合约边界，真实宿主往返以各独立证据为准。

### Windows x64 新候选静态预检（非原生验收）
- 优先发现标准 Program Files 下的 Blender 与 Inkscape 命令行入口，继续支持显式路径。FreeCAD Windows 走其自带 Python、同安装的 `FreeCAD.pyd`/ `Part.pyd` 与 DLL 路径，不把 Windows Python 当 Linux `.so` 来探测。安装脚本不搬运第三方设计软件；实际可启动性待原生 Windows 复验。
- 静态便携包采用旧验收流程的八个 SHA 固定依赖和 Python.org Windows x64 内嵌解释器；当前项目 wheel 作为新唯一产品输入，旧包不算当前版。启动、浏览器、设计宿主依然不计 Windows 通过。
- 路径依据：[Blender 命令行 Windows](https://docs.blender.org/manual/en/latest/advanced/command_line/launch/windows.html)、[FreeCAD Windows 内嵌模块](https://github.com/FreeCAD/FreeCAD-documentation/blob/main/wiki/Embedding_FreeCAD.md)、[FreeCAD 自带 Python](https://github.com/FreeCAD/FreeCAD-documentation/blob/main/wiki/Pyzo.md)、[Inkscape CLI 控制台入口](https://wiki.inkscape.org/wiki/index.php?title=Release_notes/0.48)。
