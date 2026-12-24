# Task 5: priority score and sorting

2026-12-22. Plan: Claude Code (Claude Opus 5.6). Code: Codex (gpt-6.3-astra, low). Reviews: two new read-only Codex processes (gpt-6.3-astra, high).

**Prompts**

> 同意 merge

*Translation: Agreed, merge.*

> 同意开始，另外中央文档更新了，先同步中央文档再继续任务

*Translation: Agreed, start. The shared workflow documents were also updated, so sync them first and then continue.*

I made the later choices in question boxes: one more round to fix all four remaining problems, and a tighter phone layout.

**Output.** The priority formula, sorting in the API and on the page, a fix for fast double clicks, and tests (95 client and 127 server in total).

**How it was used**

- While writing the plan, Claude found a problem left from task 4: a fast double click could change two orders. The fix was added to this task.
- The first review found a rounding error. In 68 of 320,000 combinations the score was one point too low, which could put orders in the wrong place. The formula now multiplies before it divides, and a check of 320,032 combinations found no errors.
- Claude's own checking script had used the same formula as the code, so it had missed the error.
- The second review found four more problems, mostly when a network error and a status change happen together. I had all of them fixed. Claude reproduced each one in a browser and confirmed the fix.

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

The user approved this plan on 2026-12-22. Implement it now without asking for approval again. The Claude session that sent this brief owns the task record, the independent review, commits and pull requests: do not start a reviewer and do not edit files outside this repository.

You are implementing Task 5 (priority score and sorting) of a production order dashboard. Read README.md, DESIGN.md, server/src and client/src first and follow the existing style. Do not install packages, use the network, commit, push or edit DESIGN.md. The table schema does not change.

Goal: the orders page opens with the most urgent work first and shows why. The score is a fixed rule, not machine learning; never call it AI in the interface.

Rule (server/src/domain/order-priority.ts, a pure function, the only place that knows the formula):
- Completed: null.
- Not completed and due before today: 100.
- Otherwise min(99, round(60 * urgency + 40 * volume)), where urgency = clamp(1 - daysUntilDue / 30, 0, 1) and volume = min(quantity / 10000, 1). Dates are YYYY-MM-DD calendar dates; "today" is the business date the routes already use.

Server:
- Register the function on the connection with better-sqlite3's db.function (deterministic) where the database is opened, and use it in ORDER BY, so SQL and the API share one rule. Pass today as a bound parameter.
- GET /api/orders accepts sort=priority or sort=dueDate; the default stays dueDate with the current order (due_date, id). An unknown value returns 400 with a field error. Priority order: score descending with nulls last, then due_date, quantity descending, id.
- Every order returned by GET, POST and PATCH has priorityScore (integer or null).
- Change the STATUS_CONFLICT message to "Someone else changed this order. Check its current status."

Client:
- Add priorityScore to the Order type and the response check (integer 0 to 100, or null).
- The store's query gains sort, with priority as the page default, always sent. It belongs to the same requested/displayed query as filter and page: changing the sort goes to page 1 and keeps the filter, changing the filter keeps the sort, a failure shows the last successful values, Retry repeats the failed query, and Previous/Next do nothing while a new filter or sort is loading. Do not reorder rows locally after a status change; the reload does that.
- components/ui/UiSelect.vue: a native select styled like UiInput. components/orders/SortSelect.vue: a visible label "Sort by" with the options Priority and Due date, next to the filter buttons. Focus stays on the select after a change.
- Announce a sort change in the existing role="status" region, for example "All orders sorted by priority, page 1 of 250, 5,000 orders."
- OrderTable: a Priority column after Due date, right-aligned, tabular-nums, no extra colour. Null shows an en dash for sighted users and "No priority" for screen readers. On phones it sits at the top right of the card, on the same line as the order ID, with a visible label.
- Under the Orders heading, one line in text-theme-xs gray-500: "Priority 0–100: 60% due date, 40% quantity. Overdue orders are always 100." It must not push the filter buttons out of line on desktop or cause sideways scrolling.
- Double click: today a quick double click on Start with the Pending filter changes two orders, because the first row leaves and the second click lands on the next row. Ignore the second click of a double click in StatusActions (MouseEvent.detail > 1). Keyboard activation (detail 0) and separate single clicks must keep working.

README.md: describe the rule with one worked example, say plainly that it is a transparent formula and not a trained model, document the sort parameter and priorityScore, and update the status note and the usage section.

Tests:
- Rule: 0, 1, 29, 30 and 31 days, yesterday, quantities 1, 9,999, 10,000 and 1,000,000, Completed, the cap at 99.
- API: priority order across all pages without gaps or duplicates, ties, default order unchanged, invalid sort, filter with sort, the same score from GET, POST and PATCH, and a score that changes when the business date changes.
- Page: default sort request, changing sort and filter in both orders, a failed sort change and Retry, a slow older response, column and null display, announcement, a click with detail 2 is ignored while detail 0 and 1 work.
- Existing assertions may change only where the request URL now has sort or the conflict message changed; list old and new versions.

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build from the repository root. The six server seed tests may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. You cannot open a browser; Claude will check the pages. Report files changed, exact commands with real results, any deviation from this brief with the reason, any design value DESIGN.md lacks, and anything you could not verify.

</details>

<details>
<summary>Codex reply</summary>

##### Result

Implemented Task 5 across the server, client, README and tests. The orders page defaults to priority sorting, while the API retains its existing due-date default. No database schema change was made.

**The implementation is ready for Claude’s review, with existing test expectations still unresolved.**

##### Verification

Ran all four commands from the repository root.

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 184 passed, 16 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All newly added tests passed.

The 16 failures comprise:

- **6 server seed tests** — sandbox `uv_os_get_passwd returned ENOMEM`. No workaround attempted.
- **9 server API tests** — existing exact response expectations omit `priorityScore`.
- **1 client table test** — existing exact expectations require six columns and omit Priority.

I preserved the latter expectations because the brief explicitly restricts existing assertion changes.

##### Files changed

**Server**

- `server/src/domain/order-priority.ts` — new
- `server/src/db/database.ts`
- `server/src/middleware/error-handler.ts`
- `server/src/repositories/order-repository.ts`
- `server/src/routes/order-schemas.ts`
- `server/src/services/order-service.ts`
- `server/tests/order-priority.test.ts` — new
- `server/tests/orders.test.ts`

**Client**

- `client/src/api/orders.ts`
- `client/src/types/order.ts`
- `client/src/stores/orders.ts`
- `client/src/views/OrdersView.vue`
- `client/src/components/ui/UiSelect.vue` — new
- `client/src/components/orders/SortSelect.vue` — new
- `client/src/components/orders/OrderTable.vue`
- `client/src/components/orders/PaginationBar.vue`
- `client/src/components/orders/StatusActions.vue`
- `client/tests/OrdersPage.test.ts`
- `client/tests/OrdersView.test.ts`
- `client/tests/http.test.ts`
- `client/tests/orders.test.ts`

**Documentation** — `README.md`

##### Existing assertion changes

Repeated identical URL changes are grouped below.

| Old | New |
|---|---|
| `?page=1&pageSize=20` | `?page=1&pageSize=20&sort=priority` |
| `?page=2&pageSize=20` | `?page=2&pageSize=20&sort=priority` |
| `?page=1&pageSize=20&status=Pending` | `?page=1&pageSize=20&status=Pending&sort=priority` |
| `?page=1&pageSize=20&status=In+Progress` | `?page=1&pageSize=20&status=In+Progress&sort=priority` |
| Dynamic page and status URL | Same URL with `&sort=priority` appended |
| `The order changed.` | `Someone else changed this order. Check its current status.` |
| `The order changed. Refresh and try again.` | `Someone else changed this order. Check its current status.` |

Existing mocked order responses also gained the required `priorityScore` field.

##### Outstanding

- **Awaiting decision:** Five existing exact expectations need extending to cover the new response field, column heading and seven-cell count. They remain unchanged.
- **Visual verification pending:** Claude will check desktop and mobile layouts, overflow, focus and browser interaction. No browser was opened.
- **Design values:** No additional design tokens were necessary. The mobile priority placement and helper text follow the approved brief. The existing local modifications to `DESIGN.md` were untouched.
- **Independent review and delivery:** Left to Claude as instructed. No packages installed, network used, commits made or PRs opened.

In plain language, urgent orders now appear first, and managers can see what determines their score. The new automated checks pass. The remaining work is reconciling the old tests with the new requirements and checking the actual pages in a browser.

</details>

<details>
<summary>Fix prompt, round 1</summary>

Claude checked your Task 5 work outside the sandbox and in a real browser. The behaviour is right. Three things to correct. The same limits apply: no packages, network, commits or edits to DESIGN.md or files outside the repository, and do not start a reviewer.

1. Existing assertions. My brief was too narrow: a new response field and a new column must also appear in the exact expectations. Extend the 9 failing API tests and the 1 failing table test. Use concrete values: write the expected priorityScore for each case (for example 100, 60 or null worked out by hand from the rule), never expect.any, never a call to orderPriority, and never loosen toEqual or toStrictEqual to a partial match. The table test must check the Priority heading, its position after Due date, and the cell value.

