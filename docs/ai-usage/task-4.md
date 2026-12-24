# Task 4: orders page

2026-12-22. Plan: Claude Code (Claude Opus 5.6). Code: Codex (gpt-6.3-astra, medium). Reviews: two new read-only Codex processes (gpt-6.3-astra, high).

**Prompts**

> 同意 merge

*Translation: Agreed, merge.*

> 同意，开始

*Translation: Agreed, start.*

I made the later choices in question boxes: fix all six remaining problems, change the backend so that an old page cannot reopen an order that someone else completed, and show the message at the bottom on phones.

**Output.** The order list, filter, paging, New order form and status buttons, the `expectedStatus` check in the API, and tests (67 client and 106 server in total).

**How it was used**

- The Claude reviewer ran out of quota before it finished. The reviews were done by Codex instead, in new read-only processes. This is the same model that wrote the code, so it is a weaker check than a different model.
- Both reviews asked for changes. The most important finding: a manager with an old page could reopen an order that someone else had just completed. The API now refuses this with a 409 error.
- Claude made two mistakes here. The plan said there were five status changes when there are four, and its design for the message pushed the table down. Both were corrected.
- The last round of fixes was checked by Claude with 81 browser checks, not by a third review.

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

The user approved this plan on 2026-12-22. Implement it now without asking for approval again. The Claude session that sent this brief owns the task record, the independent review, commits and pull requests: do not start a reviewer and do not edit files outside this repository.

You are implementing Task 4 (the orders page) of a production order dashboard. Read README.md, DESIGN.md, everything in client/, and server/src/routes, services and domain first, and follow the existing style. Do not install packages, use the network, commit, push, edit DESIGN.md or change anything in server/.

Goal: on /orders a production manager can list, filter, page through and create orders, and change their status, on desktop, on a phone and with the keyboard only. Priority score, sorting, sign-in, search, editing and deleting are out of scope: do not build them.

Design: DESIGN.md is binding. Use only its tokens. If you need a value that is not there, stop and report it.

State (client/src/stores/orders.ts, Pinia setup store):
- Holds the orders, meta, summary, status filter, page, loading and error. Page size is 20. One GET /api/orders request supplies the table and the summary.
- Only the latest list request may update the state; ignore older responses. Do not use AbortSignal.
- Changing the filter goes to page 1. If the requested page is past the last page and there are results, load the last page.
- Keep the current rows on screen while reloading; show skeleton rows only when there is nothing to show yet.
- create(input) and changeStatus(order, status) call the API, then reload the list. After a successful change, apply the returned order to its row before reloading, so a failed reload does not show the old status. A 404 or 409 from changeStatus also reloads the list, and the server message stays visible.
- Status changes are tracked per order: a second click for the same order sends nothing while the first is running; other orders stay usable.

Components in client/src/components/orders/:
- SummaryCards: move the existing cards here without changing how they look or behave.
- StatusFilter: a labelled group of buttons All, Pending, In Progress, Completed with aria-pressed.
- OrderTable: one &lt;table> with a caption or accessible name. Columns: Order ID, Product name, Quantity, Status, Due date, Update status. Below 768px each row becomes a card through CSS, with product name and quantity on top and status and due date below; add explicit ARIA table roles so the table semantics survive the display change, and visible labels where the header is hidden. Overdue orders show the date in error-700 with the word "Overdue". Long names without spaces must wrap.
- StatusActions: one outline button per allowedStatuses entry from the API. Labels: to In Progress from Pending "Start", to In Progress from Completed "Reopen", to Completed "Complete", to Pending "Back to pending". The accessible name includes the order ID. Never hard-code which transitions are allowed.
- PaginationBar: a nav labelled "Orders pages" with Previous, "Page 2 of 250, 5,000 orders" and Next. Use aria-disabled at the ends so focus is kept.
- OrderFormDialog: title "New order", fields Product name (text), Quantity (type="number") and Due date (type="date", min = today), Cancel and Create order. Use a form with novalidate and our own messages.

Shared UI:
- UiDialog: outside the drawer mode use the dialog width token from DESIGN.md, at least 16px margin on every side and scrolling inside when the content is tall. Add an option that stops a click outside from closing it; the order form uses it. Drawer behaviour must not change.
- UiNotice: success and error variants as in DESIGN.md, with a Close button. It stays until it is closed or the next action starts. Success is announced politely, errors assertively. The live region must already exist before its text changes.

Formatting (client/src/lib/order-format.ts): order ID as PO- plus the number padded to at least 5 digits; quantities and counts with en-US separators; dates like 23 Dec 2026, formatted in UTC so that YYYY-MM-DD never shifts by a day.

Validation (client/src/lib/order-validation.ts) mirrors server/src/routes/order-schemas.ts: product name trimmed, 1 to 120 characters counted by code point, no control characters; quantity a whole number from 1 to 1,000,000; due date a real date, today or later in the browser's local calendar. The server stays the final authority.

Create flow:
- Show each error next to its field, linked with aria-describedby and aria-invalid, and move focus to the first invalid field. Server field errors are shown the same way. An error without fields is shown inside the dialog.
- While saving, show "Creating...", ignore repeated submits and do not let the dialog close.
- If the result is unknown (network failure, a 5xx response or an unreadable response), keep the input and say that the order may already have been saved, so check the list before trying again. Reload the list behind the dialog.
- On success close the dialog, clear the form, return focus to New order, reload the list and show a notice with the order ID and product name. Closing without saving keeps the input for the next opening.

Focus and announcements:
- After a status change, focus the first action button of the same order if it is still listed, otherwise the order list heading (tabindex="-1"). If the change failed, focus stays on or returns to the button. Show a notice such as "PO-00042 moved to In Progress."
- After a page change, focus the order list heading and scroll it into view. After a filter change, focus stays on the filter button.
- Do not move focus on the first load, and do not steal it if the user has already moved elsewhere while the request was running.

States: loading, error with Retry (keep the existing Retry focus behaviour), no orders at all (one line and a New order button), no orders for the filter (one line and a "Show all orders" button), normal.

README.md: add a short "Using the dashboard" section, and replace the outdated sentence "This first commit contains the project structure only." and the rest of that status note with an accurate one. Change nothing else.

Tests in client/tests (Vitest, jsdom, stub fetch, no network). Test behaviour through the page, not internals:
- the list renders all columns, the overdue text and the formatted values
- filter and paging requests, filter resets the page, an older slow response does not replace a newer one, falling back to the last page
- validation boundaries for all three fields, server field errors, focus on the first invalid field
- create success, double submit sends one request, unknown result message, input kept after closing
- every status label, double click sends one request, 409 and 404 messages with a reload, summary update, focus after success when the order stays and when it leaves the list
- the empty, filtered-empty, loading and error states
- existing tests keep passing. Do not weaken assertions; if one must change because the page changed, list the old and new versions with the reason.

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build from the repository root. The six server seed tests may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. You cannot open a browser; Claude will check the pages. Report files changed, exact commands with real results, any deviation from this brief with the reason, any design value DESIGN.md lacks, and anything you could not verify.

</details>

<details>
<summary>Codex reply</summary>

##### Result

Implemented Task 4 on `/orders`, including filtering, pagination, order creation, status changes, responsive table cards, validation, notices, and keyboard focus handling.

Updated README.md as requested. No missing design tokens were needed. The existing changes to DESIGN.md were left untouched.

##### Verification

| Root command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 40 client tests passed. 95 server tests passed, 6 seed tests failed with `tsx` ENOMEM |
| `npm run build` | Passed |
| `git diff --check -- client README.md` | Passed |

No workaround was attempted for the seed failures.

##### Files changed

- `README.md`
- `client/src/views/OrdersView.vue`
- `client/src/stores/orders.ts`
- `client/src/lib/order-format.ts`, `order-validation.ts`
- `client/src/components/orders/` — all six requested components plus `StatusActions.vue`
- `client/src/components/ui/UiDialog.vue`, `UiNotice.vue`
- `client/src/styles/main.css`
- `client/tests/OrdersPage.test.ts`, `OrdersView.test.ts`, `navigation.test.ts`

Existing tests were adjusted without weakening assertions.

| Previous | Updated | Reason |
|---|---|---|
| `/api/orders?pageSize=1` | `/api/orders?page=1&pageSize=20` | The page now requests 20 rows and the summary together. |
| `view.get('button')` | `view.get('[role=alert] button')` | New order now precedes Retry. |
| Mount without Pinia | Mount with `createPinia()` | The page now uses the requested store. |

##### Outstanding

- **Visual verification pending.** Claude will check desktop and phone layouts, scrolling, and real-browser keyboard interaction.
- **Six seed tests remain unverified** outside the sandbox.
- Independent review, task records, commits and PRs remain with Claude.

No server source changes, package installations, network access, commits or pushes.

The orders page is implemented and its automated client checks pass. The remaining work is browser acceptance and the sandbox-external seed test check.

</details>

<details>
<summary>Review request, round 1 (Chinese)</summary>

**English translation**

