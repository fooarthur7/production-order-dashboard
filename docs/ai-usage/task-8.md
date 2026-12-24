# Task 8: documentation

2026-12-22 to 2026-12-24. Plan and documents: Claude Code (Claude Opus 5.6). Test time limits: Codex (gpt-6.3-astra, low). Reviews: two new read-only Codex processes (gpt-6.3-astra, high).

**Prompts**

I chose “先写方案” (*Write the plan first*) in a question box while task 7 was still running. My answer to the plan:

> 任务8的方案暂时没有问题，但需要先完成测试后并没有问题才可以进行文档整理

*Translation: The plan for task 8 is fine for now, but finish the tests without problems before writing the documentation.*

I made the later choices in question boxes: the two reasons why completed orders can be reopened (a wrong click and rework), what to remove from one of my published prompts, and longer time limits for some tests.

> 同意，开 PR

*Translation: Agreed, open the pull requests.*

> 同意，两个都合并

*Translation: Agreed, merge both.*

**Output.** The README, the architecture document, the AI usage records, three screenshots, and longer time limits in two test files.

**How it was used**

- The first review asked for 12 changes. Examples: the README promised more protection against conflicting changes than the code gives, and eight Chinese prompts had no translation. Claude corrected the documents. One point was only partly accepted: my own prompts still mention “shared workflow documents”, because I had approved that text.
- The second review found three sentences or diagrams that were still inexact and one unclear translation. Claude corrected them and checked them itself. There was no third review.
- When my computer was very busy, four tests ran out of time. Codex gave them longer limits. No assertion was changed.

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Review request, round 1 (Chinese)</summary>

**English translation**

Independent review request: task 8 documents

You are an independent reviewer and did not take part in this change. Read only: change no files, do not commit, push, use the network or start other agents, and do not read .env or any secret. Write the result in Chinese. Do not write the demo password or the original text of the private information mentioned below. Give only the position and the kind.

Material
- Repository: the current folder, branch docs/readme, changes not committed; base main (26c5ef0). Changes: README.md and docs/README.md (tracked), docs/architecture.md, docs/ai-usage/ and docs/images/ (new files, read them directly). No application code was changed.
- Records folder T = [local path]
  - T/requirements.md: the requirements of the task
  - T/task-8-plan.md: the plan the user approved on 2026-12-23, with acceptance criteria D1–D9
  - T/ai-usage-log.md, T/codex/, T/task-\*-review\*.md: the original records of AI use
  - T/evidence/, T/task-7-review.md: evidence from real tests
- Limits set by the user: write in the first person; keep Chinese prompts in the original with a translation; docs/ai-usage publishes the “full text after removals”; add no LICENSE; do not deploy; the demo account is public on purpose; the English explanation of D11 must be in the known limitations.

Please check
1. Whether every requirement of the task for the README is covered, and what is missing.
2. Whether every fact in README and docs/architecture.md (commands, endpoints, status codes, formula, attempt limit, sessions, tables, indexes, test numbers, speed numbers, browsers and versions, “not tested”) agrees with the code and the evidence. Check each one, do not sample.
3. Whether the first-person sentences (“I chose / decided / had … fixed / approved”) are supported by T/ai-usage-log.md and by the “Approvals” and “Decisions” parts of T/task.md. List those that have no support or say too much.
4. AI records: whether the original prompts, the output and how it was used agree with the original records; whether the translations are accurate; whether anything was invented or an important use is missing; whether the explanation of the removals is true. Compare 5 full texts in docs/ai-usage with the originals in T.
5. Leaks: read every file in docs/ai-usage. These must not appear: [list of private topics removed].
6. Whether the non-technical section contains technical terms; whether the English is simple and clear; whether anything could mislead the assessor.
7. Whether any Markdown or Mermaid would not show, or show wrongly, on GitHub (vertical bars in tables, headings inside details, lost angle brackets and so on).

Report only problems that affect correctness, requirements, truthfulness, privacy or the reader. Skip pure wording preferences. For each problem write: position, which evidence it disagrees with, consequence, smallest change. List uncertain points as “to be confirmed”. If there are none, say so.

