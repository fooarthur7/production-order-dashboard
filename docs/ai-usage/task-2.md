# Task 2: orders API

2026-12-21 to 2026-12-22. Plan: Claude Code (Claude Opus 5.5). Code: Codex (gpt-6.3-astra, medium). Review: Claude Code reviewer (Claude Fable 5.2).

**Prompts**

> 同意 merge

*Translation: Agreed, merge.* In the agreed process, Claude writes the next plan after a merge.

> 同意，开始

*Translation: Agreed, start.*

**Output.** The three order endpoints, input validation, status rules, one error format, and 76 more tests (101 in total).

**How it was used**

- The reviewer found nothing that had to be fixed. It sent about 90 unusual requests without causing a 500 error, broke the code on purpose in 47 places, and the tests caught 44.
- Codex made two rounds of fixes. The first round turned a malformed URL into a 500 error. Claude noticed this and had it changed back to 400.
- I agreed to the pull request and then to the merge.

## Full records

Prompts for code and test work are in English. The review is in Chinese, the language I work in. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

You are implementing Task 2 (orders REST API) of a production order dashboard. Read README.md, package.json, .env.example and everything in server/ first and follow the existing style. All dependencies are already installed. Do not install packages, use the network, commit, push or change files outside this repository. Do not touch client/ or the database schema.

Goal: a REST API on top of the existing order repository, with validation, status rules and one consistent error format. No sign-in, no priority score, no sort parameter, no UI: those are later tasks. Do not add code for them.

Layers: routes (HTTP and validation) -> service (business rules) -> repository (SQL). Domain and service code must not import Express. TypeScript strict, NodeNext (.js import suffixes), English, small focused files, factory functions like createOrderRepository. Comment only what the code cannot say.

Endpoints
- GET /api/orders?page&pageSize&status -> 200
  { data: OrderView[], meta: { page, pageSize, total, totalPages }, summary: { overdue, pending, inProgress, completed } }
  page: integer 1..1000000, default 1. pageSize: integer 1..100, default 20. status: one of ORDER_STATUSES, optional. Unknown query parameters are ignored. summary always covers all orders, whatever the filter. A page past the end returns an empty data array.
- POST /api/orders { productName, quantity, dueDate } -> 201 with an OrderView. New orders are always Pending.
- PATCH /api/orders/:id { status } -> 200 with an OrderView.
OrderView = { id, productName, quantity, status, dueDate, createdAt, updatedAt, isOverdue, allowedStatuses }. isOverdue = not Completed and dueDate &lt; today.

Rules
- Status changes: Pending -> In Progress; In Progress -> Pending or Completed; Completed -> In Progress. Everything else, including the same status, is not allowed. Put this in server/src/domain/order-status.ts as the single source for both allowedStatuses and the check.
- productName: trimmed, 1..120 characters counted as Unicode code points like SQLite does ([...value].length), no control characters (\p{Cc}).
- quantity: JSON number, integer 1..1000000. No string coercion.
- dueDate: a real YYYY-MM-DD date, not before today. "Today" comes from todayIn(BUSINESS_TIMEZONE) and is evaluated per request, never once at start-up.
- Bodies are strict: unknown fields are rejected.
- The service reads the order, checks the rule, then calls updateStatus(id, currentStatus, newStatus). If that returns undefined the status was changed by someone else.

Errors: always { error: { code, message, fields? } }, where fields maps a field name to one short, user-friendly message.
- 400 VALIDATION_ERROR (body, query or id; an unknown body field is reported under its own name), 400 INVALID_JSON
- 404 ORDER_NOT_FOUND, 404 NOT_FOUND for unknown routes
- 409 INVALID_STATUS_TRANSITION, 409 STATUS_CONFLICT
- Other client errors raised by Express or its body parser (such as 413 or a malformed URL) keep their 4xx status in the same format
- 500 INTERNAL_ERROR with a generic message; log the real error on the server only
An order id is valid only as a plain positive safe integer; '1.5', '0x1', '1e3', 'abc' and '0' are 400.

Files
- server/src/config.ts: PORT (default 3000), DATABASE_PATH, BUSINESS_TIMEZONE; empty values use the default; an invalid port or time zone fails at start-up with a clear message. Make db/seed.ts use the shared settings instead of its own defaults, without making seeding depend on PORT.
- server/src/domain/order-status.ts, server/src/services/order-service.ts, server/src/errors.ts, server/src/middleware/error-handler.ts, server/src/routes/order-schemas.ts, server/src/routes/orders.ts
- server/src/app.ts: createApp builds the Express app from its dependencies without listening, so tests can control "today". Disable x-powered-by.
- server/src/index.ts: opens the database, starts listening and logs the URL. A failure to listen (for example a port in use) must be reported and exit with a non-zero code.
- Scripts. server: dev (tsx watch with the root .env, like db:seed), start (node dist/index.js with the root .env). root: dev and start forwarding to server.
- README.md: add short "Run the API" and "API" sections (commands, the three endpoints, the error format, one example request). Do not change the other sections.