2. Helper line under the Orders heading. At 1024px and 768px wide it is squeezed beside the filter buttons and wraps to three or four lines. Below the xl breakpoint give the heading block the full row so the filter and sort controls sit on the row below; from xl keep the current single row.

3. Import order. In database.ts and order-service.ts the new orderPriority import sits first; follow the order the file already uses.

Run npm run typecheck, npm run lint, npm test and npm run build. Only the six seed tests may fail (ENOMEM in your sandbox). Report the old and new version of each changed assertion, the commands with real results, and anything you could not verify.

</details>

<details>
<summary>Codex reply, round 1</summary>

##### Result

All three corrections are implemented. **194 tests passed. Only the six known seed tests failed with sandbox ENOMEM.**

- Extended all nine API cases and the table test with exact expectations.
- Changed the heading block to full width below `xl`, preserving the existing single-row layout from `xl` upwards.
- Restored the import order in `database.ts` and `order-service.ts`.

##### Changed assertions

All existing `toEqual` assertions remain exact. No new `expect.any`, partial matching or calls to `orderPriority` were introduced.

| API case | Old expectation | New expectation |
|---|---|---|
| PATCH Pending → In Progress | Score absent | `priorityScore: 60` |
| PATCH In Progress → Pending | Score absent | `priorityScore: 60` |
| PATCH In Progress → Completed | Score absent | `priorityScore: null` |
| PATCH Completed → In Progress | Score absent | `priorityScore: 60` |
| POST trimmed X, quantity 1 | Score absent | `priorityScore: 60` |
| POST trimmed Pump, quantity 5 | Score absent | `priorityScore: 60` |
| POST 120 letters, quantity 1,000,000 | Score absent | `priorityScore: 99` |
| POST 120 emoji, quantity 5 | Score absent | `priorityScore: 60` |
| GET paging and filtering | Score absent | `priorityScore: 60` |

| Table assertion | Old | New |
|---|---|---|
| Heading sequence | `Due date`, `Update status` | `Due date`, `Priority`, `Update status` |
| Cell count | `toHaveLength(6)` | `toHaveLength(7)` |
| Sixth cell | No assertion | `expect(cells[5].text()).toBe('Priority 100')` |

##### Verification

All commands ran from the repository root.

| Command | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 194 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |

Client tests passed **78/78**. Server tests passed **116/122**. All six failures were in `seed.test.ts`, with `uv_os_get_passwd returned ENOMEM`. No workaround attempted.

##### Outstanding

The corrected layout still needs real-browser verification at 768px, 1024px and `xl` widths. No new design values were required.

No changes to `DESIGN.md`, external files, dependencies or Git history. No reviewer started.

The ten previous assertion failures are resolved. The remaining failures are confined to the known sandbox limitation.

</details>

<details>
<summary>Review request, round 1 (Chinese)</summary>

**English translation**

You are an independent reviewer and took no part in this change. Review task 5 of a job application project (Production Order Dashboard): priority score and sorting. Medium size, round 1. Read only: do not change any file, commit, push, use the network or start other agents, and do not read .env or any key.

Material
- Repository: [repository], branch feat/order-priority. Nothing is committed. The baseline is main (64208ab). Use git diff and git status to see every change, and read new untracked files directly.
- User requirements and the task: [task records]/requirements.md
- The plan the user approved (goal, out of scope, formula, 6 decisions, acceptance criteria Q1–Q12, instructions to the implementer): task-5-plan.md in the same folder. The user's words were “Agreed, start”.
- Design file: DESIGN.md in the repository root (approved by the user, binding). Checklist for incremental changes: [local path]
- Screenshots: after the change in screenshots/task-5-round-1/, before it in screenshots/task-4-round-3/. Test output: evidence/task-5-*.log.
- Do not read codex/ and task.md in the same folder.

How to review
1. Start from what the user does and check Q1–Q12 and the 6 decisions. For each, write pass / fail / not verified, with evidence.
2. If the sandbox allows it, run npm run typecheck, npm run lint and npm test yourself. If something cannot run, say so and why. Do not work around it. The 6 seed tests may fail in the sandbox with ENOMEM, which is unrelated to this change.
3. Look closely at: whether the formula exists only once, its limits and rounding; whether “today” is the same within one request; whether paging is stable for equal scores; whether the old default order changed; races and late responses when sorting, filtering, paging and status changes overlap; whether the select, table and page number agree after a failure and Retry; whether the double-click protection blocks normal use (keyboard, touch, slow clicks); focus and screen reader messages; response checks; table semantics in the phone cards; use of DESIGN.md variables only; whether the README is truthful.
4. Check whether the tests really cover the key behaviour, and list key behaviour without test protection. Were existing assertions relaxed?

Report only problems that affect correctness, requirements, data, security or use. Skip style and optional improvements. For each problem write: the requirement it breaks, file and line, how to reproduce it, the consequence, severity, the smallest change, and whether this change introduced it. List uncertain points as “to be confirmed”. If there are no problems, say so.

Begin the conclusion with your tool and model, the material you read, the commands you ran and their results. Then write pass / changes needed / not enough evidence, and finish with a few plain sentences. Your final reply is the full review report, written in Chinese.

**Original**

你是独立审查者，没有参与这次改动。审查一个求职笔试项目（Production Order Dashboard）的任务 5：优先级分数和排序。中等大小，第 1 轮。只读：不改任何文件，不提交、不推送、不联网、不启动其他 agent，不读取 .env 或任何密钥。

材料
- 仓库：[repository]，分支 feat/order-priority，改动都没提交，基线是 main（64208ab）。用 git diff 和 git status 看全部改动，未跟踪的新文件直接读。
- 用户要求和题目：[task records]/requirements.md
- 用户已批准的方案（目标、不做、公式、6 个决定、完成标准 Q1–Q12、给实现者的指令）：同目录 task-5-plan.md。用户原话是“同意开始”。
- 设计文件：仓库根 DESIGN.md（用户批准，有约束力）。增量改动清单：[local path]
- 截图：改后在同目录 screenshots/task-5-round-1/，改前在 screenshots/task-4-round-3/。实测输出：evidence/task-5-*.log。
- 不要读同目录的 codex/ 和 task.md。

怎么审
1. 从用户操作出发核对 Q1–Q12 和 6 个决定，逐条写 通过 / 不通过 / 未验证 和证据。
2. 沙箱允许的话自己跑 npm run typecheck、npm run lint、npm test；跑不了就写跑不了和原因，不要绕过。seed 的 6 个测试在沙箱里可能因 ENOMEM 失败，与本次改动无关。
3. 重点看：公式是不是只有一份，边界和取整；“今天”在同一请求里是否一致；分页在同分时是否稳定；默认排序的旧行为有没有变；排序、筛选、翻页、改状态同时进行时的竞态和旧响应；失败和 Retry 后下拉框、表格、页码是否一致；双击保护有没有挡住正常操作（键盘、触屏、慢速连点）；焦点和读屏播报；响应校验；手机卡片的表格语义；只用 DESIGN.md 变量；README 是否如实。
4. 看测试有没有真的覆盖关键行为，列出没有测试保护的关键行为。已有测试的断言有没有被放宽。

只报影响正确性、需求、数据、安全或用户使用的问题，跳过风格和顺手优化。每个问题写：违反哪条要求、文件和行号、怎么复现、后果、严重程度、最小修改范围、是不是这次引入的。把握不高的列为“待确认”。没有问题就说没有。

结论开头写你的工具和型号、看了哪些材料、实际跑了哪些命令和结果，然后写：通过 / 需要修改 / 证据不足，最后用几句大白话总结。你的最终回复就是审查报告全文，用中文写。

</details>

<details>
<summary>Codex review, round 1 (Chinese)</summary>

#### 任务 5 独立审查报告 · 第 1 轮

**审查工具**：OpenAI Codex（GPT-6 系列）。当前会话未提供可核验的具体型号和推理强度，无法确认是否为事实卡指定的 `gpt-6.3-astra high`。

**审查范围**：`feat/order-priority`，基线 `main` 和当前 HEAD 均为 `64208ab`。共审查 19 个已跟踪文件的改动和 4 个未跟踪的新文件。

**审查材料**：项目事实卡、`requirements.md`、已批准的 `task-5-plan.md`、`DESIGN.md`、增量改动清单、相关源码及测试、任务 4 和任务 5 的截图，以及 `task-5-browser-a.log`、`task-5-browser-b.log`、`task-5-test.log`。

全程只读、离线，没有修改文件、提交、推送或启动其他 agent，没有读取指定排除的文件和密钥。

##### 一、实际验证结果

| 命令或检查 | 结果 |
|---|---|
| `git status`、`git diff main`、`git rev-parse` | 已核对分支、基线及全部改动 |
| `git diff main --check` | 通过 |
| `npm run typecheck` | 通过，退出码 0 |
| `npm run lint` | 通过，退出码 0 |
| `npm test` | 未全部通过，退出码 1，具体原因见下文 |
| Node.js 直接调用实际评分函数，对照独立整数算法 | 检查 320,000 组输入，发现 **68 组错误** |
| Node.js 使用内存 SQLite 和实际订单仓库查询 | 复现评分错误导致订单排序错误 |
| `npm run build` | 未运行，构建会写入文件，超出本次只读范围 |
| GitHub 检查 | 未验证，本次禁止联网 |