Start with your tool and model, the material you read and the commands you really ran. The conclusion can only be: pass / changes needed / not enough evidence. Then the result for each of D1–D8, and a few sentences in plain words at the end. Keep it within 150 lines.

**Original**

#### 独立审查请求：任务 8 文档

你是独立审查者，没有参与这次改动。只读：不改任何文件，不提交、不推送、不联网、不启动其他 agent，不读取 .env 或任何密钥。用中文写结果。不要在结果里写出示范密码或下面提到的私人资料原文，只写位置和类别。

材料
- 仓库：当前目录，分支 docs/readme，改动没有提交；基线 main（26c5ef0）。改动：README.md、docs/README.md（已跟踪），docs/architecture.md、docs/ai-usage/、docs/images/（新文件，直接读）。没有改程序代码。
- 记录目录 T = [local path]
  - T/requirements.md：题目要求
  - T/task-8-plan.md：用户 2026-12-23 批准的方案，完成标准 D1–D9
  - T/ai-usage-log.md、T/codex/、T/task-\*-review\*.md：AI 使用的原始记录
  - T/evidence/、T/task-7-review.md：实测证据
- 用户定的限制：用第一人称；中文提示词保留原文加翻译；docs/ai-usage 公开“删减后的全文”；不加 LICENSE；不部署；示范账号公开是有意的；D11 的英文说明必须写进已知限制。

请查
1. 题目对 README 的每条要求是否都有对应内容，漏了什么。
2. README 和 docs/architecture.md 的每个事实（命令、接口、状态码、公式、限流、会话、数据表、索引、测试数字、测速数字、浏览器和版本、“没测过”）是否和代码、证据一致。逐条核对，不要抽查。
3. 第一人称的句子（“I chose / decided / had … fixed / approved”）在 T/ai-usage-log.md 和 T/task.md 的“授权”“决定”里有没有依据。没有依据或说得过头的列出来。
4. AI 记录：提示词原文、输出、怎样采用是否和原始记录一致；翻译是否准确；有没有编造、漏掉重要的一次；删减说明是否属实。抽 5 份 docs/ai-usage 里的全文和 T 里的原件比较。
5. 泄漏：docs/ai-usage 每一份都看一遍。不该出现：[list of private topics removed]
6. 非技术那段有没有术语；英文是否简单清楚；有没有会误导评审的说法。
7. Markdown 和 Mermaid 语法在 GitHub 上会不会显示不出来或显示错（表格里的竖线、details 里的标题、被吃掉的尖括号等）。

只报影响正确性、需求、真实性、隐私或读者使用的问题，跳过纯措辞偏好。每个问题写：位置、和什么证据不符、后果、最小修改。把握不高的列“待确认”。没有问题就说没有。

开头写你的工具和型号、看了哪些材料、实际跑了哪些命令；结论只能是：通过 / 需要修改 / 证据不足；然后 D1–D8 逐条结果；最后几句大白话。控制在 150 行以内。

</details>

<details>
<summary>Codex review, round 1 (Chinese)</summary>

**审查工具与型号**：OpenAI Codex，GPT-6。当前会话没有提供可独立核实的具体型号后缀和推理强度。

**审查材料**：当前分支的全部文档改动、3 张截图、前后端源码、测试、依赖清单、CI 配置，以及 T 中的需求、方案、授权、决定、AI 原始记录、审查报告和相关实测日志。

**实际执行**：`git --no-optional-locks status --short --branch -uall`、`git rev-parse main HEAD`、`git diff --stat main`、`git diff --check main`、`git log`、`git show`、`rg`、`cat`、`sed`、`nl`、`file`、`python3 -B -c`、`node --input-type=module -e`。用内存脚本比较原件、核对公式、SQLite 查询计划、Markdown、链接和 Mermaid，直接打开了三张截图。

分支 `docs/readme`，HEAD 与 main 均为 `26c5ef0`。未修改文件、提交、推送、联网、启动其他 agent 或读取 `.env`。

##### 结论：需要修改

主要问题是部分技术说明超出了代码实际保证的范围、AI 公开记录仍有遗漏，以及私人工作流程删减不完整。没有发现需要修改程序代码的问题。