You are an independent reviewer and took no part in this change. Review task 4 of a job application project (Production Order Dashboard): the orders page. Medium size, round 1. Read only: do not change any file, commit, push, use the network or start other agents, and do not read .env or any key.

Material
- Repository: [repository], branch feat/orders-page. Nothing is committed. The baseline is main (c166365). Use git diff and git status to see every change, and read new untracked files directly.
- User requirements and the task: [task records]/requirements.md
- The plan the user approved (goal, out of scope, 7 decisions, acceptance criteria P1–P15, instructions to the implementer): task-4-plan.md in the same folder. The user's words were “Agreed, start”.
- Design file: DESIGN.md in the repository root (approved by the user, binding). Checklist for incremental changes: [local path]
- Screenshots: a few are attached. The full set is in screenshots/task-4-round-1/, and the state before the change is in screenshots/task-3-round-2/. The mockup is #b in mockups/index.html.
- Do not read codex/ and task.md in the same folder.

How to review
1. Start from what the user does and check P1–P14 and the 7 decisions. For each, write pass / fail / not verified, with evidence.
2. If the sandbox allows it, run npm run typecheck, npm run lint and npm test yourself. If something cannot run, say so and why. Do not work around it. The 6 seed tests may fail in the sandbox with ENOMEM, which is unrelated to this change.
3. Look closely at: request races (list, status change and create at the same time), late responses, changing filter or page during a status change, whether the page and the filter buttons agree after a failure, repeated submission, 409/404/no connection/5xx, where focus goes, screen reader messages, dates and time zones, whether client and server validation agree, XSS, use of DESIGN.md variables only, and table semantics in the phone cards.
4. Check whether the tests really cover the key behaviour, and list key behaviour without test protection.

Report only problems that affect correctness, requirements, data, security or use. Skip style and optional improvements. For each problem write: the requirement it breaks, file and line, how to reproduce it, the consequence, severity, the smallest change, and whether this change introduced it. List uncertain points as “to be confirmed”. If there are no problems, say so.

Begin the conclusion with your tool and model, the material you read, the commands you ran and their results. Then write pass / changes needed / not enough evidence, and finish with a few plain sentences. Your final reply is the full review report, written in Chinese.

**Original**

你是独立审查者，没有参与这次改动。审查一个求职笔试项目（Production Order Dashboard）的任务 4：订单页面。中等大小，第 1 轮。只读：不改任何文件，不提交、不推送、不联网、不启动其他 agent，不读取 .env 或任何密钥。

材料
- 仓库：[repository]，分支 feat/orders-page，改动都没提交，基线是 main（c166365）。用 git diff 和 git status 看全部改动，未跟踪的新文件直接读。
- 用户要求和题目：[task records]/requirements.md
- 用户已批准的方案（目标、不做、7 个决定、完成标准 P1–P15、给实现者的指令）：同目录 task-4-plan.md。用户原话是“同意，开始”。
- 设计文件：仓库根 DESIGN.md（用户批准，有约束力）。增量改动清单：[local path]
- 截图：随本消息附上几张；完整一套在同目录 screenshots/task-4-round-1/，改前在 screenshots/task-3-round-2/。效果图 mockups/index.html 的 #b。
- 不要读同目录的 codex/ 和 task.md。

怎么审
1. 从用户操作出发核对 P1–P14 和 7 个决定，逐条写 通过 / 不通过 / 未验证 和证据。
2. 沙箱允许的话自己跑 npm run typecheck、npm run lint、npm test；跑不了就写跑不了和原因，不要绕过。seed 的 6 个测试在沙箱里可能因 ENOMEM 失败，与本次改动无关。
3. 重点看：请求竞态（列表、改状态、新增同时进行时）、旧响应、改状态期间切换筛选或翻页、失败后画面和筛选按钮是否一致、重复提交、409/404/断网/5xx、焦点去向、读屏提示、日期和时区、前后端校验是否一致、XSS、只用 DESIGN.md 变量、手机卡片的表格语义。
4. 看测试有没有真的覆盖关键行为，列出没有测试保护的关键行为。

只报影响正确性、需求、数据、安全或用户使用的问题，跳过风格和顺手优化。每个问题写：违反哪条要求、文件和行号、怎么复现、后果、严重程度、最小修改范围、是不是这次引入的。把握不高的列为“待确认”。没有问题就说没有。

结论开头写你的工具和型号、看了哪些材料、实际跑了哪些命令和结果，然后写：通过 / 需要修改 / 证据不足，最后用几句大白话总结。你的最终回复就是审查报告全文，用中文写。

</details>

<details>
<summary>Codex review, round 1 (Chinese)</summary>

#### 任务 4 订单页面独立审查报告

**审查工具与型号**　OpenAI Codex，GPT-6  
**审查轮次**　第 1 轮，中等任务，独立只读审查  
**审查分支**　`feat/orders-page`，HEAD 与 `main` 均为 `c166365`

##### 一、审查范围与实际验证

已阅读以下材料。

- 项目事实卡、`requirements.md`、用户批准的 `task-4-plan.md`，包括给实现者的完整指令。
- `DESIGN.md`、效果图 `mockups/index.html` 的 B 方案、`incremental-change.md`、独立审查及安全核对清单。
- 全部 7 个已跟踪改动文件、11 个未跟踪新文件，以及相关路由、共享组件、API 客户端、后端校验、状态转换、数据库更新和测试代码。
- 任务 4 的全部 20 张截图，以及任务 3 的桌面、手机主页面截图。

###### 实际运行结果

| 命令 | 结果 |
|---|---|
| `git --no-optional-locks status -sb -uall` | 确认分支及全部 18 个改动文件 |
| `git rev-parse --short main`、`git rev-parse --short HEAD` | 均为 `c166365` |
| `git diff main`、`git diff --stat main` | 已检查全部已跟踪改动 |
| `git diff --check main` | 通过 |
| `node -v` | `v24.14.0` |
| `npm run typecheck` | **通过**，退出码 0 |
| `npm run lint` | **通过**，退出码 0 |
| `npm test` | **未通过**，退出码 1 |

`npm test` 的具体情况如下。

- 前端 Vitest 加载配置时，需要写入 `client/node_modules/.vite-temp/`，被只读沙箱以 `EPERM` 拒绝，未执行前端测试。
- 后端 101 项测试，94 项通过、7 项失败。其中 6 项属于 seed，1 项属于数据库重新打开测试。均在创建临时目录时遇到 `EPERM`。
- 本次实际错误是 `EPERM`，没有观察到预期中的 `ENOMEM`。没有证据表明这 7 项失败由订单页面改动造成。

未运行会写入构建产物的 `npm run build`。未联网、未启动浏览器或其他 agent、未读取 `.env` 或密钥、未修改文件、未提交或推送。

---

##### 二、审查结论

#### 需要修改

发现 **5 个需要处理的问题**，其中高严重程度 2 个、中严重程度 3 个。另有 2 项需要确认。

最重要的三个问题如下。

1. 筛选失败后，页面显示的订单与选中的筛选条件不一致。现有截图已经证明这个问题。
2. 用户根据旧页面操作，有可能把别人刚完成的订单重新打开。现有接口不能完整保证用户批准的并发保护要求。
3. 改状态与翻页、新增并发时，较早操作的响应可能覆盖较新操作的提示，或造成键盘焦点丢失。

正常操作路径的实现整体符合方案。组件划分、Pinia、表单校验、日期格式、移动端表格结构和现有设计变量的使用没有发现明显方向性问题。

---

##### 三、需要修改的问题

以下位置均相对于仓库根目录。除截图直接证明的问题外，复现步骤根据实际代码执行路径推导，本轮没有自行操作浏览器复现。

###### R1　筛选失败后，筛选按钮、列表和分页不一致

**严重程度：高｜本次引入：是**

**违反要求**　P2、P8、P12，增量改动清单的状态同步要求。

**位置**

- `client/src/stores/orders.ts:22–49`
- `client/src/views/OrdersView.vue:41–44、94–110`
- `client/src/components/orders/PaginationBar.vue:11–18`

**复现方法**

1. 在 All 下加载正常列表。
2. 让下一次 GET 请求失败。
3. 点击 Completed。
4. 查看选中的按钮、订单状态和分页。

**直接证据**

`desktop-1440-list-error.png` 已经显示这一情况。Completed 处于选中状态，列表里仍然包含 Pending 和 In Progress，Start、Complete 等按钮仍然可操作。

**原因**

`setFilter()` 在请求成功之前就修改了 `filter.value`。`load()` 同样提前修改 `page.value`。请求失败后，只设置错误信息，原来的订单、汇总和 `meta` 继续保留。

因此页面同时使用了新筛选条件和旧查询结果。

还有一个相关场景。在 Pending 筛选下点击 Start，PATCH 成功后直接更新行数据，随后的 GET 失败，就会看到 In Progress 订单留在 Pending 列表里。

**后果**

生产经理可能根据错误的筛选结果判断订单情况。继续翻页时，旧分页信息还会与新筛选条件组合，造成进一步混乱。

**最小修改范围**

在 `stores/orders.ts` 区分正在请求的查询条件与当前成功显示的查询条件。最新请求成功后，一起更新筛选、页码、列表和分页信息。