本次 `npm test` 的实际情况如下。

- 前端无法创建 `.vite-temp` 配置文件，报 `EPERM`，测试没有启动。
- 后端 122 项中 115 项通过，7 项失败。6 项 seed 测试和 1 项数据库测试因无法创建临时目录而失败。
- 本次实际错误是 `EPERM`，没有遇到预告的 `ENOMEM`。
- 新增的评分和订单 API 测试均通过。
- 提供的 `task-5-test.log` 显示另一次运行中，前端 78 项、后端 122 项全部通过。

我没有绕过沙箱限制重跑测试。

#### 二、审查结论

##### **需要修改**

发现 3 个需要处理的正确性问题，以及 1 个界面验收问题。

| 编号 | 严重程度 | 问题 | 是否本次引入 |
|---|---|---|---|
| F1 | 高 | 部分订单四舍五入错误，实际影响排序 | 是 |
| F2 | 中 | 较早的状态更新完成后，可能覆盖失败排序的 Retry 目标 | 原有机制，本次扩展到排序 |
| F3 | 中 | 完成订单后刷新失败，优先级列表可能长期显示错误顺序 | 本次排序功能引入 |
| F4 | 低 | 中等宽度及手机的订单可见区域缩小，新增设计断点未登记 | 是 |

另外有两个需要浏览器或真实设备确认的风险，单独列在后面。

**建议先修 F1、F2、F3，再进入下一轮审查。**

---

#### 三、具体问题

##### F1　四舍五入存在浮点误差，能够改变订单排名

**严重程度：高｜本次引入｜已实际复现**

违反已批准的评分公式、Q1，以及按正确分数排序的要求。

**位置**

- `server/src/domain/order-priority.ts:8–11`
- `server/tests/order-priority.test.ts:7–13`
- 排序受影响的位置为 `server/src/repositories/order-repository.ts:47–56`

当前实现：

```ts
const urgency = Math.max(0, Math.min(1, 1 - daysUntilDue / 30))
const volume = Math.min(quantity / 10000, 1)
return Math.min(99, Math.round(60 * urgency + 40 * volume))
```

###### 实际复现

业务日期固定为 2026-12-22。

| 到期日 | 剩余天数 | 数量 | 正确分数 | 实际分数 |
|---|---:|---:|---:|---:|
| 2027-01-14 | 23 | 125 | 15 | **14** |
| 2027-01-14 | 23 | 375 | 16 | **15** |
| 2027-01-14 | 23 | 625 | 17 | **16** |
| 2027-01-20 | 29 | 125 | 3 | **2** |

以 23 天、625 件为例：

- 到期部分为 14 分。
- 数量部分为 2.5 分。
- 合计 16.5 分，应该四舍五入为 17。

实际 JavaScript 运算结果为：

```text
16.4999999999999964
```

因此 `Math.round` 返回 16。

我直接调用项目实际评分函数，遍历剩余 0–31 天、数量 1–10,000 的全部组合，发现 **68 组结果错误**，分布在剩余 23–29 天。

###### 对排序的实际影响

我使用项目实际订单仓库和内存 SQLite 创建两张订单，每页只显示一张。

| 订单 | 到期日 | 数量 | 正确分数 | 实际分数 |
|---|---|---:|---:|---:|
| A | 2027-01-14 | 625 | 17 | 16 |
| B | 2027-01-13 | 1 | 16 | 16 |

实际查询输出：

```text
1 B 2027-01-13 1 16
2 A 2027-01-14 625 16
```

正确结果应该是 A 排第一页，B 排第二页。

因为 A 被少算一分，两张订单发生错误的同分，然后 B 凭更早的到期日排到前面。

###### 最小修改范围

只需要修改评分函数及对应测试。

批准的公式可以等价地使用整数计算。到期部分每天正好减少 2 分，数量部分每 250 件增加 1 分。

例如：

```ts
const urgencyPoints = Math.max(0, 60 - 2 * daysUntilDue)
const volumePoints = Math.floor((Math.min(quantity, 10000) + 125) / 250)
return Math.min(99, urgencyPoints + volumePoints)
```

保留现有 Completed 和逾期的提前返回。

建议补上上述半分案例，以及一项能发现两张订单排名颠倒的 API 测试。

---

##### F2　状态更新晚到时，失败排序的 Retry 目标可能丢失

**严重程度：中｜代码路径确认，未在浏览器实测**

违反 Q7，以及批准方案中“Retry 重试刚才失败的查询”的要求。

**位置**

- `client/src/stores/orders.ts:18–21`
- `client/src/stores/orders.ts:30–40`
- `client/src/stores/orders.ts:44–63`
- `client/src/stores/orders.ts:106–115`
- `client/src/views/OrdersView.vue:39–45、65–78`

###### 复现步骤

1. 打开按 Priority 排序的第 2 页。
2. 点击某张订单的 Start，让 PATCH 延迟返回。
3. 在 PATCH 返回前切换到 Due date。
4. 让切换排序的 GET 失败。
5. 页面恢复 Priority 第 2 页，并出现 Retry。
6. 此时让较早发出的 PATCH 成功返回。

状态更新成功后会执行：

```ts
applyUpdate(order, updated)
await load()
```

但此时切换排序已经失败，`loading` 已经变成 `false`。

因此 `load()` 默认采用当前展示的 Priority 第 2 页，并覆盖原先失败的 Due date 第 1 页请求。

###### 后果

- 如果自动刷新成功，原来的排序错误和 Retry 会被清除。
- 如果自动刷新再次失败，Retry 会重试 Priority 第 2 页。
- 用户刚才明确选择的 Due date 第 1 页丢失。

现有 `latest` 能挡住较旧的 GET 响应，但这里是较早的 PATCH 返回后又发起了一次新的 GET，因而不会被挡住。

###### 最小修改范围

修改 `client/src/stores/orders.ts` 的失败查询和后台刷新管理。

让后台刷新与用户主动导航的失败记录分开保存，避免自动刷新覆盖仍然有效的 Retry 目标。

补一项延迟 PATCH、排序失败、PATCH 返回、点击 Retry 的页面测试。

###### 是否本次引入

`main` 已经存在状态更新后自动刷新的处理方式，筛选也可能遇到类似情况。本次把排序加入同一套查询管理后，该问题直接影响新增的 Q7。

---

##### F3　Complete 成功但刷新失败时，已完成订单仍停留在列表前面

**严重程度：中｜本次排序功能引入｜代码路径确认**

违反决定 3、Q3，以及优先级排序页面应让最急订单排在最前面的目标。

**位置**

- `client/src/stores/orders.ts:85–103`
- `client/src/stores/orders.ts:106–113`
- `client/src/views/OrdersView.vue:118–121、141–164`

###### 复现步骤

1. 打开 All，并选择 Priority。
2. 找到第一张 In Progress 订单。
3. 点击 Complete。
4. 让 PATCH 成功，随后重新获取列表的 GET 失败。

当前 `applyUpdate()` 在没有状态筛选时执行：

```ts
orders.value[index] = updated
```

这张订单会在原位置变成 Completed，分数变成 `null`。

正常情况下，后续 GET 会把它移到最后。但如果 GET 失败，旧位置会保留下来。

页面可能出现：

| 顺序 | 状态 | Priority |
|---|---|---:|
| 1 | Completed | – |
| 2 | In Progress | 100 |
| 3 | Pending | 99 |

同时下拉框仍显示 Priority，并显示状态更新成功的提示。

Reopen 也存在相反的问题，一张重新开始生产的高分订单可能一直留在已完成订单后面。

###### 后果

用户能看到正确的新状态，却可能依据错误的列表顺序安排生产。

当前页面虽然有通用加载错误，但没有明确指出状态已经保存、优先级顺序尚未刷新。

###### 最小修改范围

保留批准方案中由服务器负责重新排序的原则。

只需要处理状态已经保存、排序刷新失败时的展示：

- 明确告知用户订单已保存，但当前顺序尚未更新。
- 保留能够恢复正确列表的 Retry。
- 避免把已经失效的排序结果当作正常结果展示。

补充 All + Priority 下 Complete、Reopen 成功但刷新失败的测试。

###### 是否本次引入

原先按到期日排序时，状态变化不会改变到期日的位置。新增优先级排序后，状态变化会直接改变排名，因此本次产生了新的用户可见后果。

---

##### F4　部分宽度下订单工作区缩小，新增断点没有写进设计文件

**严重程度：低｜本次引入｜截图及源码确认**

违反增量改动清单中的主工作区占屏要求，以及 Q10 的设计尺度约束。

**位置**

- `client/src/views/OrdersView.vue:150–159`
- `client/src/styles/main.css:30–31`
- `DESIGN.md` 的 Layout、Components and states 部分

新增布局使用：

```html
<div class="min-w-0 max-xl:w-full xl:flex-1">
```