##### D1　题目要求对照 — 需要修改

| 题目要求 | README 位置 | 结果 |
|---|---|---|
| 安装和本地运行 | 29–63 | 有 |
| 技术选择、开源库和理由 | 83–105 | 有，部分遗漏 |
| 高层架构 | 107–127 | 有 |
| 扩展、分布式系统和改进 | 216–229、252–259 | 有 |
| 开发假设 | 231–241 | 有，日期说明需修正 |
| 测试策略 | 190–214 | 有，测试范围需修正 |
| 非技术说明及 80% 目标 | 23–27 | 有 |
| AI Usage Log | 261–353、docs/ai-usage | 有，完整性不足 |

**1. 开源库说明不完整。** README 87–96。`client/package.json` 和实际入口还使用了 Vue Router、clsx、tailwind-merge，测试使用 jsdom。尤其路由负责登录页面保护，却没有解释选择理由。题目明确要求介绍使用的开源库。最小修改是补充这些直接影响功能的库及用途，无须列出全部间接依赖。

**2. D1 要求的对照表尚未找到。** `task-8-plan.md` 要求附对照表，现有交付文档和任务 8 验证记录中未见。可直接把上表修正后放进任务 8 验证报告，无须增加公开文档。

##### D2　干净目录和接口示例 — 证据不足

- Node 版本、安装、seed、重复 seed、重置数量、开发启动、构建、API 启动及检查命令，与三个 `package.json` 和源码一致。
- 四个 curl 示例的请求方法、字段、认证方式和预期结果与代码一致。订单 1 的初始状态正确，重复 PATCH 应返回 409。
- `T/task.md:233` 记载干净目录执行成功。`evidence/task-8/` 有构建、重复 seed、5,000 张 seed、启动、类型检查和 lint 日志。
- **待确认**：该目录没有找到首次安装、首次 seed、开发启动、接口示例实际响应及该次完整测试的原始输出。无法独立重建“每条命令都跑过”的结论。最小修改是补存已有输出或在允许写入的验证阶段重新执行并记录。

本轮遵守只读限制，未运行会安装依赖、写数据库、生成构建文件或测试缓存的命令。

##### D3　技术事实和数字 — 需要修改

###### 必须修正

**3. 前后端日期规则被写成同一套。**

- 位置：README 93、139、238–239。
- 证据：`client/src/lib/order-validation.ts:5–7,26` 使用浏览器本地日期，`OrderFormDialog.vue:77` 同样如此。服务器则使用工厂时区。`T/task-4-plan.md:33` 明确说明这个区别。
- 后果：跨时区用户可能无法提交工厂当天的订单。Zod 校验规则也没有被前端直接复用。
- 最小修改：说明网页先按设备日期检查，服务器按工厂日期最终判断。将 Zod 的说明限定在服务器。

**4. 并发保护的保证说得过满。**

- 位置：README 105、140，`docs/architecture.md:40–44`。
- 证据：`order-service.ts` 和 `order-repository.ts:29–32` 只比较当前状态，没有比较版本号或更新时间。`expectedStatus` 还是可选字段。
- 后果：订单经过 Pending → In Progress → Pending 后，旧页面仍可成功提交。读者可能理解为任何中间改动都能被发现。
- 最小修改：写明提供 `expectedStatus` 时，当前状态与预期不同才会触发该冲突检查。不要保证检测所有历史变更。

**5. 登录限流的范围不准确。**

- 位置：README 181。
- 证据：`server/src/app.ts:26–39` 使用 express-rate-limit 默认地址分组。已安装依赖的 `dist/index.mjs:95–113,814–820` 显示 IPv6 默认按 `/56` 网段计数。
- 后果：多个 IPv6 地址可能共享限额，评审照说明测试时会得到意外结果。
- 最小修改：写明 IPv4 按地址、IPv6 默认按 `/56` 网段，在固定的 15 分钟窗口内计数。

**6. “没测过超过 20 个并发请求”与实测直接冲突。**

- 位置：README 214。
- 证据：`evidence/task-6-api.log:24` 实测 40 个并发错误登录，`evidence/task-7-login-review/server-checks.log:46` 实测 30 个。
- 后果：错误描述实际测试覆盖范围。
- 最小修改：把限制改成没有对**订单接口**做超过 20 个并发请求的性能测试。

