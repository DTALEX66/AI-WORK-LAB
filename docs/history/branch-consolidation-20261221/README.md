# AI-WORK-LAB 历史 Git 引用归档

快照：2026-12-21，北京时间。此分支仅用于历史索引、备份和恢复，**不得合入 main 或作为可发布候选**。归档提交以原提交为 Git 父提交保全对象，不把历史分支的文件覆盖到当前源码。主线 `main` 与当前集成 `integration/aiwork-current` 分开。

旧治理分支和原始打包候选只作回溯；V2 以正式工作台和后端现行集成线为准。

## 原分支与恢复点

| 原引用 | 完整提交 | 归档含义 |
| --- | --- | --- |
| `codex/aiwork-v2-dot-handoff` | [`5771ac0884c833efa71f7bf9dd23a1a470293889`](https://github.com/DTALEX66/AI-WORK-LAB/commit/5771ac0884c833efa71f7bf9dd23a1a470293889) | 当前工程合并来源，原提交也保留 |
| `dot/awl-win25-9f4b5ae-20261212` | [`cfbda510b44583cfe66e387a8be56dab114af6b0`](https://github.com/DTALEX66/AI-WORK-LAB/commit/cfbda510b44583cfe66e387a8be56dab114af6b0) | 仅保存原始历史，不代表验收或合入主线 |
| `dot/repo-normalization-20261211` | [`97c268a838138446fc50dfeff62015eebbc475ac`](https://github.com/DTALEX66/AI-WORK-LAB/commit/97c268a838138446fc50dfeff62015eebbc475ac) | 仅保存原始历史，不代表验收或合入主线 |
| `governance/editorconfig-contract-paths-20261214` | [`f0aa36b5db4263aec1fc30c64de764ed6b079a3d`](https://github.com/DTALEX66/AI-WORK-LAB/commit/f0aa36b5db4263aec1fc30c64de764ed6b079a3d) | 仅保存原始历史，不代表验收或合入主线 |
| `governance/root-layout-20261214` | [`8e9a2c7e569bd727fc13cfbb9c0a15defe36ddfa`](https://github.com/DTALEX66/AI-WORK-LAB/commit/8e9a2c7e569bd727fc13cfbb9c0a15defe36ddfa) | 仅保存原始历史，不代表验收或合入主线 |
| `integration/awl-governance-20261214` | [`c04ce650f80dff6300294c50eaf7535459dedc09`](https://github.com/DTALEX66/AI-WORK-LAB/commit/c04ce650f80dff6300294c50eaf7535459dedc09) | 仅保存原始历史，不代表验收或合入主线 |
| `main` | [`0de0bb1ff5c37373ee3acfcb88b9539edbc5c14c`](https://github.com/DTALEX66/AI-WORK-LAB/commit/0de0bb1ff5c37373ee3acfcb88b9539edbc5c14c) | 主线基准 |

查看某档：`git fetch origin archive/aiwork-history`，再 `git show <完整提交>`。如需恢复工作，在自己的副本上使用 `git switch -c recover/<名称> <完整提交>`，不要把归档父提交当成代码验收。

## 标签原名、对象和指向提交

下表是历史记录，不代表版本当前可下载。归档提交保留对应的提交对象；此操作不改任何版本标签，也不替代发布归档。

| 标签 | 原引用对象 | 指向提交 |
| --- | --- | --- |
| `closure-20261102` | `a53ecd3ce92df0353b17fbb667aa30d095f9ac41` | `09d8dfe3a1dd9e7784e42cfd0fed1b8a74cbbc76` |
| `closure-20261103` | `dfa9051b897910f7a5ab6b04f0e32e68794edd92` | `31605d7bf012476d234905ae074c7f79c8df02b6` |
| `closure-20261104` | `b57abb624e4f9d97a2cf6c0a5a2686d3d609390d` | `f77ceac0f537788b70506b7ec89a25d66da1e423` |
| `closure-20261105` | `74c9e50783a95f28fa46e88181f80f68cf42365b` | `7583042659f7c324fb984df2c641065b7348be49` |
| `cut-independent-20261102` | `b52764b5cfad1e2d2ced80e01f719f00e4069d75` | `b52764b5cfad1e2d2ced80e01f719f00e4069d75` |
| `fusion-candidate-20261102` | `c4752cd147350f9befc70c66a2b93e8c13df376e` | `69de0e093b414433268e0313bbe47198b91f9453` |

## 前身与融合项目历史（2026-12-25 复核）

- [2026-07-24～11-03 脱敏工程历史、来源类型与封存范围](../owner-project-archive-summary-20261225.md)，仅历史摘要，不是当前产品资格。
- [2026-12-25 限定公开历史源差异参考](../20261225-local-diff-archive/README.md)：24/39，仅历史参考；不包括私有恢复原件，不直接应用、不执行、不作当前产品资格。