失败时保留上一次成功画面的对应条件，同时保留 Retry 所需的目标查询。PATCH 已成功但刷新失败时，明确处理已经不符合当前筛选的行。

补充筛选失败、翻页失败、状态修改成功后刷新失败的页面测试。

---

###### R2　旧页面可能覆盖别人已经完成的订单

**严重程度：高｜本次引入：部分，根因是已有接口限制**

**违反要求**　用户决定 4，P7 的并发保护目标。

**位置**

- `client/src/stores/orders.ts:62–72`
- `client/src/api/orders.ts:42–47`
- `server/src/routes/order-schemas.ts:20`
- `server/src/services/order-service.ts:30–38`
- `server/src/repositories/order-repository.ts:28–31、67–69`

**复现方法**

1. 用户甲和用户乙同时打开同一张 Pending 订单。
2. 用户甲点击 Start，再点击 Complete，把订单改成 Completed。
3. 用户乙没有刷新，仍看见 Pending 和 Start。
4. 用户乙点击 Start。

实际请求只携带目标状态。

```json
{ "status": "In Progress" }
```

后端读取数据库，发现订单现在是 Completed。而现有业务规则允许 Completed → In Progress，因此请求可以成功。

用户乙原本想开始生产，实际上重新打开了已经完成的订单。

**原因**

后端已有的条件更新能检测服务端读取订单与写入订单之间的竞争。它不知道用户打开页面时看到的状态或版本。

当前页面遇到 409 会刷新，这部分实现正确。但上述例子根本不会产生 409。

**后果**

别人已经完成的生产记录可能被无意重新打开，影响生产进度和汇总数据。

**最小修改范围**

PATCH 携带用户操作时看到的原状态，或使用可靠的订单版本。服务端在更新时检查这个前置条件，不一致时返回 409，页面沿用当前刷新机制。

**范围说明**

这个修正涉及后端，与任务 4 已批准的“不改后端”存在冲突。建议由用户明确选择扩大本次范围，或将这项限制列为已知风险并安排后续处理。

单纯在 PATCH 前增加一次 GET，仍然存在竞争窗口，无法完整满足决定 4。

---

###### R3　较早的状态修改响应会覆盖后续操作的提示

**严重程度：中｜本次引入：是**

**违反要求**　用户决定 2、3，P5、P7、P10，以及 DESIGN.md 对 Notice 生命周期的规定。

**位置**

- `client/src/views/OrdersView.vue:20–24、41–44、54–76`
- `client/src/stores/orders.ts:51–76`
- `client/src/components/orders/OrderFormDialog.vue:27–30、43–47`

**复现方法**

1. 点击订单 A 的 Start，延迟其 PATCH 响应。
2. 在等待期间打开 New order，成功新增订单 B。
3. 页面显示订单 B 的编号和产品名。
4. 让订单 A 的 PATCH 和后续 GET 返回。

订单 A 的通知会覆盖订单 B 的新增成功提示。

同样的问题也可以发生在连续修改两张订单、改状态期间切换筛选或翻页时。

**原因**

列表请求使用了 `latest` 序号，可以忽略旧 GET 响应。页面提示没有相同的操作顺序保护。

每一个 `change()` 完成后都会直接写入同一个 `notice.value`。

**后果**

用户可能看不到最新新增订单的编号，或者在完成另一项操作后，突然看到之前的成功或失败消息。读屏软件也可能播报与当前操作无关的结果。

**最小修改范围**

在 `OrdersView.vue` 管理用户操作顺序，区分当前操作提示与较早操作的返回结果。较早成功结果不应覆盖新操作的重要提示。并发失败信息仍应确保用户能获知，并标明对应订单。

增加 PATCH 与 POST、两次不同订单 PATCH 交错返回的测试。

---

###### R4　状态修改与翻页同时进行时，翻页后的焦点恢复可能失效

**严重程度：中｜本次引入：是**

**违反要求**　P10，批准方案中翻页后聚焦 Orders 标题并滚动到该位置的要求。

**位置**

- `client/src/views/OrdersView.vue:54–62、65–81`
- `client/src/stores/orders.ts:22–30、62–72`

**复现方法**

1. 在第 1 页修改一张订单的状态，暂时延迟 PATCH。
2. 使用键盘移动到 Next 并翻页，延迟第 2 页 GET。
3. 先让 PATCH 完成。
4. PATCH 会调用 `load()`，再次请求第 2 页。
5. 两个 GET 依次返回。

**代码执行结果**

最初由 Next 触发的 GET 已经失去最新请求资格，`load()` 返回 `false`，因此 `page()` 不会执行聚焦标题和滚动。

第二次 GET 虽然成功显示第 2 页，却属于状态修改流程。由于用户已经把焦点移到 Next，状态修改流程也不会恢复到标题。

此外，当 PATCH 成功后马上替换原操作按钮，而后续 GET 一直没有完成时，原按钮已经离开 DOM，焦点可能暂时落回 `body`。

**后果**

键盘用户可能仍然停留在页面底部，需要逆向寻找新一页订单。慢网络下还可能暂时失去可辨认的焦点位置。

**最小修改范围**

将翻页后的焦点恢复绑定到对应页面最终成功显示的事件，不依赖某一次 GET 是否恰好是最后返回的请求。

原按钮消失时及时提供合理焦点，并继续保留用户主动移走焦点时不抢回的保护。

增加上述交错请求的焦点测试。

---

###### R5　筛选和翻页结果缺少读屏播报机制

**严重程度：中｜本次引入：是**

**违反要求**　P10，题目的基本无障碍要求。

**位置**

- `client/src/views/OrdersView.vue:41–62、102–125`
- `client/src/components/orders/PaginationBar.vue:11–18`
- `client/src/components/ui/UiNotice.vue:13–16`

**复现方法**

1. 使用键盘选择 Completed。
2. 等待订单加载完成。
3. 再选择一个没有结果的筛选条件。
4. 使用 Next 翻页。

**原因**

新增和状态修改都有预先存在的 `aria-live` 区域，这部分符合方案。

但筛选和翻页只更新普通 DOM 内容、`aria-busy` 和按钮选中状态。订单数量、当前页、筛选没有结果等信息没有对应的动态播报区域。

筛选后焦点按要求停留在筛选按钮，用户无法依靠焦点变化得知下面出现了什么结果。

**后果**

读屏用户能知道自己选择了 Completed，却不一定能知道加载已经结束、找到多少张订单，或者没有符合条件的订单。

**最小修改范围**

在 `OrdersView.vue` 添加预先存在的简短结果播报区域，例如 `role="status"`。在最新查询成功后播报筛选、页码、结果数量或空态。

保留现有的成功及错误通知，避免整张表重复朗读。

实际读屏效果仍需使用读屏软件验证。

---

##### 四、待确认事项

###### C1　P6 要求的 5 种状态修改与实际业务规则不一致

**严重程度：中｜本次引入：否，属于完成标准与已有业务规则不一致**

**位置**

- `server/src/domain/order-status.ts:3–7`
- `server/tests/orders.test.ts:41–59`
- `client/src/components/orders/StatusActions.vue:9–24`

实际只有以下 4 条合法转换。

| 原状态 | 按钮 | 目标状态 |
|---|---|---|
| Pending | Start | In Progress |
| In Progress | Back to pending | Pending |
| In Progress | Complete | Completed |
| Completed | Reopen | In Progress |

页面按照 `allowedStatuses` 渲染，符合方案正文，也没有擅自增加转换规则。

**待确认**　P6 的“5 种”是否为笔误。建议确认后将完成标准改为 4 种，除非确实需要新的业务转换。

###### C2　顶部固定提示是否遮挡键盘焦点

**严重程度：中｜本次引入：是**

**位置**

- `client/src/components/ui/UiNotice.vue:9–17`
- `client/src/views/OrdersView.vue:78–81`

`mobile-375-notice-scrolled.png` 显示，固定提示已经覆盖了上一张卡片的部分内容。当前代码没有为被聚焦的订单操作按钮或标题预留顶部滚动距离。

需要在手机窄屏、长产品名提示及键盘反向移动焦点时验证，确认按钮是否可能完全落在提示后面。

如果能够复现，最小处理范围是为对应焦点目标增加适当的滚动避让距离，或在恢复焦点时检查被提示遮挡的情况。

现有截图不足以认定焦点已经被完全遮挡，因此列为待确认。

---

##### 五、P1–P14 逐条核对

判断依据包括代码、现有截图和测试内容。表中“通过”表示已有证据支持该项实现，不代表本轮成功执行了全部前端自动测试。