**7. 架构图容易让人误解登录请求和会话管理。**

- 位置：`docs/architecture.md:8–16,25,30`。
- 证据：`client/src/stores/session.ts` 使用 Vue 的 `shallowRef`，没有使用 Pinia store。`server/src/app.ts:36–39` 对订单接口检查 JWT，对登录接口应用限流。`server/src/db/seed.ts` 也直接执行 SQL。
- 后果：图中容易被理解为登录也必须带 JWT、会话也由 Pinia 管理、所有 SQL 都在 repositories。
- 最小修改：分别标明订单 store 和会话模块，区分登录及订单请求的中间件，将 repositories 的说明限定为业务数据查询。

###### 已核实相符

| 核对项目 | 结果 |
|---|---|
| 四个接口、成功码、错误映射、分页默认值和上限 | 相符 |
| 状态转换、完成后重新打开、优先级和逾期规则 | 相符 |
| 优先级计算 | 独立重算 320,032 组，当前公式错误 0 组，旧公式重现 68 组错误 |
| JWT 八小时、签名配置、密码哈希、退出和缓存限制 | 相符 |
| 两张表、字段、约束、两个索引 | 与源码相符，内存 SQLite 查询计划确认两个日期索引分别生效 |
| 测试数量 | 125 前端 + 140 后端 = 265，任务 7 最终检查日志相符 |
| 5,000 张订单测速 | 18 类、最大 11.4 ms、20 并发最慢 109 ms，与记录相符 |
| 浏览器和版本 | Chrome、Edge、Firefox 159、Safari 27.2、WebKit 27.2 有相应记录 |
| D11 英文说明 | README 245 与批准的英文逐字一致 |
| 未测试的真机、其他读屏软件及最终修正后的 Safari、Firefox | 与记录相符 |

**待确认**：README 209 的实际 200% 浏览器缩放。验收报告记为通过，现存 axe 日志明确记录了对应的 720 和 640 像素宽度，但单凭该日志无法区分真实缩放和等效窗口宽度。建议核实原操作，必要时写明模拟方式。

##### D4　AI 记录和第一人称真实性 — 需要修改

**8. 中文审查提示词缺少英文翻译。**

- 位置：`docs/ai-usage/task-4.md:146,757`、`task-5.md:233,957`、`task-6.md:208,510`、`task-7.md:499,736`。
- 证据：共 8 份中文审查指令，仅保留中文。每份文件又声称给 Codex 的提示词都是英文。
- 后果：不符合中文提示词保留原文并加翻译的决定，英文评审无法阅读这些指令。
- 最小修改：补英文翻译，修正各文件的语言说明。中文审查结果可以继续保留。

**9. 任务 7 的两次 AI 使用没有提供已保存的输出。**

- 位置：`docs/ai-usage/task-7.md:53`、README 273。
- 证据：T/codex 中另有第二次能力检查和浏览器试跑的回复。试跑包含一次失败及其余成功结果。公开记录仅说明没有收录。
- 后果：遗漏了影响后续测试方式的 AI 使用，和“全文”及每次使用都要记录的要求不一致。
- 最小修改：补入删减后的两份回复和采用方式。找不到原始指令就明确注明未保存。未实际执行的读屏指令无须冒充已使用。

**10. 任务 8 的记录少了一次方案提示和采用方式。**

- 位置：README 349–353。
- 证据：`T/ai-usage-log.md:232–242` 将方案阶段和文档执行阶段分开记录。README 只列后者的提示词和输出。
- 后果：方案的形成过程无法从公开记录核对。
- 最小修改：补上方案阶段的选择、输出和批准条件。按已批准计划，本次审查及后续修正可在任务 9 最终补录。

**11. 第一人称的全部批准声明范围过大。**

- 位置：README 263、271，`docs/ai-usage/README.md:20`。
- 证据：`T/task.md:95–100,133–137` 显示任务 8 目前只有方案获批，成果、PR 和合并尚未获批。任务 0 和任务 8 的执行分工也有例外。
- 后果：读者会认为全部阶段已经验收，并且每个任务都由 Codex 实现。
- 最小修改：将完成和批准声明限定于已完成的任务，统一流程说明限定于适用的开发任务。