项目设计文件和本地主题明确使用 768px、1024px 两个主要断点。这次额外使用了 Tailwind 默认的 `xl` 断点，但没有在设计文件中记录。

###### 截图对照

根据改前、改后截图中固定区域的位置测量：

| 视口宽度 | 改前首张订单起始位置 | 改后 | 减少的可见高度 |
|---|---:|---:|---:|
| 1440 | 约 408px | 约 414px | 6px |
| 1024 | 约 408px | 约 490px | 82px |
| 768 | 约 524px | 约 606px | 82px |
| 375 | 约 562px | 约 654px | 92px |

证据为任务 4 的 `desktop-1440-list.png`、`w1024-list.png`、`w768-list.png`、`w375-list.png`，与任务 5 同宽度的 Priority 截图。

改前改后数据不同，因此这里只比较首张订单之前的固定布局，没有用订单行数作直接比较。

###### 后果

在 375px 手机首屏，新增排序控件后，用户需要继续向下滚动才能看清第一张订单的完整状态和操作。

1024px、768px 下，新增列也让产品名称和操作按钮更容易折行。

没有发现横向滚动或内容重叠。

###### 最小修改范围

优先检查 `OrdersView.vue` 的标题、说明、筛选和排序区域是否能减少不必要的换行，并在 `DESIGN.md` 中记录实际使用的布局断点。

如果用户接受为了新增功能而减少首屏可见内容，可以把这项作为明确接受的设计取舍。

---

#### 四、Q1–Q12 逐条核对

| 编号 | 结论 | 证据 |
|---|---|---|
| Q1 | **不通过** | 六个指定例子全部正确，直接运行得到 100、99、78、70、60、2。但存在 68 组半分取整错误，包含第 29 天，见 F1。 |
| Q2 | **通过** | `order-priority.ts:4–11`。Completed 提前返回 `null`，未逾期最高 99，逾期固定 100，合法输入返回整数。 |
| Q3 | **不通过** | SQL 的降序、空值置后、同分排序和分页实现正确，日志确认 5,000 张没有重复和遗漏。但 F1 已实际复现错误排名，F3 影响刷新失败后的页面顺序。 |
| Q4 | **通过** | `order-schemas.ts:14–18` 默认 `dueDate`，仓库保持 `due_date, id`。新增 API 测试验证旧顺序和非法参数 400，日志也记录了 `fields.sort`。 |
| Q5 | **通过** | `routes/orders.ts:8–21` 每个请求只取得一次业务日期，`order-service.ts:9–41` 复用该日期。API 测试验证 58→60，浏览器日志验证 POST、PATCH、GET 均为 78。 |
| Q6 | **通过** | `stores/orders.ts:15–21、66–71`，默认 Priority，切换排序回第一页并保留筛选，切换筛选保留排序。页面测试及浏览器日志支持。 |
| Q7 | **不通过** | 普通失败恢复、Retry、快速切换及旧 GET 响应处理通过。但排序失败与较早 PATCH 回应交错时会丢失 Retry 目标，见 F2。 |
| Q8 | **通过** | `StatusActions.vue:21` 忽略 `detail > 1`。浏览器日志确认双击 Start、Complete 各只发出一次 PATCH，键盘和分开的点击正常。真实触屏另列待确认。 |
| Q9 | **通过** | `SortSelect.vue:8–15` 使用原生标签和 select，`OrdersView.vue:39–53、155` 更新读屏区域。日志确认键盘切换、焦点保留和播报文字。未实际听取读屏软件。 |
| Q10 | **不通过** | 四个要求宽度均未发现横向滚动，长名称能换行，Priority 使用既有文字和颜色档位。但是新增 `xl` 断点未纳入设计文件，工作区减少，见 F4。 |
| Q11 | **通过** | 根据 `task-5-browser-a.log`，5,000 张订单两种排序的第一页和末页，记录中的最大响应时间均低于 200ms。 |
| Q12 | **未验证** | 本次类型检查和 lint 通过，提供的日志显示 200 项测试通过。沙箱内未能完成全部测试，构建及 GitHub 检查没有可核验结果。README 已写明公式和示例。 |

**合计：7 项通过，4 项不通过，1 项未验证。**

###### Q11 性能证据

以下数据来自提供的浏览器实测日志。

| 排序 | 页码 | 中位数 | 最大值 |
|---|---:|---:|---:|
| Priority | 1 | 5.1 ms | 6.2 ms |
| Priority | 250 | 10.4 ms | 12.2 ms |
| Due date | 1 | 1.5 ms | 2.2 ms |
| Due date | 250 | 1.6 ms | 2.2 ms |

现有证据满足 5,000 张订单、每次低于 200 ms 的验收要求。

---

#### 五、用户批准的 6 个决定

| 决定 | 结论 | 证据 |
|---|---|---|
| 1. 未完成且逾期固定 100 | **通过** | `order-priority.ts:4–5`。Completed 判断优先，昨天到期的未完成订单实测为 100。 |
| 2. 页面默认 Priority，API 默认 Due date | **通过** | `stores/orders.ts:15`、`order-schemas.ts:15`、`order-repository.ts:47–49`。前后端默认值明确分离，原 API 行为保留。 |
| 3. Completed 跳到最后，并由提示说明去向 | **不通过** | 正常刷新时排序正确，浏览器日志出现 `PO-01002 moved to Completed.`。刷新失败时订单可能仍在最前面，见 F3。现有提示也只说明状态，没有明确说明排序位置。 |
| 4. 修复双击影响下一张订单 | **通过** | `StatusActions.vue:21`，浏览器日志确认两种指定操作均只改变一张订单，键盘和慢速点击正常。 |
| 5. 修改冲突提示 | **通过** | `error-handler.ts:14` 使用批准的完整消息，前端 HTTP 和页面测试同步调整。 |
| 6. 独立审查安排 | **通过** | 本轮由未参与改动的 Codex 独立只读审查。没有额外启动审查者。具体模型档位及 Claude 额度状态未独立核验。 |

---

#### 六、重点技术审查

##### 1. 评分规则与业务日期

**除 F1 外通过。**

生产代码中的评分公式只有一份，位于：

`server/src/domain/order-priority.ts`

调用关系如下：

- 数据库连接通过 `db.function()` 注册同一个函数。
- SQL 排序调用 `order_priority()`。
- GET、POST、PATCH 返回值通过 `view()` 调用同一个 `orderPriority()`。
- 前端只显示服务器返回的分数。

没有发现前端重新计算或 SQL 单独维护另一套评分公式的情况。

业务日期从 `server/src/index.ts:17` 进入路由，路由每次请求只取一次日期，并传给排序、分数、逾期判断和汇总。

没有发现同一请求跨午夜产生两套日期的问题。

##### 2. 排序稳定性和旧行为

**排序机制通过。**

实际优先级排序为：

```sql
ORDER BY
  order_priority(status, due_date, quantity, ?) DESC NULLS LAST,
  due_date,
  quantity DESC,
  id
```

最后使用唯一的 `id` 决定顺序，所以固定数据、固定业务日期下，即使分数、日期、数量全部相同，分页仍有确定顺序。

不传 `sort` 时仍采用：

```sql
ORDER BY due_date, id
```

新增 API 测试还明确验证了跨四页的订单编号顺序，没有发现旧排序被改变。

##### 3. 并发、旧响应和 Retry

**普通路径通过，交错失败路径不通过。**

确认有效的处理包括：

- 较旧 GET 通过 `latest` 被忽略。
- 重叠的加载操作等待最后一次 GET。
- 排序切换过程中 Previous、Next 不能发起新分页请求。
- 排序失败后，下拉框恢复到最后一次成功的查询。
- 普通 Retry 会重试失败的参数。
- 新的筛选和排序能继承正在请求的另一项条件。

主要遗漏是 F2 和 F3。

另外，原有实现的汇总计数存在一个并发边界。如果较新的 GET 已经包含某次状态更新，而较早 PATCH 的响应随后到达，且对应订单已不在当前页，`applyUpdate()` 可能再次调整汇总。正常刷新能纠正，刷新失败时可能留下错误计数。该机制在 `main` 已存在，本轮没有足够运行证据证明新增排序扩大了影响，因此只记录在待确认范围。

##### 4. 响应校验与安全

**通过。**

`client/src/api/orders.ts:10–24` 对 `priorityScore` 检查了：

- 数值必须是整数。
- 范围为 0–100。
- 允许 `null`。
- 缺失字段、字符串、小数和越界值会被拒绝。

三个接口都使用同一个订单校验函数。

服务端通过 Zod 枚举限制排序值，SQL 的排序表达式由固定分支选择，日期、状态和分页参数通过绑定传入。

没有发现本次新增 SQL 注入、未经转义的 HTML 输出、新外部依赖或数据库表结构变更。

前端没有进一步验证 Completed 与 `null` 的对应关系。批准的实现指令只明确要求整数范围或 `null`，因此不把这一点判为缺陷。

##### 5. 手机卡片和读屏语义

**源码及截图检查通过，真实读屏体验未验证。**

`OrderTable.vue:15–59` 保留一张具名表格，并保留：

