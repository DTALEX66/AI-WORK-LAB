# 旧项目入口段落存档（不是当前状态）

下列两段逐字保留原入口的审计、分支与推送记录。历史相对路径按仓库根目录理解。记录不是当前分支状态、授权或候选验收。[返回当前入口](../../PROJECT_CURRENT.md)。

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

- 远程：`DTALEX66/AI-WORK-LAB`（public），**默认分支是 `main`**；2026-11-04 起远端多一条
  `audit/backend-closure-20261103`（`git branch -r` 现读两条：`origin/main` 与它，`origin/HEAD` 仍指 main）。
  那条融合批次分支已在 2026-11-02 按 owner「没问题就把分支合并到主线啊」退掉（退掉前核过：两指针互无独有提交，
  三个标签指向的提交全部在 `main` 历史内，恢复点即 main 尖端）；标签 `closure-20261102`、
  `fusion-candidate-20261102`、`cut-independent-20261102` 已推送；`.git/hooks/pre-push` 现在是
  "带授权记录才放行并逐项检查"的守卫，不再是一律拦截，也不用 `--no-verify`