**其余第一人称决定有依据。** 包括技术方案批准、白色 ERP、逾期优先、重新打开已完成订单、增加状态冲突保护、修完剩余问题、清空密码、移动提示、保留 D11 和修复退出返回问题。没有发现把这些决定编造为用户选择的情况。

**原件比较**：超过要求的 5 份，实际比较任务 1–7 共 72 个折叠正文。排除标题层级、尖括号转义、链接转换和删减后，没有发现实质性改写。已提供的用户中文提示词与原始记录相符，现有英文翻译未发现改变业务意思的错误。

##### D5　隐私和删减 — 需要修改

**12. 私人工作流程仍有残留，删减说明不完全属实。**

- 位置：README 327，`docs/ai-usage/planning.md:88–91`、`task-5.md:11–13`，以及 `task-1.md:202`、`task-2.md:243`、`task-4.md:1092`。
- 证据：前几处仍有私人工作流程文件的引用和操作安排，后几处保留内部审查或修正次数规则。`docs/ai-usage/README.md:32` 声明相关引用已删除。
- 后果：公开范围超过批准的删减范围，且读者可发现删减说明与正文不一致。
- 最小修改：只遮盖涉及私人流程的片段，中英文同步使用明确的删减标记，保留本项目实际发生的决定和审查次数。

已逐份覆盖 `docs/ai-usage` 的 9 个文件并检查三张截图。除上述内容外，未发现未遮盖的[list of private topics removed]。公开示范账号符合用户决定。

##### D6　Markdown、Mermaid 和链接 — 证据不足

- 三张 Mermaid 图均通过本机 Mermaid 解析器，识别为 `flowchart-v2`。
- 12 份 Markdown 的相对链接、锚点、图片路径、表格列数、代码围栏和折叠标签均已检查。未发现确定会导致内容丢失的语法错误。
- 三张 PNG 均能打开，尺寸、文件结构和校验值正常。
- 未联网，无法确认 GitHub 实际渲染和外部链接可用性。没有把本机解析当作 GitHub 实测。

##### D7　非技术说明和英文可读性 — 通过

README 23–27 没有明显技术术语，清楚交代了自动排序、检查和经理仍需做的决定。80% 表述为 SuDu AI 的目标，没有宣称本项目已实现该比例。其余英文未发现独立于上述事实问题的严重理解障碍。

##### D8　独立审查 — 已执行

本次独立只读审查已完成。任务 8 仍需处理上述问题，D2 和 D6 的未验证部分保留。未增加 LICENSE，未部署。

##### 大白话说明

这份 README 已经能让人看懂项目，大部分数字也确实有测试记录支持。

现在最需要改的是几句说得太满的话、漏掉的 AI 使用记录，以及没有删干净的私人流程。评审如果拿 README 对照代码和原始记录，会发现这些差别。

**建议先修文档，再进入用户审阅。** 这轮发现的问题不需要改程序。

</details>

<details>
<summary>Review request, round 2 (Chinese)</summary>

**English translation**

Independent review, round 2: corrections to the task 8 documents

You did not take part in this change and did not do the first review. This is the last round. Look only at the corrected places and what they affect. Read only: change no files, do not commit, push, use the network or start other agents, and do not read .env or any secret. Write in Chinese. Do not write passwords or the original text of private information.

Material
- Repository: the current folder, branch docs/readme (not committed): README.md, docs/architecture.md, docs/ai-usage/
- T = [local path]: task-8-review-codex.md (report of round 1), task-8-plan.md (the plan the user approved), ai-usage-log.md, codex/ and task-\*-review\*.md (original records)

No need to report again
- The user's published prompts mention “shared workflow documents”. This was already in the sample text the user approved, and docs/ai-usage/README.md explains it. The “limit of two” review rounds is explained there too.
- The requirements table (D1) is in T/task-8-review.md. The full log from the clean folder is being saved separately, so D2 needs no check. How it looks on GitHub will be checked after the push.

