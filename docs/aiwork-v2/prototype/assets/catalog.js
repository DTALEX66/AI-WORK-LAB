const catalog=[
 {
  "k": "project",
  "group": "项目",
  "name": "项目与工作单元",
  "before": "项目列表与任务，详情重复首页",
  "level": "交互",
  "url": "project/0",
  "place": "我的项目 → 项目概况与资料",
  "gap": "本页项目隔离，未验证跨设备或数据库隔离",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "项目ID、来源路径、关联任务可读回，无跨项目污染",
  "entry": "apps/workbench/shell.ts:9679",
  "aliases": [
   "项目",
   "项目详情",
   "项目",
   "团队协作"
  ],
  "entries": [
   {
    "id": "work:projects",
    "label": "项目",
    "level": "交互",
    "place": "我的项目",
    "detail": "创建与切换项目"
   },
   {
    "id": "work:project-detail",
    "label": "项目详情",
    "level": "交互",
    "place": "项目概况",
    "detail": "看待办、交接轮次和资料"
   },
   {
    "id": "design:projects",
    "label": "项目",
    "level": "交互",
    "place": "我的项目",
    "detail": "按项目关联资料与任务"
   },
   {
    "id": "design:collaboration",
    "label": "团队协作",
    "level": "范围外",
    "place": "设置与诊断 · 技术边界",
    "detail": "保留原登记的团队协作排除决定"
   }
  ]
 },
 {
  "k": "task",
  "group": "项目",
  "name": "任务、工作流与交接",
  "before": "制作交接与返工，缺维护路径",
  "level": "交互",
  "url": "cases",
  "place": "问题与维护 → 新建维护；制作从工作台开工",
  "gap": "维护与制作共用交接，未联调取消、崩溃恢复和幂等",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "幂等、状态、重试与崩溃恢复；人工交接与结果核验完整",
  "entry": "apps/workbench/handoffs.ts:346",
  "aliases": [
   "任务包",
   "工作流",
   "编辑器",
   "目标生成包"
  ],
  "entries": [
   {
    "id": "work:task-packs",
    "label": "任务包",
    "level": "交互",
    "place": "交接单 · 导出",
    "detail": "只导出文字和资料名，无真实附件包"
   },
   {
    "id": "work:workflows",
    "label": "工作流",
    "level": "样例",
    "place": "制作与维护交接",
    "detail": "共享步骤，未做自定义流程库"
   },
   {
    "id": "work:workflow-editor",
    "label": "编辑器",
    "level": "延期",
    "place": "交接步骤",
    "detail": "保留高级流程编辑原入口，未启用编排"
   },
   {
    "id": "design:plan",
    "label": "目标生成包",
    "level": "交互",
    "place": "交接单 · 固定副本",
    "detail": "保留需求、目标、提示词与本次要求，非真实生成包"
   }
  ]
 },
 {
  "k": "execution",
  "group": "执行",
  "name": "外部 Agent 与执行器",
  "before": "失败、审批等静态样例",
  "level": "交互",
  "url": "runs",
  "place": "执行与审批 → 记录与审批",
  "gap": "未接真实执行器，授权不启动任务",
  "status": "PARTIAL",
  "expect": "复用交接与核验；一个会话一个拥有者，取消与结果不伪造",
  "entry": "apps/workbench/shell.ts:1266",
  "aliases": [
   "智能体",
   "执行",
   "执行详情"
  ],
  "entries": [
   {
    "id": "work:agents",
    "label": "智能体",
    "level": "样例",
    "place": "执行与审批 · 协作者",
    "detail": "查看样例角色，未管理真实执行器"
   },
   {
    "id": "work:executions",
    "label": "执行",
    "level": "交互",
    "place": "执行与审批",
    "detail": "记录筛选与失败恢复"
   },
   {
    "id": "work:execution-detail",
    "label": "执行详情",
    "level": "交互",
    "place": "执行与审批 · 流程记录",
    "detail": "点击具体步骤查看负责人和证据"
   }
  ]
 },
 {
  "k": "permissions",
  "group": "执行",
  "name": "授权与权限",
  "before": "一次授权、拒绝，授权范围简略",
  "level": "交互",
  "url": "run/200",
  "place": "执行与审批 → 一次访问",
  "gap": "模拟授权只对样例文件有效，真实策略执行与撤销待接",
  "status": "PARTIAL",
  "expect": "Observer只读，Control写入校验范围和状态",
  "entry": "apps/workbench/shell.ts:1266",
  "aliases": [
   "审批中心"
  ],
  "entries": [
   {
    "id": "work:approvals",
    "label": "审批中心",
    "level": "交互",
    "place": "执行与审批 · 等待审批",
    "detail": "可拒绝或模拟一次授权，不触发执行"
   }
  ]
 },
 {
  "k": "telemetry",
  "group": "执行",
  "name": "采集与运行监测",
  "before": "只有步骤与证据文字",
  "level": "样例",
  "url": "run/199",
  "place": "执行与审批 → 证据未知与补证清单",
  "gap": "未读取本机进程或私有会话，仍缺真实采集",
  "status": "PARTIAL",
  "expect": "真实投影；保留私有正文限制；不可用如实显示",
  "entry": "apps/workbench/shell.ts:1184",
  "aliases": [
   "监控",
   "观察者"
  ],
  "entries": [
   {
    "id": "work:monitoring",
    "label": "监控",
    "level": "样例",
    "place": "执行与审批 · 观察",
    "detail": "无实时监控"
   },
   {
    "id": "work:observer",
    "label": "观察者",
    "level": "样例",
    "place": "执行与审批 · 观察",
    "detail": "不采集私有会话"
   }
  ]
 },
 {
  "k": "usage",
  "group": "执行",
  "name": "用量、成本与资源",
  "before": "只有零散的费用未知",
  "level": "样例",
  "url": "project/0",
  "place": "项目概况 → 用量依据",
  "gap": "未知、计量、估计分列，未接计费或资源监测",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "实测与估计分开，未知不填0",
  "entry": "apps/workbench/shell.ts:1184",
  "aliases": [
   "用量缓存"
  ],
  "entries": [
   {
    "id": "work:usage",
    "label": "用量缓存",
    "level": "样例",
    "place": "项目概况 · 查看明细",
    "detail": "实测、估计、未知分开，未采集"
   }
  ]
 },
 {
  "k": "issues",
  "group": "执行",
  "name": "问题汇总与修复核验",
  "before": "单次失败可修正，缺问题汇总",
  "level": "交互",
  "url": "cases",
  "place": "问题与维护 → 关联尝试与复验",
  "gap": "问题状态随版本变更，未验证真实复现与修复",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "问题、修复、尝试和证据链可追溯",
  "entry": "apps/workbench/handoffs.ts:346",
  "aliases": [],
  "entries": []
 },
 {
  "k": "solutions",
  "group": "执行",
  "name": "维护方案与适用性",
  "before": "缺少",
  "level": "交互",
  "url": "cases",
  "place": "问题与维护 → 适用方案",
  "gap": "可带入修复要求，未检索外部案例或验证有效性",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "不可变修订、适用范围、中文检索和VERIFIED依据保留",
  "entry": "apps/workbench/handoffs.ts:346",
  "aliases": [],
  "entries": []
 },
 {
  "k": "software",
  "group": "工具",
  "name": "软件、路径与环境",
  "before": "工具名与未探测提示",
  "level": "样例",
  "url": "tools",
  "place": "工具目录 → 资格与试用",
  "gap": "未探测软件、路径、版本和实际可用资格",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "安装、版本、探测、授权、可执行分别记录",
  "entry": "apps/workbench/shell.ts:3444",
  "aliases": [
   "软件环境",
   "软件",
   "试用方案",
   "试用失败",
   "试用读回"
  ],
  "entries": [
   {
    "id": "work:environment",
    "label": "软件环境",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "拆分版本、路径与可用性，未探测"
   },
   {
    "id": "work:software",
    "label": "软件",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "未读取本机软件清单"
   },
   {
    "id": "work:trial-plan",
    "label": "试用方案",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "展示隔离试用条件，未试用"
   },
   {
    "id": "work:trial-failure",
    "label": "试用失败",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "展示失败处理，未采集实际执行日志"
   },
   {
    "id": "work:trial-readback",
    "label": "试用读回",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "展示回读条件，未真实重开"
   }
  ]
 },
 {
  "k": "configuration",
  "group": "治理",
  "name": "受管配置、规则与技能",
  "before": "缺少",
  "level": "样例",
  "url": "settings",
  "place": "设置与诊断 → 规则与隐私",
  "gap": "仅展示范围、差异、恢复点，未改系统配置",
  "status": "PARTIAL",
  "expect": "局部配置可恢复，不覆盖原生认证和全局环境",
  "entry": "apps/workbench/shell.ts:3444",
  "aliases": [
   "规则适配",
   "隐私与采集",
   "设置",
   "规则策略",
   "系统设置"
  ],
  "entries": [
   {
    "id": "work:rules-adaptation",
    "label": "规则适配",
    "level": "样例",
    "place": "设置与诊断 · 规则与隐私",
    "detail": "仅说明示例差异，不能编辑作用域"
   },
   {
    "id": "work:privacy",
    "label": "隐私与采集",
    "level": "样例",
    "place": "设置与诊断 · 规则与隐私",
    "detail": "展示采集范围，未做数据策略执行"
   },
   {
    "id": "work:settings",
    "label": "设置",
    "level": "样例",
    "place": "设置与诊断",
    "detail": "页面内可查边界，未修改实际设置"
   },
   {
    "id": "work:rules-policy",
    "label": "规则策略",
    "level": "样例",
    "place": "设置与诊断 · 规则与隐私",
    "detail": "不代替真实授权"
   },
   {
    "id": "design:settings",
    "label": "系统设置",
    "level": "样例",
    "place": "设置与诊断 · 恢复与更新",
    "detail": "只读说明，无导入、恢复和升级动作"
   }
  ]
 },
 {
  "k": "evidence",
  "group": "验收",
  "name": "证据、回执与验收",
  "before": "按轮回查，同轮补件只返回最新版",
  "level": "交互",
  "url": "review/1",
  "place": "成果验收 → 版本历史与本轮交接单",
  "gap": "样例编号可核对，无真实文件摘要或签名验证",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "拒绝错任务、错版本、重复和假回执",
  "entry": "apps/workbench/shell.ts:8347",
  "aliases": [
   "交付",
   "可信",
   "审计追踪",
   "证据区间",
   "交付中心",
   "证据系统"
  ],
  "entries": [
   {
    "id": "work:delivery",
    "label": "交付",
    "level": "交互",
    "place": "成果验收 · 文件清单",
    "detail": "核对回传与交付包类别，未组装实际包"
   },
   {
    "id": "work:trust",
    "label": "可信",
    "level": "样例",
    "place": "成果验收 · 查看检查依据",
    "detail": "无真实内容校验和签名"
   },
   {
    "id": "work:audit",
    "label": "审计追踪",
    "level": "索引",
    "place": "交接单与版本历史",
    "detail": "缺统一审计查询与完整操作日志"
   },
   {
    "id": "work:evidence",
    "label": "证据区间",
    "level": "样例",
    "place": "执行详情 · 接续信息与证据范围",
    "detail": "只能看样例范围，缺证据区间查询"
   },
   {
    "id": "design:deliverables",
    "label": "交付中心",
    "level": "交互",
    "place": "成果验收",
    "detail": "区分原件、依赖、预览、交付包"
   },
   {
    "id": "design:evidence",
    "label": "证据系统",
    "level": "交互",
    "place": "成果验收 · 历史与检查依据",
    "detail": "样例记录定位，旧投影不复活"
   }
  ]
 },
 {
  "k": "session",
  "group": "执行",
  "name": "会话与上下文接续",
  "before": "缺少",
  "level": "样例",
  "url": "run/201",
  "place": "执行与审批 → 接续信息",
  "gap": "只展示任务与会话的引用关系，不采集正文或恢复会话",
  "status": "PARTIAL",
  "expect": "会话引用与任务分离，不复制私人会话",
  "entry": "apps/workbench/shell.ts:11533",
  "aliases": [
   "记忆",
   "制作记录与待继续"
  ],
  "entries": [
   {
    "id": "work:memory",
    "label": "记忆",
    "level": "索引",
    "place": "执行详情 · 接续信息",
    "detail": "只保留会话引用，不复制私有正文"
   },
   {
    "id": "design:records",
    "label": "制作记录与待继续",
    "level": "交互",
    "place": "工作台 · 项目任务",
    "detail": "可接续本页草稿，未做跨会话存储"
   }
  ]
 },
 {
  "k": "candidate",
  "group": "资料",
  "name": "知识候选与未来 AAOS 接口",
  "before": "只有 AAOS 样例引用",
  "level": "样例",
  "url": "resources",
  "place": "项目资料 → 方法与来源",
  "gap": "仅候选与许可摘要，无写回、晋升或同步",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "独立运行，不修改AAOS，候选不直接晋升权威知识",
  "entry": "apps/workbench/shell.ts:4451",
  "aliases": [],
  "entries": []
 },
 {
  "k": "cleanup",
  "group": "治理",
  "name": "维护清理与恢复",
  "before": "缺少",
  "level": "样例",
  "url": "settings",
  "place": "设置与诊断 → 恢复与更新",
  "gap": "清理范围和恢复条件只读，未操作磁盘",
  "status": "PARTIAL",
  "expect": "清单范围清理与恢复可读回，不删除用户作品",
  "entry": "apps/workbench/shell.ts:3444",
  "aliases": [],
  "entries": []
 },
 {
  "k": "radar",
  "group": "工具",
  "name": "外部软件与能力情报",
  "before": "仅列工具类型",
  "level": "样例",
  "url": "tools",
  "place": "工具目录 → 资格与试用",
  "gap": "登记和试用分开，未抓取外部资料",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "信息来源、日期、探测与资格有区别",
  "entry": "apps/workbench/shell.ts:2574",
  "aliases": [
   "能力资产",
   "能力目录"
  ],
  "entries": [
   {
    "id": "work:capabilities",
    "label": "能力资产",
    "level": "交互",
    "place": "能力地图",
    "detail": "按场景查找，不能安装或激活能力"
   },
   {
    "id": "design:capabilities",
    "label": "能力目录",
    "level": "交互",
    "place": "能力地图",
    "detail": "定位到相关业务位置，未接正式能力接口"
   }
  ]
 },
 {
  "k": "design-knowledge",
  "group": "资料",
  "name": "设计知识、方法与提示词库",
  "before": "模板可修订，缺独立修订历史",
  "level": "交互",
  "url": "prompts",
  "place": "提示词库 → 修订历史与任务使用记录",
  "gap": "恢复会新建修订，无正式库写入及索引重建",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "内容、来源、修订、中文短词与索引重建保全",
  "entry": "apps/workbench/shell.ts:4451",
  "aliases": [
   "知识与提示词库"
  ],
  "entries": [
   {
    "id": "design:knowledge",
    "label": "知识与提示词库",
    "level": "交互",
    "place": "提示词库 · 修订历史",
    "detail": "模板留在本页，不引入正式知识库"
   }
  ]
 },
 {
  "k": "design-prompt",
  "group": "资料",
  "name": "提示词生成与反推",
  "before": "可套用模板，无逆向整理",
  "level": "交互",
  "url": "prompts",
  "place": "提示词库 → 从成品整理",
  "gap": "人工拆解与变体，未调用生成或反推模型",
  "status": "PARTIAL",
  "expect": "提示词导出不算作品生成",
  "entry": "apps/workbench/shell.ts:13365",
  "aliases": [
   "提示词工程"
  ],
  "entries": [
   {
    "id": "design:prompt-intelligence",
    "label": "提示词工程",
    "level": "交互",
    "place": "提示词库 · 从成品整理",
    "detail": "人工拆解与改写，未调用反推模型"
   }
  ]
 },
 {
  "k": "design-plan",
  "group": "项目",
  "name": "需求、创意方向与方案",
  "before": "需求与单一模板",
  "level": "交互",
  "url": "edit/new/0",
  "place": "整理交接单 → 方案与交付条件",
  "gap": "可固定方向、验收约束；无模型诊断与自动规划",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "方案修订与任务信封关联，旧只读合同兼容",
  "entry": "apps/workbench/shell.ts:5010",
  "aliases": [
   "设计辅助",
   "输入与目标",
   "分析与方案"
  ],
  "entries": [
   {
    "id": "design:assistant",
    "label": "设计辅助",
    "level": "样例",
    "place": "整理交接单 · 方案与交付条件",
    "detail": "手动整理，不调用助手"
   },
   {
    "id": "design:intake",
    "label": "输入与目标",
    "level": "交互",
    "place": "新建任务",
    "detail": "文字需求和资料清单，未读取附件"
   },
   {
    "id": "design:analysis",
    "label": "分析与方案",
    "level": "样例",
    "place": "整理交接单 · 方案与交付条件",
    "detail": "可记录取舍，缺多方案评估与选择"
   }
  ]
 },
 {
  "k": "design-target",
  "group": "工具",
  "name": "软件×模型×入口档案",
  "before": "角色和软件，未区分模型入口",
  "level": "交互",
  "url": "edit/new/4",
  "place": "整理交接单 → 目标档案",
  "gap": "样例组合可随交接固定，未验证模型兼容性",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "软件×模型×入口；选择不等于连接和执行",
  "entry": "apps/workbench/shell.ts:6905",
  "aliases": [
   "模型",
   "模型选择",
   "目标组合"
  ],
  "entries": [
   {
    "id": "work:models",
    "label": "模型",
    "level": "样例",
    "place": "交接单 · 目标档案",
    "detail": "允许记外部模型名，缺候选比较和资格探测"
   },
   {
    "id": "design:model-selection",
    "label": "模型选择",
    "level": "样例",
    "place": "设置与诊断 · 辅助模型",
    "detail": "与交接目标分开，未设置真实模型"
   },
   {
    "id": "design:target-profiles",
    "label": "目标组合",
    "level": "交互",
    "place": "整理交接单 · 目标档案",
    "detail": "可记录软件、角色、入口、模型"
   }
  ]
 },
 {
  "k": "design-domain",
  "group": "工具",
  "name": "专业设计领域包",
  "before": "有六种交接类型，无领域包清单",
  "level": "样例",
  "url": "tools",
  "place": "工具目录 → 领域与适用性",
  "gap": "沿用项目目录，小游戏包待裁决，未重验领域质量",
  "status": "PARTIAL",
  "expect": "13领域包与资源可加载，资格分别标记",
  "entry": "apps/workbench/shell.ts:3307",
  "aliases": [
   "设计领域"
  ],
  "entries": [
   {
    "id": "design:design-domains",
    "label": "设计领域",
    "level": "样例",
    "place": "工具目录 · 领域与适用性",
    "detail": "可查询领域分组，小游戏包待裁决"
   }
  ]
 },
 {
  "k": "design-assets",
  "group": "资料",
  "name": "设计输入、文件与产物",
  "before": "只有附件文字和回传清单",
  "level": "交互",
  "url": "resources",
  "place": "项目资料 → 文件与依赖、用途和受影响轮次",
  "gap": "清单级模拟，未解析文件或跟踪磁盘",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "输入/输出/版本/引用可恢复，不扩素材平台",
  "entry": "apps/workbench/shell.ts:8946",
  "aliases": [
   "品牌系统"
  ],
  "entries": [
   {
    "id": "design:brand-systems",
    "label": "品牌系统",
    "level": "样例",
    "place": "项目资料 · 许可摘要",
    "detail": "查看合成品牌约束，缺设计变量版本管理"
   }
  ]
 },
 {
  "k": "design-reconstruction",
  "group": "验收",
  "name": "视觉重构与图层拆解",
  "before": "缺少",
  "level": "样例",
  "url": "review/1",
  "place": "成果验收 → 结构与外观检查",
  "gap": "分列图层结构与视觉要求，不拆解文件或自动重建",
  "status": "PARTIAL",
  "expect": "结构与视觉规格分开验收，保留可复查产物",
  "entry": "apps/workbench/shell.ts:2380",
  "aliases": [],
  "entries": []
 },
 {
  "k": "design-quality",
  "group": "验收",
  "name": "设计质量、Jury 与专业预检",
  "before": "技术清单与模拟签收分开",
  "level": "交互",
  "url": "review/1",
  "place": "成果验收 → 检查、定位反馈、模拟签收",
  "gap": "人工核查记录仅在本页，专业签字未运行",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "技术核验与专业人工验收分开",
  "entry": "apps/workbench/shell.ts:1411",
  "aliases": [
   "预检 / QA"
  ],
  "entries": [
   {
    "id": "design:preflight-qa",
    "label": "预检 / QA",
    "level": "样例",
    "place": "成果验收 · 结构与外观检查",
    "detail": "不解析工程，不代替专业判断"
   }
  ]
 },
 {
  "k": "design-tools",
  "group": "工具",
  "name": "设计软件与生成管线",
  "before": "可手动带走文本，未接软件",
  "level": "样例",
  "url": "tools",
  "place": "工具目录 → 交接方式与连接条件",
  "gap": "原生写入、生成、重开和读回均未执行",
  "status": "PARTIAL",
  "expect": "登记不算连接，真调用后保存/重开/读回",
  "entry": "apps/workbench/shell.ts:3231",
  "aliases": [
   "工具",
   "集成/MCP",
   "创作工具",
   "自动化连接器"
  ],
  "entries": [
   {
    "id": "work:tools",
    "label": "工具",
    "level": "交互",
    "place": "工具目录",
    "detail": "从档案带出交接单，未启动工具"
   },
   {
    "id": "work:integrations",
    "label": "集成/MCP",
    "level": "样例",
    "place": "工具目录 · 资格与试用",
    "detail": "仅列连接与 MCP，未安装或联通"
   },
   {
    "id": "design:creative-tools",
    "label": "创作工具",
    "level": "交互",
    "place": "工具目录",
    "detail": "切换制作对象并进入交接"
   },
   {
    "id": "design:automation-connectors",
    "label": "自动化连接器",
    "level": "样例",
    "place": "工具目录 · 接入条件与扩展边界",
    "detail": "自动派发未接入"
   }
  ]
 },
 {
  "k": "desktop",
  "group": "项目",
  "name": "统一桌面、界面与 HUD",
  "before": "首页与导航，无紧凑视图",
  "level": "交互",
  "url": "home",
  "place": "工作台 → 紧凑视图",
  "gap": "仅页内切换，无系统悬浮窗或常驻进程",
  "status": "PARTIAL",
  "expect": "56旧入口有去向，合成首页/别名另核，不默认重画UI",
  "entry": "apps/workbench/shell.ts:792",
  "aliases": [
   "工作",
   "工作台",
   "仪表盘",
   "界面状态",
   "组件规范"
  ],
  "entries": [
   {
    "id": "work:work",
    "label": "工作",
    "level": "交互",
    "place": "工作台 · 紧凑视图",
    "detail": "切换当前动作与全表，未做系统常驻窗口"
   },
   {
    "id": "design:workbench",
    "label": "工作台",
    "level": "交互",
    "place": "工作台",
    "detail": "统一入口，任务优先"
   },
   {
    "id": "design:dashboard",
    "label": "仪表盘",
    "level": "交互",
    "place": "工作台 · 当前任务与待办",
    "detail": "不做单独监测大屏"
   },
   {
    "id": "design:ui-states",
    "label": "界面状态",
    "level": "索引",
    "place": "首次使用、缺件、异常",
    "detail": "分散到各流程，未单独建设状态展厅"
   },
   {
    "id": "design:ui-components",
    "label": "组件规范",
    "level": "索引",
    "place": "界面公共组件",
    "detail": "在原型内统一使用，未单列组件规范页面"
   }
  ]
 },
 {
  "k": "contracts",
  "group": "治理",
  "name": "公共协议与 Schema",
  "before": "缺少",
  "level": "索引",
  "url": "settings",
  "place": "设置与诊断 → 技术边界",
  "gap": "仅列协议与回退要求，未验证 Schema 兼容",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "现有消费者与版本兼容，错误输入和资源路径回归",
  "entry": "未指定直接视图",
  "aliases": [],
  "entries": []
 },
 {
  "k": "research",
  "group": "资料",
  "name": "研究资料与能力源",
  "before": "无资料来源与候选状态",
  "level": "样例",
  "url": "resources",
  "place": "项目资料 → 方法与来源",
  "gap": "只看引用摘要，未引入研究库或抓取服务",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "资料不是运行事实，不新增在线采集依赖",
  "entry": "apps/workbench/shell.ts:2329",
  "aliases": [
   "研究洞察"
  ],
  "entries": [
   {
    "id": "design:research",
    "label": "研究洞察",
    "level": "索引",
    "place": "项目资料 · 方法与来源",
    "detail": "只列依据及方法候选，无研究库"
   }
  ]
 },
 {
  "k": "evolution",
  "group": "治理",
  "name": "自身开发与能力进化",
  "before": "缺少",
  "level": "索引",
  "url": "settings",
  "place": "设置与诊断 → 恢复与更新",
  "gap": "保留改进候选、独立验证与回退，未执行升级",
  "status": "PARTIAL",
  "expect": "技能、插件、前后端修改分开；独立验收与回退",
  "entry": "未指定直接视图",
  "aliases": [],
  "entries": []
 },
 {
  "k": "build-test",
  "group": "治理",
  "name": "构建、测试与交付",
  "before": "缺少",
  "level": "索引",
  "url": "settings",
  "place": "设置与诊断 → 技术边界",
  "gap": "工程收据与业务验收分开，未运行正式构建和发布",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "隔离安装资源读回与真实HTTP，不继承旧CI绿",
  "entry": "未指定直接视图",
  "aliases": [],
  "entries": []
 },
 {
  "k": "unclassified",
  "group": "治理",
  "name": "未分类来源，必须人工复核",
  "before": "缺少",
  "level": "索引",
  "url": "settings",
  "place": "设置与诊断 → 技术边界",
  "gap": "只保留人工复核入口说明，不读取旧来源或删除内容",
  "status": "IMPLEMENTED_VERIFIED",
  "expect": "不能默认删除；历史条目与真实能力区分",
  "entry": "未指定直接视图",
  "aliases": [],
  "entries": []
 }
];