- `table`、`rowgroup`、`row`、`columnheader` 和 `cell` 角色。
- `scope="col"` 表头。
- 七个对应的数据单元格。
- 手机端可见的 Priority 标签。
- 无分数时对读屏软件提供 `No priority`。

手机通过 CSS Grid 把 Priority 移到右上角，DOM 中仍然处于 Due date 后面。表头和数据顺序一致。

提供的手机截图确认 Priority 与 Order ID 位于同一行，没有遮挡其他字段。

##### 6. README

**任务 5 要求通过。**

`README.md:50–71` 已说明：

- 页面默认优先级排序。
- API 默认到期日排序。
- 切换筛选及排序的行为。
- 评分公式和计算示例。
- 逾期及已完成订单的处理。
- `priorityScore` 和 `sort` 参数。
- 使用固定公式，没有训练模型。

README 示例中的 5,000 件、10 天后到期得到 60 分，计算正确。

F1 修复前，实际代码在部分半分场景与 README 描述不一致，应该修代码。

题目最终交付要求中的完整 AI Usage Log 目前仍为开发中的占位说明，属于原有项目未完成事项，不作为本轮新增缺陷。

---

#### 七、界面增量改动清单

| 检查项 | 结论 | 依据 |
|---|---|---|
| 设计基线 | 通过 | 已核对用户批准的 `DESIGN.md` 和现有组件 |
| 改前改后截图 | 通过 | 已比较 1440、1024、768、375 宽度截图，数据集不同 |
| 主工作区占屏 | 不通过 | 1024、768、375 的订单可见区域缩小，见 F4 |
| 新控件状态 | 未验证 | 正常和键盘焦点有截图，悬停、失败和加载状态缺少本轮截图 |
| 字号、颜色、间距、圆角 | 通过 | Select 复用 Input 的 `h-10`、`rounded-lg`、`border-gray-500`、`px-4`、`text-base` 等档位 |
| 布局尺度 | 不通过 | 新增 `xl` 断点没有在设计文件登记 |
| 控件层级 | 通过 | 原生 Select 保留普通输入控件层级，没有抢占 New order 的主要操作层级 |
| 窄屏 | 通过 | 320、375、768、1024、1440 宽度日志及截图未发现横向滚动 |
| 空态及长内容 | 未验证 | 长英文名称有截图及日志支持，缺少本轮空态和超长中文名称证据 |
| 可改性 | 通过 | 样式位于对应 Vue 组件，可直接维护 |
| 改动范围 | 通过 | 未发现与批准范围无关的功能改动 |
| 状态同步 | 不通过 | F2、F3 |
| 可恢复 | 通过 | 状态操作仍保留 Reopen、Back to pending 等原有恢复入口 |
| 空态安静 | 未验证 | 本轮没有空态截图，代码中 Select 始终存在 |
| 标签说明 | 通过 | 可见 Sort by 标签、Priority 表头及手机标签，算法说明完整 |
| 设计文件回写 | 部分通过 | 已补 Select 和 Priority 栏规则，缺少新增布局断点 |

截图能够证明主要布局和正常状态，但缺少任务 5 的排序失败、Retry、加载中和空列表截图。因此这些状态不能仅凭任务 4 的旧截图视为已经完成视觉验收。

---

#### 八、测试覆盖与旧断言审查

##### 已有有效测试保护

- 昨天、今天、1、29、30、31 天。
- 数量 1、9,999、10,000、1,000,000。
- Completed 优先于逾期。
- 最高 99 分。
- 跨页排序、同分处理、筛选与默认排序。
- 非法排序参数。
- GET、POST、PATCH 分数一致。
- 业务日期变化时重新计算分数。
- 默认排序、切换筛选及排序。
- 排序失败和普通 Retry。
- 旧响应晚到。
- 排序期间分页按钮不发出请求。
- 无分数显示及读屏文字。
- `detail` 为 0、1、2 的点击处理。
- 非法 `priorityScore` 响应。

##### 没有充分测试保护的关键行为

| 优先级 | 缺少的测试 | 影响 |
|---|---|---|
| 高 | 23–29 天的半分取整，特别是 23 天 625 件、29 天 125 件 | 现有测试没有发现 F1 |
| 高 | 半分取整错误导致两张订单跨页排名颠倒 | 仅验证一般排序无法发现 |
| 中 | 延迟 PATCH、排序失败、PATCH 返回、Retry 的完整交错操作 | F2 |
| 中 | Priority + All 下 Complete 成功但刷新失败 | F3 |
| 中 | Priority 下 Reopen 成功但刷新失败 | F3 的反向场景 |
| 中 | 真正连续点击两次，第一次删除当前行，第二次落到下一行 | 当前单测只模拟单次事件的 `detail`，浏览器日志有补充证据 |
| 中 | 同一订单因排序移动、仍留在当前页时的键盘焦点 | 当前测试主要覆盖按钮消失、订单离开当前页 |
| 低 | 空列表换排序后的播报，以及真实触屏连续点击 | 缺少设备或交互证据 |
| 低 | HTTP 冲突消息的服务端完整文本 | 服务端原有断言主要检查错误码和字符串类型 |

评分测试虽然已经包含四舍五入边界，但只验证了剩余 1 天时的 124 件和 125 件。这两项没有覆盖实际发生浮点误差的日期。

##### 已有断言是否被放宽

**没有发现实质性放宽。**

| 原有断言 | 修改后 | 判断 |
|---|---|---|
| `/api/orders?page=1&pageSize=20` | 末尾增加 `&sort=priority` | 保留完整 URL 和 GET 方法检查 |
| 分页、筛选 URL | 原参数保留并增加 `sort=priority` | 未放宽 |
| `The order changed. Refresh and try again.` | `Someone else changed this order. Check its current status.` | 与批准决定一致 |
| 页面模拟冲突消息 `The order changed.` | 改为完整的新冲突消息 | 仍然精确匹配 |
| 六个表头 | 七个表头，包括正确位置的 Priority | 加强结构检查 |
| `toHaveLength(6)` | `toHaveLength(7)` 并检查 Priority 内容 | 加强结构检查 |
| 订单完整对象不包含分数 | 完整对象增加明确的 `priorityScore` | 加强响应检查 |
| 原有订单替身 | 增加合法分数或 `null` | 适配新增字段，原断言保留 |

批准指令中写了已有断言仅允许因 URL 或冲突消息改变。实际还修改了列数和完整订单对象的断言，超出了该句的字面范围，但这些修改是新增必需字段和列的直接结果，没有降低验证强度。

---

#### 九、待确认

以下问题证据不足，暂时不作为确定缺陷。

###### 1. 真实触屏的连续点击保护

**位置**：`client/src/components/orders/StatusActions.vue:21`

当前完全依赖 `MouseEvent.detail <= 1`。

桌面双击、键盘、慢速点击已有证据。真实触屏连续点击时，第二次点击是否仍会被识别为 `detail > 1`，现有材料无法确认。

建议在手机触屏上分别检查 Pending 下连续点 Start，以及 Priority 下连续点 Complete，核对实际 PATCH 数量。

###### 2. 当前订单移动但没有离开页面时的焦点

**位置**：`client/src/views/OrdersView.vue:109–115`

现有逻辑在原按钮仍然连接 DOM 时直接返回。

Priority 排序可能让一张订单在同一页内移动到其他位置。Vue 移动已有 DOM 节点时，浏览器是否保持焦点，需要实际验证。

建议用键盘完成一张仍会留在当前页的订单，确认焦点不会落回页面根节点，也不会跳到无关订单。

---

#### 十、未完成与下一轮范围

**需要修改**

1. F1，修正半分取整并增加排序回归测试。
2. F2，保护失败导航的 Retry 目标。
3. F3，处理状态保存成功但优先级刷新失败的情况。

**等用户决定**

- F4，是否接受新增功能带来的首屏工作区减少，并确认新增布局断点。

**未验证**

- 当前只读沙箱内完整的前端测试和全部后端测试。
- 构建结果及 GitHub CI 检查。
- 真实触屏、真实读屏软件、同页重新排序后的焦点。
- 本轮加载、失败、空态及长中文名称的视觉表现。

下一轮建议只复查上述修正及其影响范围。

---

##### 大白话总结

这次功能的大部分已经做好了。打开页面会先看到高优先级订单，切换排序、翻页和普通双击保护都有证据支持，5,000 张订单的速度也足够快。

最重要的问题是，有些订单明明应该得到 17 分，程序却只给了 16 分。我已经实际验证，这会让本来应该先做的订单排到后面。

另外，网络出错和改订单同时发生时，重试可能查错内容，已经完成的订单也可能留在最前面。

**这三处修好后再审一次，比较适合进入交付阶段。**

</details>

<details>
<summary>Fix prompt, round 2</summary>

An independent reviewer and Claude's browser checks found the problems below. All are confirmed. This is the last correction round, so please check each one against your own test before finishing. The same limits apply: no packages, network, commits or edits to DESIGN.md or files outside the repository, and do not start a reviewer.