Tests (Vitest and Supertest, real in-memory SQLite, fixed "today"):
- all nine from/to status combinations, at rule level and through PATCH; a rejected change leaves the order unchanged
- STATUS_CONFLICT when the order changes between the read and the update
- create: success, trimming, boundaries (1 and 120 characters, 121, emoji counted by code point, blank, control character, quantity 0, 1, 1000000, 1000001, 1.5, "5", due yesterday, today, 2026-02-30), missing body, several invalid fields at once, unknown field
- list: empty database, defaults, paging, filter, summary unaffected by the filter, page past the end, invalid page, pageSize and status
- isOverdue for yesterday, today and a Completed order; "today" is re-evaluated between requests
- 404 and 400 cases for ids, unknown route, malformed JSON
- 500 does not leak the internal message
- configuration defaults and invalid values

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build. Known limitation: the six tests in server/tests/seed.test.ts may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. Report: files changed, exact commands with their real results, any deviation from this brief with the reason, and anything you could not verify. Do not claim a check passed unless you ran it.

</details>

<details>
<summary>Codex reply</summary>

##### Result

Implemented Task 2 — the orders REST API, including validation, status transitions, conflict detection, overdue calculations, consistent error responses, configuration and tests.

All **69 new tests passed**. The six existing seed tests failed with the known sandbox limitation.

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 89 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |

All six failures were in `server/tests/seed.test.ts`. The output confirmed `tsx` encountered `uv_os_get_passwd returned ENOMEM`. No workaround was attempted.

A simulated `EADDRINUSE` failure also confirmed that the compiled server reports the error and exits with code 1.

##### Files changed

**Modified**
- `README.md`
- `package.json`
- `server/package.json`
- `server/src/db/seed.ts`

**Added under `server/src/`**
- `app.ts`, `config.ts`, `index.ts`, `errors.ts`
- `domain/order-status.ts`
- `services/order-service.ts`
- `middleware/error-handler.ts`
- `routes/order-schemas.ts`, `routes/orders.ts`

**Added under `server/tests/`**
- `config.test.ts`
- `order-status.test.ts`
- `orders.test.ts`

##### Outstanding

- Seed execution remains unverified because of the sandbox limitation.
- Live server startup and watch mode were not exercised. HTTP behavior was tested through Supertest with real in-memory SQLite.
- No implementation deviations from the brief.

The client, database schema and existing dependency changes were preserved. No packages were installed, and no commits or pushes were made.

**In plain English:** The API can create, list and update orders. It rejects invalid input, prevents forbidden status changes and detects conflicting updates. The new functionality passed its automated tests. The existing seed tests still need verification outside the sandbox.

</details>

<details>
<summary>Fix prompt, round 1</summary>

Review result for Task 2: approved with no required changes. Outside your sandbox all 95 tests, typecheck, lint and build pass, a real server handled create, list and status changes, and with 5,000 orders the list endpoint stayed under 30 ms. Please make only these corrections. The same limits apply: no installs, no network, no commits, no changes to client/ or the database schema.

1. Tests: switching Math.ceil to Math.floor for totalPages is not caught. Add a case where total is not a multiple of pageSize (for example 4 orders with pageSize 3 gives 2 pages).
2. productName: trim first, then reject control characters, so pasted names such as "\tPump\n" are accepted as "Pump" while "Pu\u0000mp" is still rejected. Update the existing test.
3. The service must not know HTTP. Replace the ApiError throws in order-service.ts with domain errors (order not found, status change not allowed, status conflict) and map them to 404 ORDER_NOT_FOUND, 409 INVALID_STATUS_TRANSITION and 409 STATUS_CONFLICT in the error handler. Responses must stay exactly the same.
4. error-handler.ts: only treat an error from Express or its body parser as a client error when it has expose === true and a 4xx status. Any other error, even one carrying a status property, is a 500 that is logged. Add a test for an internal error that carries status 404.
5. index.ts: invalid configuration (PORT or BUSINESS_TIMEZONE) should print one clear line and exit with code 1, like seed.ts, instead of a stack trace.
6. Tests: cover a JSON body that is not an object (null, a string and an array) for POST and PATCH.
7. README API section: add the pageSize limit of 100, the 404 code and the two 409 codes. Change nothing else in the README.

Then run npm run typecheck, npm run lint, npm test and npm run build. The seed tests may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. Report files changed, exact commands with real results, deviations, and anything you could not verify.

</details>

<details>
<summary>Codex reply, round 1</summary>

##### Result

All seven corrections implemented. The service now uses domain errors, product names are trimmed before validation, and invalid configuration produces a single-line error.

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 95 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |
| `git diff --check` | Passed, exit 0 |

All six failures were in `seed.test.ts`, with the known `tsx` `ENOMEM` sandbox error. No workaround attempted.