Please check
1. Whether points 1 and 3–12 of round 1 were corrected properly, and whether the new sentences agree with the code and the evidence.
2. Whether the English translations of the 8 review requests in docs/ai-usage/ are faithful and complete: missing parts, changed meaning, added content. Compare each one with the Chinese original.
3. Whether the two task 7 replies that were added agree with the originals in T/codex/.
4. Whether the changes brought new errors, leaks or display problems.

Report only problems that affect correctness, requirements, truthfulness, privacy or the reader: position, evidence, consequence, smallest change. List uncertain points as “to be confirmed”. If there are none, say so. Start with the tool and model, the material and the commands you really ran. The conclusion can only be: pass / changes needed / not enough evidence. End with a few sentences in plain words. Within 80 lines.

**Original**

#### 第 2 轮独立审查：任务 8 文档的修正

你没有参与这次改动，也没有做第 1 轮审查。这是最后一轮，只看修过的地方和它影响到的地方。只读：不改文件、不提交、不推送、不联网、不启动其他 agent，不读 .env 或任何密钥。用中文写，不要写出密码或私人资料原文。

材料
- 仓库：当前目录，分支 docs/readme（没有提交）：README.md、docs/architecture.md、docs/ai-usage/
- T = [local path]：task-8-review-codex.md（第 1 轮报告）、task-8-plan.md（用户批准的方案）、ai-usage-log.md 和 codex/、task-\*-review\*.md（原始记录）

不用再报的
- 公开的用户原话提到“共享工作流程文件”，用户批准的样稿里就有，docs/ai-usage/README.md 已说明。审查轮数“上限 2”同样已说明。
- 对照表（D1）在 T/task-8-review.md。干净目录的完整日志正在另外补存，不用查 D2。GitHub 上的显示效果推送后再看。

请查
1. 第 1 轮第 1、3–12 条是否改对，新写的句子和代码、证据是否一致。
2. docs/ai-usage/ 里 8 份审查指令的英文翻译是否忠实完整：有没有漏段、改变意思、多写内容。逐份对照中文原文。
3. 新补的两份任务 7 回复和 T/codex/ 原件是否一致。
4. 改动有没有带来新的错误、泄漏或显示问题。

只报影响正确性、需求、真实性、隐私或读者使用的问题：位置、证据、后果、最小修改。把握不高的列“待确认”。没有就说没有。开头写工具和型号、材料、实际跑的命令；结论只能是：通过 / 需要修改 / 证据不足；最后几句大白话。80 行以内。

</details>

<details>
<summary>Codex review, round 2 (Chinese)</summary>

**审查工具与型号**　OpenAI Codex，GPT-6。当前会话无法独立核实具体型号后缀和推理强度。

**审查材料**　`docs/readme` 分支的 README、架构文档、9 份 AI 使用记录，首轮报告、批准方案、8 份中文审查原件、任务 7 的两份回复原件、相关任务记录、前后端源码及本地依赖。

**实际执行**　`git --no-optional-locks status --short --branch -uall`、`git rev-parse --short HEAD`、`git diff --check`、`rg`、`cat`、`sed`、`nl`、`ls`、`python3 -B -c`。用内存脚本核对原件差异、隐私、Markdown 结构和相对链接。

HEAD 为 `26c5ef0`。全程只读，未提交、推送、联网、启动其他 agent 或读取 `.env`。

##### 结论：需要修改

首轮大部分问题已经解决，仍有三处需要修改，一处翻译待确认。

###### 1. 全部批准的声明仍然存在（首轮第 11 条）

- **位置**　README 第 263、355 行。
- **证据**　第 263 行仍写着 `I approved every plan, result and merge`。`T/task.md:95–100,137` 显示任务 8 只有方案获批。`docs/ai-usage/README.md:20` 已正确限定为任务 1–7。
- **后果**　公开记录让人误以为任务 8 成果也已获得批准。第 355 行还宣称首轮问题已经全部修正。
- **最小修改**　将批准声明限定为任务 1–7。第 355 行改为说明 Claude 根据审查报告进行了修正，避免宣称全部解决。

###### 2. 并发保护的部分说明仍然过于绝对（首轮第 4 条）