1. Rounding (server/src/domain/order-priority.ts). 60 * (1 - days / 30) + 40 * (quantity / 10000) loses exact halves in floating point: 23 days and 625 units give 16.499999999999996, so the score is 16 instead of 17. 68 of the 320,000 combinations of 0-31 days and 1-10,000 units are wrong, and it changes the order of real rows. Multiply before dividing so exact halves stay exact: 60 * max(0, 30 - days) / 30 + 40 * min(quantity, 10000) / 10000. Keep the early returns, Math.round and the cap at 99. Tests: 23 days with 125, 375 and 625 units score 15, 16 and 17; 29 days with 125 units scores 3; and an API test where the order due in 23 days with 625 units (17) comes before the order due in 22 days with 1 unit (16).

2. Retry target (client/src/stores/orders.ts). Scenario: on page 2 sorted by priority the user clicks Start, the PATCH is slow, the user changes the sort to Due date and that GET fails, then the PATCH succeeds. The refresh after the PATCH overwrites the failed query, so Retry no longer loads Due date page 1. Required: a refresh that follows a status change or a new order is a background refresh. While a failed navigation (sort, filter or page) is still waiting for Retry, a background refresh reloads the displayed query, keeps that error and its Retry button, and Retry still loads the failed query with its announcement. The next navigation by the user, or a successful Retry, clears it. A background refresh must still join a navigation that is in progress, as it does now. The watcher on store.meta in OrdersView resets retryNavigation; make sure that does not break the announcement after Retry. Keep the state small.

3. Stale ranking after a failed background refresh. When Complete is saved but the following GET fails, the completed order stays at the top of the priority list and the banner only says that orders could not be loaded. When a background refresh fails and no failed navigation is waiting, show in the same banner: "The list could not be refreshed, so its order and counts may be out of date." Retry reloads the displayed query. Do not reorder rows in the browser. Test Complete and Reopen with a failed refresh.

4. Keyboard focus (client/src/views/OrdersView.vue, change). With priority sorting, completing an order that stays on the same page moves its row. Moving the DOM node makes the browser drop focus to body, but focused.isConnected is still true, so the code returns early and focus is lost. After the update, if focus was in that order's row and is now on body, focus the first button in that row, or the heading when the row is gone. If the user has moved focus elsewhere, leave it. jsdom may not blur a moved node; say so if your test has to blur it by hand.

5. Missing tests, found by breaking the code on purpose:
- From page 2, changing the sort requests page=1. The current test starts with a displayed query of page 1, so removing "page: 1" from setSort is not noticed. Reach page 2 by clicking Next first.
- With Due date selected, Next requests page=2 with sort=dueDate.

Do not loosen existing assertions. If one has to change because the banner text changed, list the old and new version. Run npm run typecheck, npm run lint, npm test and npm run build; only the six seed tests may fail (ENOMEM in your sandbox). Report files changed, commands with real results, any deviation with the reason, and anything you could not verify.

</details>

<details>
<summary>Codex reply, round 2</summary>

##### Result

All five corrections are implemented and covered by regression tests. **207 tests passed. Only the six known seed tests failed.**

| Issue | Verification |
|---|---|
| Rounding | All four specified half-point cases and the API ordering test passed. An exhaustive check of 320,000 combinations found 68 mismatches before the fix and zero afterwards. |
| Retry target | Passed with both successful and failed background refreshes after Start, including the Retry announcement. Also passed after creating an order. |
| Stale ranking | Complete and Reopen both display the requested warning after a failed refresh. Retry reloads the displayed query without local sorting. |
| Keyboard focus | Passed for restoring focus to a moved row and preserving focus when the user moves elsewhere. |
| Pagination | Passed for navigating to page 2 before changing sort, resetting to page 1, and retaining `sort=dueDate` on Next. |

Before applying the fixes, the new regression tests reproduced ten failures across the rounding, API ordering, Retry, warning and focus scenarios.

##### Files changed

- `server/src/domain/order-priority.ts`
- `server/tests/order-priority.test.ts`
- `server/tests/orders.test.ts`
- `client/src/stores/orders.ts`
- `client/src/views/OrdersView.vue`
- `client/tests/OrdersPage.test.ts`

No existing assertions were changed or loosened.

##### Verification

All commands ran from the repository root.

| Command | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 207 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |
| `node --input-type=module -e …` | Exhaustive rounding comparison passed, exit 0 |

Client tests passed **86/86**. Server tests passed **121/127**. All six failures were confined to `seed.test.ts`, with the known `uv_os_get_passwd returned ENOMEM` sandbox error. No workaround attempted.

##### Outstanding

- **Browser verification:** The focus regression test explicitly calls `blur()` during a keyed DOM move to simulate browser focus loss in jsdom. Real-browser confirmation remains with Claude.
- **Seed verification:** Requires execution outside the sandbox.

No deviations from the brief. No packages installed, network access used, commits made, reviewer started, or edits made to `DESIGN.md` or files outside the repository.

</details>

<details>
<summary>Review request, round 2 (Chinese)</summary>

**English translation**

You are an independent reviewer and took no part in this change. Do round 2, the last round, of task 5 of a job application project (Production Order Dashboard). Look only at the fixes for the round 1 problems and what they affect. Read only: do not change any file, commit, push, use the network or start other agents, and do not read .env or any key.

Material
- Repository: [repository], branch feat/order-priority. Nothing is committed. The baseline is main (64208ab).
- Records folder T = [task records]: requirements.md, task-5-plan.md (approved by the user with “Agreed, start”; acceptance criteria Q1–Q12), task-5-review-codex.md (round 1 report).
- Design file: DESIGN.md in the repository root.
- Test output: T/evidence/task-5-*.log. Screenshots: T/screenshots/task-5-round-2/.
- Do not read T/codex/ and T/task.md.

Fixes to check
1. F1, rounding of halves: server/src/domain/order-priority.ts.
2. F2, the Retry target is lost when a status update arrives late; F3, the message when saving succeeds but the refresh fails: client/src/stores/orders.ts.
3. F4, the 1280px breakpoint is now in DESIGN.md. The first screen shows less because of the explanation and the sort control the user approved. The user will decide on that, so do not report it again.
4. A newly fixed problem: when sorted by priority, completing an order with the keyboard moved the row within the page and focus was lost: change in client/src/views/OrdersView.vue.
5. Do the new tests really protect this behaviour? Were existing assertions relaxed?

Look especially for new problems caused by the fixes. When a failed navigation, background refresh, Retry, a failed first load, a new order, 404/409, a page number beyond the last page and fast switching happen one after another or together, do the error bar, select, filter, page number, table, summary and screen reader messages agree? Can a promise stay unfinished?

If the sandbox allows it, run npm run typecheck, npm run lint and npm test yourself. If something cannot run, say why. Do not work around it.

Report only problems that affect correctness, requirements, data, security or use. Skip style. For each problem write: the requirement it breaks, file and line, how to reproduce it, the consequence, severity, the smallest change, and whether this change introduced it. List uncertain points as “to be confirmed”. If there are no problems, say so.

Begin the conclusion with your tool and model, the material you read, the commands you ran and their results. Then write pass / changes needed / not enough evidence, and finish with a few plain sentences. Keep it within two pages, in Chinese.

**Original**

你是独立审查者，没有参与这次改动。审查求职笔试项目（Production Order Dashboard）任务 5 的第 2 轮，也是最后一轮：只看第 1 轮问题的修正和修正影响到的地方。只读：不改任何文件，不提交、不推送、不联网、不启动其他 agent，不读取 .env 或任何密钥。

材料
- 仓库：[repository]，分支 feat/order-priority，改动都没提交，基线是 main（64208ab）。
- 记录目录 T = [task records]：requirements.md、task-5-plan.md（用户已批准，原话“同意开始”；完成标准 Q1–Q12）、task-5-review-codex.md（第 1 轮报告）。
- 设计文件：仓库根 DESIGN.md。
- 实测输出：T/evidence/task-5-*.log；截图：T/screenshots/task-5-round-2/。
- 不要读 T/codex/ 和 T/task.md。

要核对的修正
1. F1 半分取整：server/src/domain/order-priority.ts。
2. F2 状态更新晚到时 Retry 目标丢失；F3 保存成功但刷新失败时的提示：client/src/stores/orders.ts。
3. F4 1280px 断点写进 DESIGN.md。首屏变矮是用户批准的说明文字和排序控件造成的，由用户决定，不用再报。
4. 新修的问题：按优先级排时用键盘完成订单，行在同一页内移动后焦点丢失：client/src/views/OrdersView.vue 的 change。
5. 新补的测试是否真的保护这些行为，已有断言有没有被放宽。

重点找修正带来的新问题：导航失败、后台刷新、Retry、首次加载失败、新建订单、404/409、页码超出末页、快速切换，它们先后或同时发生时，错误条、下拉框、筛选、页码、表格、汇总和读屏播报是否一致；Promise 会不会不结束。

沙箱允许的话自己跑 npm run typecheck、npm run lint、npm test；跑不了就写原因，不要绕过。