| 标准 | 结论 | 证据 |
|---|---|---|
| P1 列表五栏、数据、逾期 | **通过** | `OrderTable.vue:15–51`，桌面与手机列表截图。五个业务字段齐全，另有操作栏，逾期有文字。 |
| P2 筛选、分页、快速操作 | **不通过** | `orders.ts:22–49` 有旧 GET 保护，正常筛选重置第 1 页。但失败后条件与列表不一致，见 R1。 |
| P3 前端校验及边界 | **通过** | `order-validation.ts:5–28` 对照后端 `order-schemas.ts:22–32`，产品名按码点计数，整数和日期范围正确。表单错误及最大值截图支持。 |
| P4 后端栏位错误和焦点 | **通过** | `OrderFormDialog.vue:49–62、73–80`，按表单顺序定位第一个错误，使用 `aria-invalid` 和 `aria-describedby`。对应测试在 `OrdersPage.test.ts:216–229`。 |
| P5 新增成功、刷新、防重复 | **不通过** | 普通路径和保存锁正确，`desktop-1440-created.png` 显示编号、产品名与新汇总。但并发时新增提示会被旧操作覆盖，见 R3。 |
| P6 状态修改、汇总、防重复 | **未验证** | 现有 4 种合法操作均有对应按钮和按订单锁定机制。第 5 种没有业务定义，见 C1。 |
| P7 冲突、404、断网 | **不通过** | 已收到的 409/404 会刷新并显示原因，断网有错误处理。但无法阻止部分真实旧状态覆盖，见 R2。 |
| P8 加载、重试、两种空态 | **通过** | `OrdersView.vue:93–125`，loading、list-error、empty、filter-empty 四类截图齐全。错误后的筛选一致性另计 R1。 |
| P9 最后一张离开后的回页 | **通过** | `orders.ts:28–30` 在仍有数据且页码超出范围时请求最后一页。`OrdersPage.test.ts:99–110` 有对应回退测试。 |
| P10 键盘焦点、读屏 | **不通过** | 一般路径已有焦点恢复和操作播报。并发翻页和查询结果播报存在缺口，见 R4、R5。 |
| P11 四档宽度和长产品名 | **通过** | 已查看 1440、1024、768、375 宽列表及手机卡片截图。长名称换行，未见横向溢出或列重叠。没有自行测量 DOM 滚动宽度。 |
| P12 设计变量及增量清单 | **不通过** | 颜色、字号、间距和新对话框尺寸符合设计文件，但状态同步不通过，部分增量验收证据不足，见下节。 |
| P13 前端测试覆盖 P1–P9 | **不通过** | 已有不少有效测试，但状态转换、失败筛选、并发请求、断网及真实汇总更新等关键场景缺失。 |
| P14 类型、lint、测试、构建、CI | **未验证** | 类型检查和 lint 通过。测试受沙箱限制，构建及 GitHub CI 未验证。 |

---

##### 六、用户批准的 7 个决定

| 决定 | 结论 | 证据 |
|---|---|---|
| 1. 筛选使用按钮 | **通过** | `StatusFilter.vue:11–20` 使用带名称的按钮组、`aria-pressed` 和批准的选中色。 |
| 2. 新增成功提示编号和产品名 | **不通过** | `OrdersView.vue:22–24` 正常展示正确，但会被更早的异步操作覆盖，见 R3。 |
| 3. 改状态不确认，重读列表和汇总，说明去向 | **通过** | `orders.ts:62–76`、`OrdersView.vue:65–81`，正常流程一致。失败刷新和并发提示问题见 R1、R3。 |
| 4. 别人先改时不覆盖 | **不通过** | 409 处理已实现，但现有 PATCH 缺少用户所见状态或版本，见 R2。 |
| 5. 表单防误关，关闭后保存草稿 | **通过** | `OrderFormDialog.vue:27–47、67–85`，`UiDialog.vue:16–24`。只有成功后清空草稿，保存过程中拒绝关闭。 |
| 6. 新增断网时提醒可能已经保存 | **通过** | `orders.ts:7–9、51–59`，`OrderFormDialog.vue:49–55`。断网、5xx、不可读响应统一处理，保留输入并刷新后台列表。 |
| 7. 浏览器日期先检查，工厂日期最终决定 | **通过** | `order-validation.ts:5–7、21–27`，`server/src/index.ts`、`config.ts`、`routes/orders.ts:12–15`。已追踪实际入口，服务端默认吉隆坡时区。 |

---

##### 七、设计与增量改动清单

###### 设计基线

`DESIGN.md` 的差异包含批准过的对话框尺寸、筛选按钮、Notice、阴影适用范围及参考代码位置。

对照 B 方案及用户批准的任务 4 范围，没有发现新增未经批准的颜色、字号或间距档位。未提前加入优先级、登录、排序等后续功能。

虽然给实现者的指令写明不要编辑 `DESIGN.md`，但用户批准方案本身明确要求补充这些内容。现有 diff 无法证明由谁编辑，文件内容符合批准范围，不列为产品缺陷。

###### 增量清单逐项核对

| 检查项 | 结论 | 证据 |
|---|---|---|
| 设计基线 | 通过 | 事实卡、DESIGN.md、B 方案可以对应。 |
| 改前截图 | 未验证 | 有 1440×900 和 375×812 主页面截图，缺少清单指定的 390×844 对照。 |
| 沿用尺度 | 通过 | `main.css` 与 DESIGN.md 对应，新增 480px 对话框变量。 |
| 主工作区占屏 | 通过 | 1440 主列表从约 y=289 开始，占首屏约 68%。375 从约 y=397 开始，占约 51%。 |
| 新控件状态 | 通过 | 正常、选中、焦点、保存中、禁用和错误均有代码或截图依据；悬停沿用 `UiButton`。 |
| 尺度 | 通过 | 使用现有主题字号、间距、圆角和颜色。对话框最大高度由主题间距计算。 |
| 按钮层级 | 通过 | 主操作使用蓝色，筛选和状态操作使用 outline，关闭使用 ghost。 |
| 窄屏 | 通过 | 375 宽列表、卡片、表单、短屏表单截图未见横向破版。固定通知遮挡焦点待确认。 |
| 空态和长内容 | 通过 | 已查看无数据、筛选空态、长无空格名称和大量订单截图。长中文名称未单独实测。 |
| 可改性 | 通过 | 样式在对应 Vue 组件和主题变量中维护。 |
| 范围 | 通过 | 未改后端或依赖，README 修改限于批准内容，抽屉模式保留。 |
| 状态同步 | **不通过** | Completed 选中时仍然显示其他状态订单，见 R1。 |
| 可恢复 | 通过 | 表单取消后保留输入，状态有相应返回操作。跨用户覆盖风险另见 R2。 |
| 空态安静 | 通过 | 没有订单时隐藏表格与分页，提供新增入口，筛选空态提供 Show all orders。 |
| 标签说清 | 通过 | 字段标签、筛选组、分页导航、表格名称和操作按钮编号齐全。 |
| 改前改后同数据对照 | 未验证 | 改前为 5,000 张，改后主列表为 5,004 张，无法严格按同一批数据比较。 |
| 操作后的状态截图 | 通过 | 有新增、保存中、错误、冲突、筛选、空态、通知等截图。 |
| 新增尺度和组件写回设计文件 | 通过 | DESIGN.md 与本次主组件和主题变量一致。 |

###### 手机表格语义

**代码核对通过，真实读屏体验未验证。**

`OrderTable.vue:15–51` 使用单一表格结构，显式保留 `table`、`rowgroup`、`row`、`columnheader` 和 `cell` 角色。

手机模式使用 `sr-only` 保留表头，用 CSS Grid 排列卡片，并在各单元格显示可见标签。没有发现移动端重复渲染两套订单或完全丢失表头的情况。

仍需要真实读屏软件检查表头和卡片标签是否重复播报。

---

##### 八、专项核对

| 关注点 | 审查结果 |
|---|---|
| 旧 GET 响应 | `latest` 同时保护成功、失败和 loading 状态，旧 GET 不会直接覆盖新结果。 |
| 改状态期间筛选或翻页 | 请求使用当前筛选和页码，方向正确。失败一致性、提示和焦点存在 R1、R3、R4。 |
| 两张订单同时修改 | `changing` 是按订单 ID 管理的集合，同一张锁定，其他订单仍可操作。跨订单提示存在 R3。 |
| 新增与状态修改交错 | 两者都会重新读取列表。提示没有统一顺序保护。 |
| 重复新增 | `saving` 在异步调用前同步设置，重复提交有保护。 |
| 重复改状态 | 页面与 store 均检查 `changing`，同一请求运行期间有重复保护。 |
| 409、404 | 会读取最新列表并保留服务端错误消息。不能解决 R2 所述未触发 409 的情况。 |
| PATCH 断网及 5xx | 会显示错误并解除锁定。没有发现自动重复发送 PATCH 的行为。 |
| POST 断网、5xx、不可读响应 | 提示可能已经保存、保留草稿、刷新列表，符合批准决定。 |
| 日期显示 | `order-format.ts:2–4、14–16` 明确使用 UTC，避免日期因显示时区移动一天。 |
| 前后端校验 | 产品名 trim、控制字符、120 个 Unicode 码点、数量整数范围和有效日期规则一致。今天的判定差异符合批准方案。 |
| XSS | 用户可控的产品名、错误和通知均通过 Vue 文本插值显示。未发现新增 `v-html`、`innerHTML` 或动态执行用户输入。 |
| API 状态规则 | 页面依据 `allowedStatuses` 生成按钮，没有另外硬编码转换矩阵。 |