Additional checks:

- `npm run test --workspace server -- tests/orders.test.ts -t 'paging and filtering'` failed with the deliberate `Math.floor` mutation and passed after restoring `Math.ceil`.
- `$env:PORT='bad'; node server/dist/index.js` exited 1 with one clear error line.
- `$env:PORT='3000'; $env:BUSINESS_TIMEZONE='Invalid/Zone'; node server/dist/index.js` exited 1 with one clear error line.

##### Files changed

- `README.md` — API section only
- `server/src/domain/order-errors.ts` — new
- `server/src/services/order-service.ts`
- `server/src/middleware/error-handler.ts`
- `server/src/routes/order-schemas.ts`
- `server/src/index.ts`
- `server/tests/orders.test.ts`

##### Deviations and outstanding verification

**One behavior change worth noting:** Express's malformed URL error lacks `expose === true`. Following correction 4, it now produces a logged generic 500. The corresponding test was updated. The three order-specific error responses remain unchanged.

Seed execution remains unverified inside the sandbox.

No installs, external network access, commits, client changes or schema changes occurred.

In plain English, the API now handles pasted names correctly, keeps HTTP concerns out of business logic, and protects internal errors more consistently. All 95 non-seed tests passed.

</details>

<details>
<summary>Fix prompt, round 2</summary>

One last correction for Task 2. Outside your sandbox all 101 tests, typecheck, lint and build pass, and npm run dev works.

The new expose === true rule turned a malformed URL such as GET /api/orders/%E0%A4%A into a logged 500. A bad URL is the client's mistake and must stay a 400 in the usual format, with no server log. Express's router marks it as a URIError with status 400. Keep the rule that other internal errors carrying a status become 500. Update the test so a malformed URL expects 400, and keep the test where an internal error with status 404 becomes 500.

Same limits as before. Run npm run typecheck, npm run lint, npm test and npm run build, and report the real results.

</details>

<details>
<summary>Codex reply, round 2</summary>

Fixed the malformed URL handling. A `URIError` with status 400 now returns `400 CLIENT_ERROR` without logging. Internal errors carrying status 404 still return a logged `500 INTERNAL_ERROR`.

**Files changed**
- `server/src/middleware/error-handler.ts`
- `server/tests/orders.test.ts`

**Verification**

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 95 passed, 6 failed |
| `npm run build` | Passed |

The targeted regression test, `npm run test --workspace server -- tests/orders.test.ts -t 'malformed URLs'`, failed before the fix and passed afterward. It covers both GET and PATCH and confirms no server logging.

**Outstanding** — All six failures were the known `seed.test.ts` sandbox `ENOMEM` issue. No workaround attempted.

No deviations or unrelated changes.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 2 审查和验证（2026-12-22）

分支 `feat/orders-api`，未提交。Codex 实现；Claude reviewer（新会话）独立审查；主会话重跑和实测。修正用了 2 轮（上限 2）。

##### 审查结论：通过，没有必须改的问题
reviewer 逐条验证 A1–A9、A12 本机部分；约 90 个边界请求没有出现 500；故意改错 47 处，测试抓到 44 处。

##### 第 1 轮修正（Codex）
1. 补测试：总页数要进位（原来改成向下取整也抓不到）
2. 产品名先去掉前后空白再查控制字符：粘贴的 "\tPump\n" 存成 "Pump"
3. 业务规则层改用自己的错误类型，由错误处理转成 404 和 409；返回内容不变
4. 只有 Express 标明可以公开的 4xx 错误才照原样返回；其他带状态码的内部错误一律 500 并记日志
5. 启动时配置错误只打印一行，退出码 1
6. 补测试：JSON 不是对象（null、文字、数组）
7. README 补 pageSize 上限和 404、409 代码
主会话发现第 4 点让“网址乱码”变成 500 → 第 2 轮修正改回 400，不记日志。

没改（可选）：只有零宽字符的产品名能存；编号接受前导零（01 = 1）；“到期日不早于今天”只在接口校验层；每次新增重建校验规则（约 0.14 ms）。

##### 主会话验证（Windows，Node 24.14.0）
- 最终：typecheck、lint、build 退出码 0；6 个文件 101 个测试通过；git diff --check 无问题
- A10：构建版和 `npm run dev` 两种方式启动，真实 HTTP 走完新增 → 列表 → 改状态；不合规则的改法 409；乱填的内容 400，指出每一栏
- A11：5,000 张订单，列表接口 4 种查询各 60 次，最慢 27 ms（构建版）、5 ms（dev，每页 100 张）
- 端口被占、PORT 非法：打印一行错误，退出码 1
- 测试时启动的服务器和进程都已停掉，临时数据库已删

##### 没验证
- 无。A12 已在 PR 2 验证：Ubuntu 上 Node 22 和 24 四项检查都通过，各 101 个测试（run 50965956154，commit 07acef6）

</details>
