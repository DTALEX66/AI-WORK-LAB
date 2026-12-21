# AIWORK V2 · 工作台交接参考

[执行任务说明](DOT-PROMPT.md) · [当前工程入口](../../PROJECT_CURRENT.md) · [正式工作台](../../apps/workbench/) · [正式后端](../../backend/)

本目录只记录独立原型和合成示例，不证明真实交接或专业签收。正式前后端变化以[现行集成候选](INTEGRATION-CANDIDATE.md)、真实源码和绑定证据为准。

## 打开原型

在已检出的工作副本中，用浏览器打开 [prototype/index.html](prototype/index.html)。GitHub 文件页只展示源码。原型无需启动服务，数据均为合成示例。刷新或切换场景后会丢弃本页改动。试用时不要输入真实资料。

![工作台](screens/01-home.png)

| 从何处进入 | 观察重点 | 对照图 |
|---|---|---|
| 左下角原型场景 → 首次使用 | 没有项目时直接写一句需求 | [首次使用](screens/02-start.png) |
| 工作台 → 新建任务 | 适配制作目标与角色，再固定本轮 | [整理](screens/03-edit-5.png) · [交接](screens/04-brief-1.png) |
| 提示词库 | 修改模板不会覆盖旧轮次 | [模板与快照](screens/05-prompts.png) |
| 工作台 → 对比并验收 | 两版与对应交接单、技术检查和专业决定分开 | [版本](screens/06-review-1.png) |
| 补齐模型贴图 | 旧缺件版保留，同轮补件新增版本 | [缺件](screens/07-review-2.png) · [补件](screens/20-supplement.png) |
| 执行与审批 | 失败与证据未知分开处理 | [失败](screens/08-run-201.png) · [未知](screens/11-run-199.png) |
| 工具目录、项目资料、问题与维护 | 区分连接资格、引用复查与维护闭环 | [工具](screens/09-tools.png) · [资料](screens/13-resources.png) · [复查](screens/22-flagged.png) · [维护](screens/14-cases.png) |
| 能力地图或 Ctrl + K | 通过旧标识找回原有用途 | [地图](screens/16-map.png) |

## 阅读对照表

表格以交接时的仓库基线 `0de0bb1ff5c3` 为参照。内容用于发现遗漏，不能替代现行登记、接口实测或真人验收。

- [能力族](reference/families.csv) 区分原台账状态与 V2 展示深度。30 族中支持代表性交互的有 14 族，另有 12 族样例及 4 族索引。V1 中有 9 族缺少明确入口。
- [旧入口](reference/legacy.csv) 列出 56 个标识的原状态与新去向。高级流程编排保留延期，团队协作保留原范围决定。
- [正式视图](reference/views.csv) 记录 28 条导航声明，需在实际工作台验证可达性。
- [扩展建议](reference/ideas.csv) 将 23 份公开参考整理为 18 条建议，列出代价、验证方法与当前限制。优先考虑原件和依赖清单、文件身份、提示词快照与引用变更。建议顺序不代表已排期或已接通。

参考文件的校验清单见 [SHA256SUMS.txt](SHA256SUMS.txt)。在本目录执行 `sha256sum -c SHA256SUMS.txt` 可核对参考文件。ARC 01 为合成案例。图标使用 Lucide，见[随附许可](prototype/assets/LUCIDE-LICENSE.txt)。