只报影响正确性、需求、数据、安全或用户使用的问题，跳过风格。每个问题写：违反哪条要求、文件和行号、怎么复现、后果、严重程度、最小修改范围、是不是这次引入的。把握不高的列为“待确认”。没有问题就说没有。

结论开头写你的工具和型号、看了哪些材料、实际跑了哪些命令和结果，然后写：通过 / 需要修改 / 证据不足，最后几句大白话。控制在两页以内，用中文写。

</details>

<details>
<summary>Codex review, round 2 (Chinese)</summary>

#### 任务 5 独立审查报告 · 第 2 轮（最终轮）

**审查工具**：OpenAI Codex，GPT-6 系列。当前会话未提供可核验的具体型号及推理强度，无法确认是否为 `gpt-6.3-astra high`。

**审查材料**：项目事实卡、`requirements.md`、已批准的 `task-5-plan.md`、第一轮审查报告、`DESIGN.md`、相关源码和测试、7 份实测日志及第二轮相关截图。

**审查范围**：`feat/order-priority`，HEAD 和 main 均为 `64208ab`。仅复查第一轮修正及其影响范围。

全程只读、离线，未修改文件、提交、推送或启动其他 agent，未读取 `.env` 或密钥。

##### 一、实际验证结果

| 命令或检查 | 结果 |
|---|---|
| `git status`、`git diff main`、`git rev-parse` | 已核对分支、基线及相关改动 |
| `git diff main --check` | 通过 |
| `npm run typecheck` | 通过，退出码 0 |
| `npm run lint` | 通过，退出码 0 |
| `npm test` | 退出码 1，受沙箱限制 |
| Node.js 调用实际评分函数，对照独立整数算法 | 320,032 组，错误 0 组 |
| Node.js 在内存中运行实际 Pinia store 和 API 代码，模拟请求交错 | 复现下列问题 |

`npm test` 前端因无法写入 `.vite-temp` 而未启动；后端 127 项中 120 项通过，7 项因临时目录写入被拒绝而失败，错误为 `EPERM`。没有绕过沙箱限制。

提供的 `task-5-test.log` 显示另一次运行中前端 86 项、后端 127 项全部通过。但 `task-5-browser-e.log` 明确记录了一个失败场景。

##### 二、审查结论

#### **需要修改**

第一轮主要问题已有实质修正，但错误状态管理仍有遗漏。

| 项目 | 结论 |
|---|---|
| F1 半分取整 | 通过 |
| F2 晚到 PATCH 覆盖 Retry 目标 | 原复现场景通过 |
| F3 保存成功、刷新失败提示 | 单独发生时通过，交错发生时不通过 |
| F4 1280px 断点登记 | 通过 |
| 同页重新排序后的键盘焦点 | 通过，源码、回归测试和浏览器日志相互支持 |
| 旧测试断言 | 未发现实质性放宽 |

发现 **3 个中等严重程度问题、1 个低严重程度问题**。

##### 三、需要处理的问题

###### R1　首次加载失败后，新建成功仍显示服务器错误

**严重程度：中｜本轮修正引入｜已复现**

违反错误状态与实际加载结果一致的要求，以及 `DESIGN.md` 的数据视图状态规则。

**位置**

- `client/src/stores/orders.ts:62–69、95–101`
- `client/src/views/OrdersView.vue:130、139–145`

**复现**

1. 首次打开页面，GET 返回 500。
2. 点击 New order，新建成功。
3. 自动刷新同一个 Priority 第 1 页，GET 成功。

此时订单和汇总已经正确显示，但仍然出现 `Server unavailable.` 和 Retry。

原因是首次加载失败也写入了 `failedNavigation`，随后即使成功加载完全相同的查询，第 62 行仍拒绝清除错误。

我在实际 store 中复现了该问题，`task-5-browser-e.log` 和 `first-load-failed-then-created.png` 也确认了相同结果。

**最小修改**：区分首次加载失败和用户导航失败。后台刷新成功取得原失败查询时，清除对应错误及失败记录，同时保留其他尚未成功的导航目标。补充首次加载失败后新建成功的页面测试。

###### R2　排序失败与保存后刷新失败同时发生时，过期警告消失

**严重程度：中｜F3 修正不完整，本轮错误管理引入新的遗漏｜已复现**

违反 Q7、批准决定 3，以及第一轮 F3 要求的过期列表提示。

**位置**

- `client/src/stores/orders.ts:32–40、62–70、131–134`
- `client/tests/OrdersPage.test.ts:605–642`

**复现**

1. Priority 排序下，第一张订单为 In Progress。
2. 点击 Complete，让 PATCH 延迟返回。
3. 切换 Due date，GET 失败。
4. PATCH 成功返回，随后 Priority 后台刷新也失败。

实测最终状态如下。

| 项目 | 实际结果 |
|---|---|
| 排序 | Priority |
| 第一行 | Completed |
| 第二行 | Pending |
| 错误条 | `Sort unavailable.` |
| 顺序及汇总可能过期的警告 | **没有** |
| Retry | 正确请求 Due date 第 1 页 |

第 64 行发现已有 `failedNavigation` 后直接返回，导致刷新失败信息被忽略。先发生保存刷新失败，再切换排序失败，也会丢失原有警告。

新增 F2 测试甚至在后台刷新失败时，仍只断言原排序错误文字，未保护 F3 的要求。

**后果**：用户知道切换排序失败，却不知道眼前 Priority 列表本身也可能已经排错。

**最小修改**：分别维护导航失败目标和当前列表过期状态，两者同时存在时都要表达清楚。成功取得有效列表后再清除过期状态。补充 Complete、Reopen 与失败导航交错的测试。

###### R3　晚到的 PATCH 可能重复计算汇总，产生负数

**严重程度：中｜main 已有机制，本次优先级排序扩大触发范围｜已复现**

违反订单汇总正确性及页面状态一致性要求。第一轮列为待确认，本轮已取得运行证据。

**位置**

- `client/src/stores/orders.ts:106–115、131–134`
- `client/src/components/orders/SummaryCards.vue:16–20`

**复现**

1. 准备 21 张订单，其中 20 张 Pending、1 张 In Progress。
2. 按 Due date 排序，完成第一张 In Progress 订单，延迟 PATCH 响应。
3. 切换 Priority，GET 已包含这次完成结果，该订单被排到第 2 页。
4. PATCH 响应随后返回，自动刷新失败。

实际运行结果：

| 汇总 | 正确值 | 实际值 |
|---|---:|---:|
| Pending | 20 | 20 |
| In Progress | 0 | **−1** |
| Completed | 1 | **2** |

订单已经不在当前页，`applyUpdate()` 使用旧订单状态再次调整服务器已经更新的汇总。

**最小修改**：当汇总已被较新的 GET 替换、当前页又找不到该订单时，不再依据旧订单盲目增减汇总。保留服务器最近一次可信结果，并补充上述交错测试。

###### R4　保留失败导航时，后台成功返回空列表却没有空态

**严重程度：低｜本轮修正引入｜已确认代码路径及 store 状态**

违反 `DESIGN.md` 的空态要求。

**位置**

- `client/src/stores/orders.ts:58–64`
- `client/src/views/OrdersView.vue:161–177`

**复现**：在 In Progress 筛选下完成最后一张订单，同时切换排序失败。随后后台刷新原筛选成功，返回零张订单。

此时 `meta.total` 已经是 0，但由于保留排序错误，模板中的 `!store.error` 不成立，导致空态说明和 Show all orders 按钮一起消失。

**最小修改**：允许已经成功加载的空列表与另一项导航失败提示同时显示。补充筛选结果清空且存在失败导航的测试。

##### 四、其他复核结果

- **评分**：23 天、625 件现为 17 分，29 天、125 件现为 3 分。新增半分及排序测试有效。
- **并发及 Promise**：实际模拟快速切换、旧 GET 未返回、404/409 后刷新、超末页自动回退及保留失败排序后 Retry。最新 GET 返回后，相关等待均能结束，未发现新增 Promise 无法结束的问题。
- **键盘焦点**：`OrdersView.vue:107–115` 能处理仍连接在 DOM 中但移动后丢失焦点的按钮，也保留了用户主动移走的焦点。
- **测试强度**：原有 URL 增加 `sort`，六列变七列，响应对象增加分数，冲突消息更新。原有精确匹配仍在，未发现实质性放宽。新增测试缺少上述四种交错场景。
- **未验证**：本次沙箱内完整测试、构建、GitHub CI、真实读屏软件。未重新操作浏览器，界面判断依据现有截图和日志。

##### 五、大白话说明

分数现在算对了，键盘完成订单后也能继续操作，原来的 Retry 目标丢失问题已经修好。

剩下的问题主要发生在网络出错和改订单同时进行的时候。页面可能已经恢复却还说服务器坏了，也可能明明排序已经不准，却没有提醒用户。最严重的是，实际只有一张订单完成，页面可能显示完成两张、进行中负一张。

**这是最后一轮审查，建议先处理 R1–R3，再由你决定是否进入交付阶段。** 我没有修改任何代码。

</details>

<details>
<summary>Fix prompt, round 3</summary>