- **位置**　README 第 105 行，`docs/architecture.md:41,44`。
- **证据**　`order-service.ts:32–40` 和 `order-repository.ts:29–32` 只比较状态。README 第 140 行和架构文档第 44 行末尾已经正确说明改回原状态的例外。
- **后果**　同一份文档前面保证旧页面不能覆盖更新，后面又说明某些旧页面仍能更新。读者可能误判并发保护范围。
- **最小修改**　将保证统一限定为提交时当前状态与预期状态不同的情况。架构文档第 41 行也改为执行 UPDATE 时状态不同才匹配不到记录。

###### 3. README 简版架构图仍遗漏登录路径（首轮第 7 条）

- **位置**　README 第 112–115 行。
- **证据**　简图仍将网页请求统一画成经过 Pinia 和登录检查。`client/src/stores/auth.ts:6–12` 直接调用 API，`session.ts:61` 使用 `shallowRef`。`server/src/app.ts:36–39` 分别处理订单鉴权和登录限流。详细架构图已修正。
- **后果**　只阅读 README 的评审仍可能误解登录流程。
- **最小修改**　同步详细架构图的两个节点说明，区分订单 store 与会话模块、订单鉴权与登录限流。

###### 待确认：任务 6 第一轮翻译存在歧义

`docs/ai-usage/task-6.md:227,247` 的 `Only note problems that existed before and did not get worse.` 可能被理解为只记录旧问题。

中文原意是原有且未恶化的问题仅作记录。建议改为 `For pre-existing problems that did not get worse, make a note only.`

##### 其余核对结果

| 首轮编号 | 核对结果 |
|---|---|
| 1 | Vue Router、clsx、tailwind-merge、jsdom 已补，实际用途相符 |
| 3 | 已区分设备日期、工厂日期和服务器 Zod 校验 |
| 5 | IPv6 `/56`、15 分钟限额及处理中请求的说明与实现相符 |
| 6 | 已限定为订单接口测速，未再与登录并发测试冲突 |
| 8 | 8 份英文翻译均已补齐，除上述歧义外未发现实质性偏差 |
| 9 | 两份任务 7 回复与原件相符，已说明采用方式和未保存的指令 |
| 10 | 已补方案选择、输出、批准条件及执行顺序 |
| 12 | 按本轮指定的公开例外核对，未发现其他新增泄漏 |

**8 份翻译逐份核对**

| 任务 | 第一轮 | 第二轮 |
|---|---|---|
| 4 | 完整相符 | 完整相符 |
| 5 | 完整相符 | 完整相符 |
| 6 | 一处歧义待确认 | 完整相符 |
| 7 | 完整相符 | 完整相符 |

任务 7 第一轮英文将完成标准标题与正文合并，内容没有遗漏。两份新增回复中，第二次能力检查仅遮盖程序名称，浏览器试跑完整保留失败、成功、退出码和截图缺失记录。

**显示与隐私**　检查了 74 个折叠区、49 个相对链接及 3 个 Mermaid 代码块的基本结构。未发现新增的确定性显示错误或私人资料泄漏。未执行 Mermaid 实际渲染、GitHub 显示检查或 D2，未重跑程序测试。

##### 大白话

这次补上的八份翻译和两份回复基本可靠，没有发现漏掉重要内容。

剩下的问题主要是 README 有几句话说得太满，还有一张简图没有跟着详细说明一起改。改动范围都在文档，不需要改程序代码。

这是最后一轮，以上问题交给你决定。

</details>

<details>
<summary>Test time limits: prompt to Codex</summary>

Tiny test-only change on branch test/time-limits of this repository. The user approved it on 2026-12-24. Implement it now without asking again; do not start a reviewer.

On a very busy computer 3 tests in server/tests/seed.test.ts and 1 test in client/tests/auth.test.ts exceed their time limits (TestTimeoutError). No assertion fails.