---

##### 九、测试覆盖审查

###### 已有有效测试

`client/tests/OrdersPage.test.ts` 新增了真实挂载页面、模拟 fetch、检查 DOM 和焦点的测试，覆盖以下内容。

- 表格列、格式化编号、数量、日期、Overdue 和操作按钮名称。
- 切换筛选、翻页、保留旧行、较慢 GET 响应被忽略。
- 超出最后一页时回退。
- 前端表单错误、Unicode 长度、数量边界、日期错误。
- 服务端字段错误与首个错误焦点。
- 重复新增、保存中禁止关闭、成功清空和恢复焦点。
- 新增结果不确定时保留草稿和重新读取列表。
- 同一订单重复点击、其他订单仍可操作。
- 改状态后订单留在列表及离开列表两种焦点处理。
- 状态成功但刷新失败时保留返回的状态。
- 404、409 返回后重新请求。
- 加载、重试和空态。

这些测试有实际保护价值。本轮只能确认测试代码和断言的内容，无法证明它们全部运行通过。

###### 没有测试保护的关键行为

| 优先级 | 缺失场景 | 现有测试的不足 |
|---|---|---|
| 高 | 筛选失败后按钮与原列表一致 | `OrdersPage.test.ts:74–97` 只覆盖成功和旧成功响应。 |
| 高 | 翻页失败后的页码、Retry 和旧列表 | 没有模拟失败后继续操作。 |
| 高 | 两个用户持有不同版本的订单 | `server/tests/orders.test.ts:62–71` 只模拟服务端读取后发生的竞争，没有覆盖旧页面提交。 |
| 高 | PATCH 与筛选、翻页、POST 交错返回 | 现有延迟响应测试主要是 GET 与 GET。 |
| 高 | 实际点击所有合法状态操作 | `OrdersPage.test.ts:61–72` 检查了 4 个按钮名称，真正点击并验证正常更新的主要是 Start。 |
| 高 | 新增成功后的列表及汇总确实变化 | `OrdersPage.test.ts:231–252` 使用原来的 `list()` 返回值，检查请求次数和提示，没有断言新订单及新汇总。 |
| 中 | PATCH 本身断网、5xx、不可读响应 | `149–160` 测试的是 PATCH 成功后的 GET 失败。 |
| 中 | 404 后订单真正消失、409 后状态真正变化 | `162–172` 两种错误都返回原来的列表，无法验证行移除和新按钮焦点。 |
| 中 | 修改最后一页最后一张，完整回退流程 | `99–110` 验证了分页回退算法，没有通过实际状态修改触发。 |
| 中 | 正常状态下 Esc 关闭保留草稿、真实外部点击 | 现有测试主要覆盖保存中 Esc 和错误后的 Cancel，外部点击只触发 overlay click。 |
| 中 | 查询成功和空态的读屏结果 | 没有对应播报机制及断言。 |
| 中 | 空数据库中的第二个 New order 入口 | 现有空态测试只检查文字，未走完该入口的新增和焦点恢复。 |
| 中 | 浏览器与工厂日期跨日 | 没有覆盖两地日期不同、服务端最终拒绝的完整页面流程。 |

###### 原有测试是否被放宽

| 原断言或设置 | 修改后 | 判断 |
|---|---|---|
| 请求 `/api/orders?pageSize=1` | 请求 `/api/orders?page=1&pageSize=20` | 符合正式列表要求，仍精确检查 URL 和 GET 方法。 |
| `view.get('button')` 查找 Retry | `view.get('[role=alert] button')` | 页面增加其他按钮后，需要准确定位 Retry，未放宽。 |
| 直接挂载 OrdersView | 注入 `createPinia()` | 新增真实状态管理依赖所需。 |
| 只注入 router 挂载 App | 注入 router 和 Pinia | 必要的应用运行环境调整。 |

未发现为让现有测试通过而删除关键断言或降低检查强度的情况。

---

##### 十、未完成与下一轮重点

**未做**

- 未在浏览器实际操作订单页面。
- 未运行写入构建产物的 `npm run build`。
- 未验证 GitHub CI。
- 未修改任何代码或测试。

**未验证**

- 前端测试实际执行结果。
- 沙箱外完整的后端测试结果。
- 使用真实读屏软件的播报和手机表格体验。
- 390×844 的同数据改前改后对照。
- 并发时固定通知是否完全遮挡焦点。

**等用户决定**

- 是否扩大任务范围，修正 R2 涉及的后端并发保护。
- P6 的 5 种状态修改是否应更正为 4 种。

下一轮建议集中复核 R1–R5 的修复、相应回归测试，以及本轮受沙箱限制的验证结果。

---

##### 十一、大白话说明

订单页面的大部分功能已经做出来了，电脑和手机上的基本排版也符合批准的设计。

现在最明显的问题是，你点了“已完成”，如果网络出错，下面还会显示没完成的订单。另一个更重要的问题是，别人已经做完的订单，你在旧页面按一下 Start，有可能又把它打开。

还有一些同时操作时才出现的问题，会让提示显示错内容，或者让只用键盘的人找不到自己操作到哪里。

**建议修正这些问题后再进入下一轮审查。当前不建议直接通过任务 4。**

</details>

<details>
<summary>Fix prompt, round 1</summary>

The first version was checked in a real browser and by an independent reviewer. Fix the items below. Same rules as before: no packages, no network, no commits, no changes in server/, do not edit DESIGN.md (Claude updated its Notice row and added --spacing-notice; read both again). Keep the solution small. Do not weaken tests.

1. Failed filter or page change. After a failed request the pressed filter says Completed while the old rows of All are still shown. Keep two things apart in the store: the query being requested and the query the rows on screen belong to. While loading, the filter shows the requested one. After a failure, the pressed filter, page text and rows all describe the last successful result, and Retry repeats the failed query (same filter and page). Filter, page, rows, meta and summary change together on success.
2. The notice pushes the whole page down by about 64 to 96px, so another order's button lands under the pointer. Make it a fixed overlay as DESIGN.md now says: top right, 16px from the edges, at most the dialog width, text-theme-sm, success text clamped to two lines, error text never clamped. Showing or closing it must not move any content. Add --spacing-notice to main.css and use it as scroll-padding-top on html.
3. An older action must not replace the notice of a newer one. Example: Start on order A is slow, the user creates order B, then A finishes: B's notice stays. The same applies after a filter or page change made meanwhile. A late success of an older action is dropped; a late failure is always shown. Status failure messages start with the order ID, for example "PO-00042: Order not found."
4. Focus. (a) If a page change is overtaken by a reload that belongs to a status change, the heading still gets focus and scrolls into view once the requested page is on screen, unless the user moved focus. One simple way: a superseded load resolves with the result of the newest load. (b) After a successful PATCH the clicked button disappears before the reload ends: move focus as soon as the row is updated, and again after the reload if that target disappeared. Never take focus back from a user who moved it.
5. Announce list results. Add one role="status" region that exists from the start and is visually hidden. After a filter or page change has loaded, it says for example "Pending orders, page 2 of 84, 1,670 orders." or "No completed orders." Do not announce the first load or reloads after a create or status change, because the notice already speaks.
6. The error banner touches the summary cards. Give it the same 16px gap the cards use.
7. In the table the first column starts 4px left of the card heading. Align the first column's left edge and the last column's right edge with the 16px card padding from 768px up.
8. On phones the product name uses only half the card. Let it take the remaining width next to the quantity: minmax(0,1fr) and auto columns. The right column stays right-aligned.
9. An empty due date says "Enter a valid date in YYYY-MM-DD format.", which does not match a date picker. For an empty value say "Choose a due date." Keep the other messages.

Add tests through the page for: a failed filter change and a failed page change (pressed filter, page text, rows, then Retry requests the failed query); items 3, 4a, 4b and 5; clicking all four status actions and checking the request and new status; a created order appearing in the list with changed summary numbers; 404 where the row disappears and focus goes to the heading; 409 where the reloaded row shows its real status; PATCH failing by network, 5xx and unreadable response; changing the last order on the last page so the previous page loads.

Before finishing run npm run typecheck, npm run lint, npm test and npm run build. Report files changed, commands with real results, any existing assertion you changed with the old and new version, and anything you did differently from this list with the reason.

</details>

<details>
<summary>Codex reply, round 1</summary>

##### Result

Implemented all nine review fixes and added 20 page-level tests. Failed navigation now restores the displayed query, notices no longer move the page, and overlapping requests preserve the intended focus and notice behavior.

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 60 client tests passed. 95 server tests passed, 6 seed tests failed with the known `tsx` ENOMEM error |
| `npm run build` | Passed |
| `git diff --check -- client` | Passed |

The generated CSS also contains the 96px scroll padding, two-line clamp, responsive grid and corrected table padding.

##### Files changed this round

- `client/src/stores/orders.ts`
- `client/src/views/OrdersView.vue`
- `client/src/components/ui/UiNotice.vue`
- `client/src/components/orders/OrderTable.vue`
- `client/src/styles/main.css`
- `client/src/lib/order-validation.ts`
- `client/tests/OrdersPage.test.ts`