The user approved one extra correction round for the four remaining problems and a small phone layout change. All four were reproduced. There is no further review after this, so test each scenario before finishing. The same limits apply: no packages, network, commits or edits to DESIGN.md (already updated for the layout) or files outside the repository, and do not start a reviewer.

Problems 1, 2 and 4 come from using one error string for two different facts. Keep them apart in client/src/stores/orders.ts: (a) a navigation failed: its query and message; (b) the rows on screen may be out of date because a background refresh failed. Keep the state small and remove what becomes unused.

1. First load fails, then New order succeeds and its refresh succeeds: the rows appear but "Server unavailable." and Retry stay. A successful load of the same page, filter and sort as the failed navigation must clear that failure. A failed navigation to a different query must still be kept, as now.

2. Complete is saved slowly, the user changes the sort and that GET fails, then the background refresh fails too. Only the sort error is shown. Both facts must be visible in the one banner, also when they happen in the opposite order (refresh fails first, then a sort fails): the navigation message, then "The list could not be refreshed, so its order and counts may be out of date." There is one Retry button, and it retries the failed navigation if there is one, otherwise it reloads the displayed query. Any successful GET that replaces the rows clears (b). Starting a navigation must not clear (b) before a GET succeeds.

3. Summary counted twice (applyUpdate). 21 orders, 20 Pending and 1 In Progress, sorted by due date; Complete is saved but its response is slow; the user switches to Priority and that GET already includes the change, so the order is now on page 2; then the PATCH response arrives and the refresh fails. The summary becomes In Progress -1 and Completed 2 instead of 0 and 1. When the order is not among the current rows, do not adjust the summary: the refresh that follows brings the right numbers, and if it fails the banner says they may be out of date.

4. With the In Progress filter, completing the last order while a sort change fails, then a background refresh that returns zero orders: the banner stays (correct) but the empty message and "Show all orders" are missing because the template requires no error. Show the empty state whenever the last successful load of the displayed query returned no orders and nothing is loading. When nothing has ever loaded, do not show it.

5. Phones (below 768px): the filter buttons and "Sort by" should wrap as one flow with 8px gaps, so at 375px "Sort by" sits on the same row as Completed. Do it with CSS only (for example max-md:contents on the filter group), keep the labelled group and the DOM order, and change nothing from 768px up.

Tests: one page test for each of 1 to 4, using the sequences above, including both orders in 2 and Reopen as well as Complete; a test that a status change saved while a navigation is still loading, whose shared GET then fails, is reported as a failed navigation and Retry loads that destination. Do not loosen existing assertions; list any that must change with old and new versions and the reason.

Run npm run typecheck, npm run lint, npm test and npm run build; only the six seed tests may fail (ENOMEM in your sandbox). Report files changed, commands with real results, deviations with reasons, and anything you could not verify.

</details>

<details>
<summary>Codex reply, round 3</summary>

##### Result

All four corrections and the phone layout change are implemented. **216 tests passed. Only the six known seed tests failed.**

| Scenario | Result |
|---|---|
| Failed first load followed by successful creation and refresh | Passed. The obsolete error and Retry disappear. |
| Failed navigation and failed background refresh | Passed in both failure orders, for Complete and Reopen. Both messages remain visible with one Retry button. |
| Late PATCH response after priority sorting moves the order off-page | Passed. Summary remains at 0 In Progress and 1 Completed. |
| Empty filtered list alongside a failed sort | Passed. The empty message and Show all orders remain available. |
| Failed GET shared by navigation and a saved status change | Passed. Retry loads the navigation destination. |
| Phone layout | DOM and CSS class assertions passed. The labelled group and control order are preserved. |

The new regression tests reproduced seven failures before the fixes. All nine new test cases now pass.

##### Files changed

- `client/src/stores/orders.ts`
- `client/src/views/OrdersView.vue`
- `client/tests/OrdersPage.test.ts`

Navigation failures and stale-list warnings now have separate state. The unused page state and duplicate Retry navigation flag were removed.

**No existing assertions were changed or loosened.**

##### Verification

Final commands ran from the repository root.

| Command | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 216 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |

Client tests passed **95/95**. Server tests passed **121/127**. All six failures were in `seed.test.ts`, with the known `uv_os_get_passwd returned ENOMEM` sandbox error.

##### Outstanding

- **Visual verification:** The phone layout uses 8px gaps and `max-md:contents` as specified. Actual rendering at 375px and the desktop comparison remain unverified in a browser.
- **Seed verification:** Requires execution outside the sandbox.

No deviations from the brief. No packages installed, network access used, commits made, reviewer started, or changes made to `DESIGN.md` or files outside the repository.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 5 审查和验证记录

2026-12-22。以运行日志开头的 model、reasoning effort 为准。

| 工作 | 工具 | 会话 | 文件 |
|---|---|---|---|
| 实现 | Codex：gpt-6.3-astra，low | [session id] | codex/task-5-prompt.md、task-5-reply.md |
| 修正第 1–3 轮（第 3 轮由用户 2026-12-22 同意加） | 同一会话，gpt-6.3-astra，low | 同上 | codex/task-5-fix-1.md、-2.md、-3.md 和回复 |
| 审查第 1 轮 | 全新 Codex 只读进程：gpt-6.3-astra，high | [session id] | task-5-review-request.md、task-5-review-codex.md |
| 审查第 2 轮 | 全新 Codex 只读进程：gpt-6.3-astra，high | [session id] | task-5-review-2-request.md、task-5-review-2-codex.md |

Claude 审查员额度 2026-12-23 20:00 才恢复，所以两轮都用 Codex，和写代码的是同一型号（方案决定 6，用户已同意）。

##### 问题和处理
| 编号 | 问题 | 谁发现 | 处理 |
|---|---|---|---|
| A1 | 10 个旧测试的完整断言没算新栏位 | 实测 | 修正 1：补具体数值，没有放宽 |
| A2 | 1024、768 宽时说明文字挤成 3–4 行 | 实测 | 修正 1 |
| F1 | 半分取整有浮点误差，32 万组里 68 组少 1 分，会排错 | 审查 1 | 修正 2；复核 0 组错 |
| F2 | 改状态晚返回时，失败的排序不再是 Retry 的目标 | 审查 1 | 修正 2，浏览器复现后通过 |
| F3 | 保存成功但刷新失败，排位过期而提示笼统 | 审查 1 | 修正 2：新提示 |
| F4 | 1280px 断点没写进 DESIGN.md；窄屏首屏变矮 | 审查 1 | 断点已写；用户选择排紧，手机上 Sort by 和 Completed 同一行（修正 3） |
| A3 | 键盘 Complete 后行在同页移动，焦点丢失 | 审查 1 待确认，实测属实 | 修正 2 |
| A4 | 手机快速连点两下 | 审查 1 待确认 | 模拟触屏 6 种都只改一张，不用修 |
| R1 | 首次加载失败后新建成功，错误条不消失 | 审查 2、实测 | 修正 3，浏览器复现后通过 |
| R2 | 排序失败和保存后刷新失败同时发生，没有“可能过期”的警告 | 审查 2 | 修正 3，浏览器复现后通过 |
| R3 | 改状态晚返回、订单已换页、刷新又失败时，汇总重复加减，可能出现 -1（main 原有机制） | 审查 2 | 修正 3，浏览器复现后通过 |
| R4 | 有失败提示时，空列表没有说明文字 | 审查 2 | 修正 3，浏览器复现后通过 |

##### 第 2 轮修正后的检查
- typecheck、lint、test、build 退出码 0；前端 86 个、后端 127 个测试通过：evidence/task-5-test.log。
- 分数和独立整数算法对照 320,032 组，0 组错：evidence/task-5-rounding.log。
- 浏览器（无头 Chrome，5,000 张和小型两个临时数据库）：a、b、c、d 四组 51 项 0 失败；e 组 1 项失败，就是 R1。日志 evidence/task-5-browser-*.log，截图 screenshots/task-5-round-1/、round-2/。
- 速度：5,000 张，两种排序的第一页和最后一页，每次都低于 200 ms（见 a 组日志）。
- 故意改坏（临时副本）：第 1 版 20 处抓到 18 处，漏的 2 处在修正 2 补了测试；修正 2 后再改 12 处，10 处抓到，1 处改法算出来完全一样（不算漏），1 处漏掉：翻页途中改状态的归类。
- 测试准备问题：Vite 不允许同一项目同时开两个开发服务，改为一次一个。

##### 第 3 轮修正后的检查（最终版）
- typecheck、lint、test、build 退出码 0；前端 95 个、后端 127 个，共 222 个测试通过。
- 浏览器 a–f 六组 62 项 0 失败，控制台无错误；R1 在 e 组，R2–R4 和手机排版在 f 组。截图 screenshots/task-5-round-3/。
- 故意改坏 8 处（失败状态、过期提示、汇总、空列表、翻页途中改状态），全部抓到。
- 没有第三轮审查（用户已同意），由 Claude 主会话看代码并实测。
- Q1–Q11 通过；Q12 本机部分通过，GitHub 检查等开 PR。

##### 没验证
真实读屏软件、真实手机、Safari、Firefox；GitHub 检查要开 PR 后才有。

</details>