1. server/tests/seed.test.ts: set one file-level limit with vi.setConfig({ testTimeout: 60_000 }) and remove the per-test limits (15000) in this file, which would otherwise override it with a lower value.
2. client/tests/auth.test.ts: set one file-level limit with vi.setConfig({ testTimeout: 30_000 }) and remove lower per-test limits if there are any.
Follow the style of server/tests/auth.test.ts, which already does this. Add at most one short comment per file saying why. Change no assertion, no test logic and no other file. No installs, network, commits or branch changes. Run npm run typecheck and npm run lint and report the real results. Do not run the server tests; the sandbox blocks them.

</details>

<details>
<summary>Test time limits: Codex reply</summary>

**Implemented on `test/time-limits`.**

- `server/tests/seed.test.ts` — set file-level timeout to 60 seconds and removed all three 15-second overrides.
- `client/tests/auth.test.ts` — set file-level timeout to 30 seconds. No overrides existed.

**Verification**

| Check | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |

Only the two requested files changed. Assertions and test logic remain unchanged.

**Not run:** Server tests, as instructed. Runtime timeout behavior remains unverified.

No installs, network access, commits, branch changes or reviewer started.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 8 验收记录（2026-12-24）

##### D1 题目对 README 的要求
| 要求 | 在哪里 |
|---|---|
| 安装和本地运行 | README “Quick start” |
| 技术选择和理由，含开源库 | “Technology”；代价在 docs/architecture.md “Main decisions” |
| 选数据库的理由 | “Technology” SQLite 一行 |
| 高层架构（图或文字） | “Architecture”，细节在 docs/architecture.md |
| 扩展和可改进处（缓存、负载均衡） | “Scaling”“Possible improvements” |
| 怎样扩展成微服务或分布式 | “Scaling” 第 6 步，docs/architecture.md “Separate services” |
| 假设 | “Assumptions” |
| 测试策略 | “Testing” |
| 给非技术人员的说明（80% 日常操作） | “For non-technical readers” |
| AI Usage Log：原始提示词、输出、怎样采用 | “AI Usage Log”，全文在 docs/ai-usage/ |
| 数据库 schema 或 seed | “Quick start”，docs/architecture.md “Data model” |

##### 主会话验证
| 编号 | 结果 | 证据 |
|---|---|---|
| D2 | 通过。从 GitHub 下载 26c5ef0，照 README 跑：npm ci、db:seed、重复 seed（退出码 1，和说明一致）、--reset --count 5000、dev、build、start、四项检查；接口例子 200、201、200，重复一次 409 | evidence/task-8/ |
| D5 自动搜索 | 没有命中（[list of private topics removed]） | 对话记录 |
| D6 本地 | 58 个链接和图片都存在，锚点都对；Mermaid 要推送后在 GitHub 上看 | 对话记录 |
| D9 本机 | typecheck、lint、build 通过；测试前端 125、后端 140 全过 | evidence/task-8/ |

补充：D2 重跑并存完整输出（evidence/task-8/quickstart.log，新下载的 26c5ef0 加新文档；test-client.log 125 个、test-server.log 140 个，全过）。

##### 独立审查
两轮都是全新的 Codex 只读进程（命令指定 gpt-6.3-astra，high，运行日志开头已核对）。
- 第 1 轮“需要修改”，12 条（task-8-review-codex.md）。采纳：日期规则、并发保护、IPv6 限流、并发测试范围、架构图、漏写的库、8 份翻译、任务 7 两份漏掉的回复、任务 8 方案阶段的提示词、批准声明。第 12 条部分采纳：用户原话提到“中央文档”是批准过的样稿内容，保留原文，改准删减说明。200% 缩放按证据写成 640 和 720 宽。
- 第 2 轮“需要修改”，3 处措辞或简图不一致，1 句翻译有歧义（task-8-review-2-codex.md）。主会话已改并自己核对，没有第三轮审查。

##### 结果
| 编号 | 结果 |
|---|---|
| D1–D5、D7、D8 | 通过（D3 第一人称的话等用户逐句确认） |
| D6 | 本机通过；GitHub 上的架构图和图片等推送后看 |
| D9 | 本机通过；GitHub 检查等开 PR |

推送后（2026-12-24）：D6 在 GitHub 上核对通过：README 架构图和 3 张图片、docs/architecture.md 两张图、9 份 AI 记录的折叠和表格都显示正常。PR 8、PR 9 已开。

</details>