##### Existing assertions changed

| Old | New | Reason |
|---|---|---|
| `toBe('Order unavailable.')` | `toBe('PO-00042: Order unavailable.')` | Status errors now identify the order. |
| `toContain('valid date')` | `toBe('Choose a due date.')` | The date picker normalizes an impossible date to an empty value. |

Added a separate exact assertion for the nonempty invalid-date message. No assertions were weakened.

##### Outstanding

- Real-browser visual and keyboard verification remains with Claude.
- The six server seed tests require verification outside the sandbox. No workaround was attempted.

No deviations from the requested fixes. No changes to DESIGN.md or server source, package installations, network access, or commits.

</details>

<details>
<summary>Review request, round 2 (Chinese)</summary>

**English translation**

You are an independent reviewer. You took no part in this change and did not do the round 1 review. Do the round 2 review of task 4 (orders page) of the Production Order Dashboard. Look only at the fixes for the round 1 problems and what they affect. Do not review the whole task again. Read only: do not change any file, commit, push, use the network or start other agents, and do not read .env or any key.

Material
- Repository: [repository], branch feat/orders-page. Nothing is committed. Baseline main (c166365). Read new untracked files directly.
- In [task records]: task-4-plan.md (the plan the user approved), task-4-review-codex.md (round 1 report), codex/task-4-fix-1-prompt.md (the fixes requested: 9 items plus tests), screenshots/task-4-round-2/ (after the change), evidence/task-4-*.log (raw output of the author's tests and browser checks). Do not read other files in codex/, task.md or task-4-review.md.
- Design file: DESIGN.md in the repository root (the Notice row and --spacing-notice changed in this round).

What to check
1. Are R1, R3, R4, R5 and C2 from round 1 really fixed? For each, write fixed / not fixed / not verified, with evidence.
2. Did the fixes cause new problems? Focus on: the shared promise in client/src/stores/orders.ts (overlapping requests, falling back to the last page, failures, an old request that never returns); message order, the focus watcher and announcements in client/src/views/OrdersView.vue; covering and clicking after the message became a floating layer; whether the page stays consistent when requests overlap.
3. Can the new tests really catch the matching errors? Were old assertions relaxed?
4. If possible, run npm run typecheck and npm run lint. Vitest fails in a read-only sandbox because it cannot write temporary files. If it cannot run, say so.

R2 (an old page can reopen an order that someone else completed) needs a backend change and is left for the user to decide. “5” in P6 is a typing error and should be 4. Do not report these two again.
Report only problems that affect correctness, requirements, data, security or use. Skip style and optional improvements. For each problem write: file and line, how to reproduce it, the consequence, severity and the smallest change. List uncertain points as “to be confirmed”. If there are no problems, say so.

Begin the conclusion with your tool and model, the material you read, the commands you ran and their results. Then write pass / changes needed / not enough evidence, and finish with a few plain sentences. Keep the report within 150 lines, in Chinese.

**Original**

你是独立审查者，没有参与这次改动，也不是第 1 轮的审查者。对 Production Order Dashboard 任务 4（订单页面）做第 2 轮审查。只看第 1 轮问题的修正和它影响到的地方，不重审整个任务。只读：不改任何文件，不提交、不推送、不联网、不启动其他 agent，不读取 .env 或任何密钥。

材料
- 仓库：[repository]，分支 feat/orders-page，改动都没提交，基线 main（c166365）。未跟踪的新文件直接读。
- 目录 [task records] 里：task-4-plan.md（用户批准的方案）、task-4-review-codex.md（第 1 轮报告）、codex/task-4-fix-1-prompt.md（修正要求，9 条加测试）、screenshots/task-4-round-2/（改后截图）、evidence/task-4-*.log（作者跑的测试和浏览器检查的原始输出）。不要读 codex/ 里的其他文件和 task.md、task-4-review.md。
- 设计文件：仓库根 DESIGN.md（Notice 一行和 --spacing-notice 是本轮改的）。

要查的
1. 第 1 轮的 R1、R3、R4、R5、C2 是否真的修好，逐条写 已修好 / 没修好 / 未验证 和证据。
2. 修正有没有带来新问题。重点：client/src/stores/orders.ts 里共用 promise 的写法（重叠请求、回退到最后一页、失败、永远不返回的旧请求）；client/src/views/OrdersView.vue 里提示顺序、焦点 watch、播报；提示条改成浮层后的遮挡和点击；页面请求交错时画面是否仍一致。
3. 新增的测试是否真的能抓到对应的错误；有没有放宽旧断言。
4. 能跑就跑 npm run typecheck 和 npm run lint；vitest 在只读沙箱里会因为写不了临时文件而失败，跑不了就写跑不了。

R2（旧页面会重新打开别人已完成的订单）要改后端，已留给用户决定；P6 的“5 种”是笔误，应为 4 种。这两条不用再报。
只报影响正确性、需求、数据、安全或用户使用的问题，跳过风格和顺手优化。每个问题写：文件和行号、怎么复现、后果、严重程度、最小修改范围。把握不高的列为“待确认”。没有问题就说没有。

结论开头写你的工具和型号、看了哪些材料、实际跑了哪些命令和结果，然后写：通过 / 需要修改 / 证据不足，最后几句大白话。报告控制在 150 行以内，用中文写。

</details>

<details>
<summary>Codex review, round 2 (Chinese)</summary>

#### 任务 4 订单页面 · 第 2 轮独立审查

**审查工具与型号**　OpenAI Codex，GPT-6  
**审查分支**　`feat/orders-page`，HEAD 与 `main` 均为 `c166365`  
**审查范围**　第 1 轮指定问题的修正、受影响的交互及回归测试。

已阅读批准方案、第 1 轮报告、9 条修正要求、`DESIGN.md`、相关源码和测试、14 张改后截图、4 份原始日志。

##### 一、实际验证

| 命令 | 结果 |
|---|---|
| `git --no-optional-locks status -sb -uall` | 确认分支及 18 个改动文件，审查前后相同 |
| `git rev-parse --short main`、`git rev-parse --short HEAD` | 均为 `c166365` |
| `git diff main -- DESIGN.md`、`git diff main -- client/tests` | 已核对设计和已有测试的变化 |
| `git diff --check main` | 无报错 |
| `node -v` | `v24.14.0` |
| `npm run typecheck` | **通过**，退出码 0 |
| `npm run lint` | **通过**，退出码 0 |
| `node --input-type=commonjs -e …` | 4 组内存验证，挂载真实 Vue 页面、Pinia 和 jsdom，模拟请求交错，成功复现下述问题 |

Vitest **未自行运行**。只读沙箱限制临时文件写入，而且 `client/vite.config.ts` 可能读取 `.env`。作者的 `task-4-test.log` 显示前端 60 项、后端 101 项全部通过，三份浏览器日志均为 `failed: 0`。

未联网、未读取 `.env` 或密钥、未修改文件、未提交、未启动其他 agent。

##### 二、审查结论

#### 需要修改

发现 **1 个高严重程度问题、5 个中严重程度问题**。普通操作路径已有明显改善，剩余问题主要集中在请求交错、刷新失败和无障碍交互。

###### 第 1 轮问题逐条复核

| 编号 | 结论 | 证据 |
|---|---|---|
| R1 | **没修好** | 普通筛选和翻页失败已恢复正确，见 `orders.ts:15–19、33–64`、浏览器日志 A:25、C:4–5。但 PATCH 成功后刷新失败仍会显示不符合筛选的订单。 |
| R3 | **没修好** | `OrdersView.vue:86–108` 已阻止旧成功覆盖新提示，日志 C:10 也支持。两个并发失败仍可能丢失其中一个，已复现。 |
| R4 | **已修好（原复现路径）** | 日志 C:6–8 和独立验证均确认，被后续刷新取代的翻页仍能聚焦标题，PATCH 后也会立即恢复焦点。另有一个焦点遗漏，见问题 4。 |
| R5 | **没修好** | 普通筛选、翻页、空结果已支持播报，见 `OrdersView.vue:31–40、135`。失败后重试成功没有播报，自动回页后还保留旧结果。 |
| C2 | **没修好** | 手机订单按钮反向 Tab 的截图已有改善，但 `w375-list.png` 与 `mobile-375-notice-long.png` 对照显示，浮层仍完全覆盖 Menu 按钮。 |

##### 三、需要修改的问题

###### 1. 修改成功但刷新失败，Pending 列表仍显示 In Progress

**严重程度：高｜R1 遗留｜已独立复现**

**位置**　`client/src/stores/orders.ts:41–49、78–85`

**复现**　筛选 Pending，点击 Start，让 PATCH 成功返回 In Progress，再让刷新列表的 GET 返回 500。

**实际结果**　页面同时显示：

- Pending 仍处于选中状态。
- 订单已经显示 In Progress，且可操作 Back to pending 和 Complete。
- 汇总仍为 Pending 1、In Progress 0，分页仍为 1 张。
- 同时出现修改成功提示和 Retry。

**后果**　筛选、订单、汇总和分页互相矛盾，用户可能按错误的生产数量或状态继续操作。

**最小修改范围**　在 store 处理 PATCH 成功后的本地更新。根据当前显示的筛选决定保留或移除该行，同步处理受影响的计数和分页，刷新失败时保留正确的重试目标。补充带筛选条件的刷新失败测试。

###### 2. 两张订单同时失败，只显示其中一张的错误

**严重程度：中｜R3 修正遗漏｜已独立复现**

**位置**　`client/src/stores/orders.ts:23–30、87–89`，`client/src/views/OrdersView.vue:101–110`

**复现**　依次点击 PO-00042 和 PO-00043 的 Start。让两次 PATCH 都返回 409，第一次刷新保持等待，第二次刷新成功。

**实际结果**　通过 `MutationObserver` 观察错误播报区域，只出现 `PO-00043: Unavailable.`。PO-00042 的错误从未进入 DOM。两次 404 也复现了同样的问题。

**原因**　两个操作等待同一个 Promise，完成后连续写入同一个 `notice`，Vue 合并更新时只留下最后一次赋值。

**后果**　用户不知道另一张订单也修改失败，违反修正要求第 3 条“失败始终显示”。

**最小修改范围**　在 `OrdersView.vue` 合并或排队显示并发失败，保留每张订单的编号和原因。增加两个 PATCH 同时失败的页面测试。

###### 3. 筛选尚未完成时翻页，会组合新筛选和旧页码

**严重程度：中｜R1 影响范围｜已独立复现**

**位置**　`client/src/stores/orders.ts:18、63–64`，`client/src/views/OrdersView.vue:75–78`，`client/src/components/orders/PaginationBar.vue:11–18`

**复现**　停在 All 第 2 页，点击 Completed，延迟它的第 1 页请求，在旧分页栏点击 Next。

**实际结果**　发出的请求为 `GET /api/orders?page=3&pageSize=20&status=Completed`，最终直接进入 Completed 第 3 页。

**后果**　换筛选回第 1 页的规则失效，用户可能跳过前两页订单。

**最小修改范围**　切换筛选期间阻止使用旧分页栏，或让分页操作严格使用同一组查询条件和分页数据。补充慢筛选期间点击分页的测试。

###### 4. 刷新期间移动到同一行的另一个按钮，行消失后焦点丢失

**严重程度：中｜R4 修正遗漏｜已独立复现**

**位置**　`client/src/views/OrdersView.vue:89–100`

**复现**　Pending 列表只有一张订单。点击 Start，PATCH 成功后延迟 GET。焦点自动到 Back to pending，再按 Tab 到 Complete，随后让 GET 返回空列表。

**实际结果**　`document.activeElement` 变成 `BODY`。

**原因**　watch 只跟踪原先保存的 `target`。用户移到同一行的另一个按钮后，该行被移除时不再恢复焦点。

**后果**　键盘用户失去当前位置，违反 P10。

**最小修改范围**　移除订单行前判断当前焦点是否仍在该行内。若焦点所在控件随行消失，恢复到标题；用户移到其他仍存在的控件时保持原位。

###### 5. 重试成功没有结果播报，自动回页后保留过期信息

**严重程度：中｜R5 修正遗漏｜已独立复现**

**位置**　`client/src/views/OrdersView.vue:31–40、52–60、135`

**复现及结果**

- Completed 筛选请求失败，点击 Retry 后成功加载订单，`role="status"` 仍为空。
- Pending 第 2 页共有 21 张，修改最后一张后自动回到第 1 页。画面显示 `Page 1 of 1, 20 orders`，隐藏区域仍写着 `Pending orders, page 2 of 2, 21 orders.`

**后果**　读屏用户无法获知重试后的查询结果，重新浏览页面时还可能读到过期页码。

**最小修改范围**　让筛选和翻页的 Retry 成功后复用结果播报逻辑。普通后台刷新使旧播报失效时清空旧内容，继续遵守不重复播报新增及状态修改结果的要求。

###### 6. 手机顶部浮层完全遮住 Menu

**严重程度：中｜C2 遗留｜截图直接证明遮挡**

**位置**　`client/src/components/ui/UiNotice.vue:9–17`，`client/src/styles/main.css:59–61`，`client/src/components/layout/AppHeader.vue:27–31`

**复现**　375px 宽，停在页面顶部，新增订单成功，保持提示打开。

**证据**　`w375-list.png` 中 Menu 位于左上角，约 x=16–84、y=16–56。`mobile-375-notice-long.png` 和浏览器日志 C:11 显示浮层覆盖 x=16–359、y=16–88。

**后果**　Menu 按钮被完全盖住，用户需要先关闭提示才能直接点击菜单。页面已经在顶部时，96px 的滚动留白无法继续向上避让。

**最小修改范围**　调整窄屏浮层的宽度或定位，在顶部为菜单保留可见、可点击的空间，同时保持提示出现和关闭时订单行不移动。补测 Menu 的点击和键盘焦点。

##### 四、共用 Promise 专项检查

`client/src/stores/orders.ts:22–56` 的请求序号和共用 Promise 本身，在以下独立验证中表现正确。

| 场景 | 实际结果 |
|---|---|
| 旧 GET 永远不返回，新 GET 成功 | 新页面正常显示，加载结束，标题获得焦点 |
| 新 GET 成功后旧 GET 才失败 | 新页面没有被覆盖，没有出现旧错误 |
| 重叠请求并回退最后一页 | 最后有效页正常显示，等待者正常结束 |
| 回退请求失败 | 加载结束，显示 Retry，可以重新请求 |
| 两次 PATCH 交错成功 | 较新的成功提示得到保留 |

没有发现旧请求永远不返回会卡住后续成功请求的问题。并发失败提示丢失属于等待结束后的页面处理问题。

##### 五、测试审查

**新增测试有实际保护作用。** `client/tests/OrdersPage.test.ts:280–441` 检查真实页面 DOM、请求参数、状态列、汇总、焦点、滚动和播报区域，覆盖了修正要求列出的主要正常路径。

其中 `350–370` 在旧 GET 尚未返回时就断言新页面和焦点，可以抓到错误等待旧请求的实现。

仍有以下覆盖缺口。

| 测试位置 | 尚未保护的情况 |
|---|---|
| `149–160、280–300` | PATCH 成功后刷新失败只测 All，没有检查当前筛选与汇总一致性 |
| `318–348` | 没有两个 PATCH 同时失败后分别显示错误的断言 |
| `74–97` | 没有慢筛选期间使用旧分页栏的操作 |
| `372–384` | 移动焦点只测了 All，没有测同一行的另一个按钮 |
| `386–399、429–441` | 没有检查 Retry 成功或自动回页后的播报内容 |

**旧断言未发现明确放宽。** 已跟踪测试中，原请求 `pageSize=1` 改为精确检查 `page=1&pageSize=20`，Retry 从首个按钮改为错误区域按钮，均符合页面变化。Pinia 注入属于必要环境调整。

`OrdersPage.test.ts` 是未跟踪文件，缺少第 1 轮完整源码快照，无法逐行证明它的所有旧断言都没有变化。

##### 六、其他修正与未完成

- 提示浮层不推动订单行、成功两行截断、错误不截断、错误卡片间距、桌面表格边距、手机产品名宽度、空日期文案，源码及对应截图和日志未发现其他问题。
- **未验证**　真实读屏软件的朗读效果、Menu 被遮挡时的实际键盘操作，以及所有浏览器中的点击命中情况。
- **未做**　自行运行 Vitest、构建、浏览器实测及 GitHub CI。遵守本次只读和离线限制。

##### 七、大白话说明

这次修好了不少问题。慢请求不会轻易把新页面盖回去，普通筛选失败也能恢复原来的画面。

但还有几种情况会让用户看错订单、漏掉失败消息，或者找不到键盘焦点。手机上的提示还会挡住菜单。

**建议先解决以上 6 个问题，再决定是否接受任务 4。** 本轮已经是第 2 轮独立审查，按项目规则停在这里，交由你决定。

</details>

<details>
<summary>Fix prompt, round 2</summary>

Second and last correction round. The user approved every item on 2026-12-22, including one small server change (item 7). Same rules as before: no packages, no network, no commits, do not edit DESIGN.md (Claude updated the Notice row and --spacing-notice; read both again). In server/ change only what item 7 needs. Keep the solution small and do not weaken tests.

1. Status change saved but the reload fails (for example filter Pending, Start, PATCH returns In Progress, GET returns 500). Today the Pending filter still lists an In Progress order and the summary and total are old. After a successful PATCH, before the reload, bring the local state in line with the returned order: update its row, or remove it when it no longer matches the displayed filter; adjust meta.total and totalPages when it is removed; move the summary counts from the old status to the new one and correct overdue from isOverdue. Retry still reloads the right query. The next successful reload replaces all of it.
2. Two status changes that fail at the same time show only the last error. Every failure must reach the user: while an error notice is open, a further failure is added to it (one line per order) and does not replace it. A new user action still clears the notice.
3. While a filter change is loading, the old pagination bar can be used and combines the new filter with the old page number. While the requested filter differs from the one the rows belong to, Previous and Next are aria-disabled and do nothing. Keyboard focus must not be lost.
4. After a status change the focus moves to the row's first new button. If the user then moves to another button in the same row and the reload removes the row, focus falls to the body. If focus is anywhere inside the row when it disappears, move it to the list heading. If the user moved to a control outside the row, leave it alone.
5. When Retry succeeds after a failed filter or page change, announce the result in the role="status" region as the original action would have. When a later reload (after a create or status change) makes the announced text outdated, clear it; do not announce those reloads.
6. Notice position as DESIGN.md now says: top right from 768px, bottom on phones. On phones, while a notice is shown, add --spacing-notice of space below the page content so the pagination can be scrolled clear of it; use scroll-padding-bottom instead of scroll-padding-top below 768px. Showing or closing the notice must still not move any row, and the page must not scroll sideways.
7. Stale status changes. If someone else moved an order from Pending to In Progress to Completed, a page that still shows Pending can press Start and silently reopen it, because Completed to In Progress is allowed. PATCH /api/orders/:id accepts an optional expectedStatus (same enum). When it is given and differs from the current status, return 409 STATUS_CONFLICT and change nothing; check it before the transition rule. Without it the endpoint behaves exactly as today, so the body { "status": ... } from the assignment stays valid. Keep the existing conditional update. Pass it through the existing layers. The client always sends the status shown on the row that was clicked. The existing 409 handling then shows the message and the real status. Add one sentence about it to the PATCH entry in README.md.

Tests: one through the page for each of items 1 to 5; server tests for item 7 (matching value, different value returns 409 and leaves the row unchanged, invalid value returns 400, omitted value behaves as before) and a client test that expectedStatus is sent and a 409 shows the real status. Update an existing assertion only where the request body now has expectedStatus, and list old and new versions.

Before finishing run npm run typecheck, npm run lint, npm test and npm run build. Report files changed, commands with real results, and anything you did differently from this list with the reason.

</details>

<details>
<summary>Codex reply, round 2</summary>

##### Result

Implemented all seven corrections, including the optional server-side `expectedStatus` check. Stale status changes now return 409 without modifying the order.

Added seven client tests and five server tests. All new tests pass.

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 67 client tests passed. 100 server tests passed, 6 seed tests failed with the known `tsx` ENOMEM error |
| `npm run build` | Passed |
| `git diff --check -- README.md client server` | Passed |

The compiled CSS contains the responsive notice positioning, 96px mobile bottom spacing and breakpoint-specific scroll padding.

##### Files changed this round

**Client**
- `client/src/api/orders.ts`
- `client/src/stores/orders.ts`
- `client/src/views/OrdersView.vue`
- `client/src/components/orders/PaginationBar.vue`
- `client/src/components/ui/UiNotice.vue`
- `client/src/styles/main.css`
- `client/tests/OrdersPage.test.ts`
- `client/tests/orders.test.ts`

**Server and documentation**
- `server/src/routes/order-schemas.ts`
- `server/src/routes/orders.ts`
- `server/src/services/order-service.ts`
- `server/tests/orders.test.ts`
- `README.md`

##### Existing assertions changed

| Old request body | New request body |
|---|---|
| `{ status: 'In Progress' }` | `{ status: 'In Progress', expectedStatus: 'Pending' }` |
| `{ status: to.status }` | `{ status: to.status, expectedStatus: from.status }` |

Both changes enforce the new PATCH contract. No assertions were weakened.

One existing focus test now uses All instead of Pending because item 1 requires immediate removal from Pending after Start. Its focus assertions remain unchanged.

##### Outstanding

- Real-browser verification of mobile notice placement, scrolling and layout remains with Claude.
- The six seed tests require verification outside the sandbox. No workaround was attempted.

No other deviations. DESIGN.md was untouched, and server changes were limited to item 7. No packages, network access or commits.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 4 审查和验证记录

2026-12-22。实现：Codex（会话 [session id]）。审查和实测：见下。

##### 谁审的
- 先派 Claude `reviewer`（claude-fable-5-2）：没审完就因 Fable 额度用完停下（2026-12-23 20:00 恢复），没有结论，不算审过。
- 按 [private workflow rule]，改由全新的 Codex 只读进程审（gpt-6.3-astra，high，会话 [session id]）。和写代码的是同一型号（写代码用 gpt-6.3-astra，medium），只是全新进程、强度更高；和用户原定的“Codex 写、Claude 审”不同，要在停 2 告诉用户。
- 更正（2026-12-22）：这里原来误写成“不是同一型号”，按 Codex 运行日志改正，用户已知道。
- 报告全文：task-4-review-codex.md。指令：task-4-review-request.md。

##### 第 1 版检查
- typecheck、lint、test、build 退出码都是 0；前端 40 个、后端 101 个测试通过（Codex 沙箱里 seed 的 6 个 ENOMEM 失败，沙箱外通过）。
- 故意改坏 17 处（临时副本），抓到 15 处；没抓到的 2 处是“同一订单不能重复送”的两层保护，拆一层还有另一层。
- 浏览器实测（无头 Chrome，约 5,000 张和 21 张两个临时数据库）：55 项检查左右，1 项不通过（提示条把表格往下推）。截图 screenshots/task-4-round-1/。

##### 问题和处理
| 编号 | 问题 | 谁发现 | 处理 |
|---|---|---|---|
| R1 | 筛选或翻页失败后，按钮和表格对不上 | 审查、实测 | 第 1 轮修正 |
| R2 | 旧页面按 Start 会重新打开别人已完成的订单，后端不返回 409 | 审查、实测 | 要改后端，超出已批准范围：停 2 请用户决定 |
| R3 | 较早操作的提示盖掉较新的 | 审查 | 第 1 轮修正 |
| R4 | 改状态和翻页同时进行时焦点会丢 | 审查 | 第 1 轮修正 |
| R5 | 筛选、翻页结果没有读屏播报 | 审查 | 第 1 轮修正 |
| C1 | 方案 P6 写“5 种状态改法”，实际规则是 4 种 | 审查 | 方案笔误，代码没错；改方案并告诉用户 |
| C2 | 提示条可能挡住键盘焦点 | 审查 | 并入 S1 |
| S1 | 提示条出现时整页下移，鼠标下换成另一张订单 | 实测 | 第 1 轮修正；DESIGN.md 的 Notice 改成固定在右上角 |
| S2 | 出错条贴着汇总卡片；表格第一栏偏 4px；手机产品名只占半宽；没选日期的提示不合适 | 实测 | 第 1 轮修正 |

##### 第 1 轮修正后的检查
- 四项检查退出码都是 0；前端 60 个、后端 101 个测试通过。浏览器 70 项检查，0 项不通过：evidence/task-4-browser-a|b|c.log。截图 screenshots/task-4-round-2/。

##### 第 2 轮审查（新的 Codex 只读进程，gpt-6.3-astra，high）
报告：task-4-review-2-codex.md。结论：需要修改。R4 已修好；R1、R3、R5、C2 的主要路径修好，但还有少见情况：
| 编号 | 问题 | 严重程度 |
|---|---|---|
| N1 | Pending 筛选下改状态成功、但刷新列表失败：表格、筛选、汇总互相矛盾 | 高 |
| N2 | 两张订单同时失败，只显示一张的错误 | 中 |
| N3 | 换筛选还没载完就按 Next，会跳到新筛选的第 3 页 | 中 |
| N4 | 改状态后移到同一行另一个按钮，行消失时焦点丢失 | 中 |
| N5 | Retry 成功没有读屏播报；自动回页后留着旧播报 | 中 |
| N6 | 手机上提示条盖住 Menu 按钮 | 中 |
两轮审查用完，按规则停下请用户决定；方案允许的 Codex 修正还剩 1 轮。

##### 用户决定（2026-12-22）
N1–N6 全部修；R2 这次一起改后端（PATCH 可带 expectedStatus，不一致返回 409）；手机提示条放底部，电脑在右上角。

##### 第 2 轮修正后的最后验证（Claude 自己验证，没有第 3 轮审查）
- typecheck、lint、test、build 退出码都是 0；前端 67 个、后端 106 个测试通过（evidence/task-4-test.log，最后一轮）。
- 浏览器四套脚本共 81 项检查，0 项不通过，控制台没有错误：evidence/task-4-browser-a|b|c|d.log。截图 screenshots/task-4-round-3/。
- N1–N6、R2 各有对应的浏览器检查，都通过。N4“同一行另一个按钮”的原场景在浏览器里已不会出现（行会立刻离开筛选列表），由前端测试覆盖。
- 完成标准：P1–P13、P15 通过；P14 本地部分通过，GitHub 检查等开 PR 后。
- 增量改动清单：通过。改前图 screenshots/task-3-round-2/，数据差 4 张测试订单；用 375 宽，没有截 390 宽。
- 没验证：真实读屏软件、真实触屏设备、Safari、Firefox；最后一轮修正没有再经独立审查。
- 小瑕疵：冲突时后端的文字是 “The order changed. Refresh and try again.”，但页面已自动刷新，不用再刷。原有文字，没改。

</details>
