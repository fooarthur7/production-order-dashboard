# Task 1: database, sample data and CI

2026-12-21. Plan: Claude Code (Claude Opus 5.5). Code: Codex (gpt-6.3-astra, medium). Review: Claude Code reviewer (Claude Fable 5.2).

**Prompts**

> 没问题

*Translation: No problem.* This answered “Is this process all right? … I will then write the plan for task 1.”

> 同意，开始

*Translation: Agreed, start.* This approved the plan for this task.

**Output.** The database schema, data access code, seed command, GitHub Actions workflow and 25 tests.

**How it was used**

- The reviewer found nothing that had to be fixed. It broke the code on purpose in 28 places, and the tests caught 24.
- Seven smaller points were changed after the review. One of them raised the minimum Node version from the planned 22.13 to 22.18, because two dependencies need it.
- Some tests cannot run inside the Codex sandbox. Claude ran all of them outside it.
- I agreed to the pull request and then to the merge.

## Full records

Prompts for code and test work are in English. The review is in Chinese, the language I work in. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

You are implementing Task 1 (database layer and CI) of a production order dashboard. The repository is an npm workspaces monorepo; only server/ and root tooling are in scope. Read README.md, package.json, server/package.json and .env.example first. All dependencies are already installed. Do not install packages, use the network, commit, push or change files outside this repository. Do not touch client/.

Goal: orders can be stored in SQLite, listed page by page and have their status updated safely. No HTTP API and no UI in this task.

Conventions: TypeScript strict, ES modules with NodeNext (.js import suffixes), code and comments in English, small focused files, no ORM, no code for later tasks. Comment only what the code cannot say.

Create:
1. server/src/domain/order.ts - ORDER_STATUSES = 'Pending' | 'In Progress' | 'Completed'; Order { id, productName, quantity, status, dueDate, createdAt, updatedAt }; NewOrder { productName, quantity, dueDate }.
2. server/src/domain/calendar-date.ts - todayIn(timeZone, now = new Date()) returning YYYY-MM-DD in that time zone, and addDays(date, days). Calendar dates are plain YYYY-MM-DD strings.
3. server/src/db/schema.ts - this schema, with IF NOT EXISTS on tables and indexes:
   orders (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     product_name TEXT NOT NULL CHECK (length(product_name) BETWEEN 1 AND 120),
     quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
     status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
     due_date TEXT NOT NULL CHECK (due_date IS date(due_date)),
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   ) STRICT
   idx_orders_due ON orders (due_date, id)
   idx_orders_status_due ON orders (status, due_date, id)
4. server/src/db/database.ts - openDatabase(path): creates the parent folder when needed, supports ':memory:', enables WAL, applies the schema. Opening an existing database keeps its data.
5. server/src/repositories/order-repository.ts - createOrderRepository(db) with:
   - create(newOrder): Order (status Pending, ISO UTC timestamps)
   - findById(id): Order | undefined
   - list({ page, pageSize, status? }): { orders, total }, ordered by due_date then id
   - summary(today): { overdue, pending, inProgress, completed }; overdue = not Completed and due_date &lt; today
   - updateStatus(id, from, to): Order | undefined, using UPDATE ... WHERE id = ? AND status = ?; undefined when nothing matched
   All order SQL that the application uses lives here, always with bound parameters. Map snake_case rows to camelCase. Which status changes are allowed is a business rule for Task 2: do not add it here.
6. server/src/db/sample-orders.ts - a pure, deterministic generator (count, today) with realistic manufacturing product names, varied quantities, all three statuses, and due dates from about 10 days before to 45 days after today. The first 30 must include overdue unfinished orders and all three statuses.
7. server/src/db/seed.ts - command line entry. Reads DATABASE_PATH (default ./data/orders.db) and BUSINESS_TIMEZONE (default Asia/Kuala_Lumpur). Default 30 orders, --count N, --reset. If orders already exist and --reset is not given, change nothing, explain and exit with code 1. Reject an invalid --count. With --reset, delete and insert in one transaction. Seeding needs its own insert because it sets statuses and past dates; keep that insert in seed.ts.
8. server/tsconfig.json (type-checks src and tests, no emit), server/tsconfig.build.json (src to dist), root eslint.config.js (JavaScript and TypeScript recommended rules, ignores dist and coverage).
9. Scripts. server: typecheck, test (vitest run), build, db:seed (tsx --env-file-if-exists=../.env src/db/seed.ts). root: typecheck, test and build across workspaces with --if-present, lint, db:seed forwarding arguments to the server workspace. Set root engines.node to "^22.13.0 || >=24.0.0" and keep package-lock.json consistent with it.
10. .github/workflows/ci.yml - on pull_request and on push to main; permissions contents: read; ubuntu-latest; Node 22 and 24 matrix; actions/checkout@v7 and actions/setup-node@v7 with npm cache; npm ci, typecheck, lint, test, build.
11. README.md: add a short "Database" section with the seed commands. .env.example: say that DATABASE_PATH is relative to server/. Change nothing else in them.

Tests (Vitest, in server/tests, real SQLite: ':memory:' or a temporary folder that is removed afterwards; no mocks). Cover:
- schema is created on first open; reopening a file keeps its data
- the database rejects quantity 0, 1000001 and 1.5, product names of 0 and 121 characters, an unknown status, and dates 2026-02-30 and 2026-2-3
- create returns an id and Pending
- list order including the id tie-break, status filter, total, and pages that neither repeat nor skip orders
- summary counts; due today is not overdue; Completed is never overdue
- updateStatus succeeds, and returns undefined without changing the row when the current status differs or the id does not exist
- todayIn around UTC midnight for Asia/Kuala_Lumpur; addDays across month and year ends
- sample orders are deterministic and the first 30 cover all statuses and overdue
- the seed command: first run, refusal when orders exist, --reset, invalid --count

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build, plus the seed command against a temporary database. Report: files changed, exact commands with their real results, any deviation from this brief with the reason, and anything you could not verify. Do not claim a check passed unless you ran it.

</details>

<details>
<summary>Codex reply</summary>

##### Result

Implemented Task 1 on `feat/database`, including SQLite storage, pagination, status updates, sample data, tests and CI.

**Verification is incomplete.** The Windows sandbox stopped launching commands during final validation.

###### Files changed

- `server/src/domain/` — order types and calendar dates
- `server/src/db/` — schema, database connection, sample orders and seed CLI
- `server/src/repositories/order-repository.ts`
- `server/tests/` — three Vitest test files
- `server/tsconfig.json`, `server/tsconfig.build.json`
- `package.json`, `server/package.json`, `package-lock.json`
- `eslint.config.js`, `.github/workflows/ci.yml`
- `README.md`, `.env.example`

###### Verification

| Command | Actual result |
|---|---|
| `npm run typecheck` | Initial run passed before the final seed tests were added. |
| `npm run lint` | Initially failed with five CommonJS configuration errors. Converted to ES modules. Rerun blocked. |
| `npm test` | Blocked before execution. |
| `npm run build` | Blocked before execution. |
| `npm run db:seed -- --count 5000` | Temporary database check blocked before execution. |

The sandbox reported `codex-windows-sandbox-setup.exe` missing. Both escalation requests also failed to launch.

###### Outstanding

- Final verification of all five commands.
- Independent Claude review, as specified in the project facts.
- GitHub Actions execution on Node 22 and 24.

No packages were installed, no network was used, no commits or pushes were made, and `client/` was untouched.

###### Plain-language summary

The database code and its tests are written. The computer stopped running commands before I could prove everything works together. **Task 1 is implemented but cannot yet be marked complete.**

</details>

<details>
<summary>Fix prompt</summary>

Review result for Task 1: all checks you could not run (typecheck, lint, 25 tests, build, seed command) passed when rerun outside your sandbox. Please make only the following small corrections. The same limits apply: no package installs, no network, no commits, no changes to client/.

1. Node range: eslint 10 pulls in packages that require Node >=22.18. Set root engines.node to "^22.18.0 || >=24.0.0" in package.json and in the root entry of package-lock.json.
2. server/src/db/seed.ts: after --reset, order IDs should start at 1 again. In the same transaction also run DELETE FROM sqlite_sequence WHERE name = 'orders'. Extend the reset test to check the first ID, and keep the rollback test passing.
3. server/src/db/seed.ts: an empty DATABASE_PATH or BUSINESS_TIMEZONE must fall back to the default (use ||). With an empty path SQLite currently reports success but writes to a temporary database.
4. Tests: create temporary folders under os.tmpdir(), not inside server/.
5. Tests: assert that updateStatus refreshes updatedAt (use fake timers or another deterministic method, no sleeping), and that every sample due date is between 10 days before and 45 days after today.
6. server/src/repositories/order-repository.ts: list should be exposed as a plain method like the others, not as a better-sqlite3 transaction object. Keep the count and the page in one transaction.
7. server/src/db/sample-orders.ts: quantities stop at about 2,000. Spread them from about 10 to 15,000, still deterministic, with small and large orders in every status.

Then run npm run typecheck, npm run lint, npm test and npm run build. Report files changed, exact commands with real results, deviations, and anything you could not verify.

</details>

<details>
<summary>Codex reply to the fix prompt</summary>

##### Result

All seven review corrections are implemented. **Typecheck, lint and build passed.** The seed behavior passed separate verification, but the full Vitest run remains blocked by a sandbox error.

###### Files changed

| File | Correction |
|---|---|
| `package.json`, `package-lock.json` | Node range updated to `^22.18.0 \|\| >=24.0.0` |
| `server/src/db/seed.ts` | Transactional ID reset and empty environment variable defaults |
| `server/src/db/sample-orders.ts` | Deterministic quantities from 10 to 15,000 |
| `server/src/repositories/order-repository.ts` | Plain `list()` method retaining its transaction |
| `server/tests/database.test.ts` | OS temporary directory and deterministic timestamp assertion |
| `server/tests/seed.test.ts` | OS temporary directory and reset ID assertion |
| `server/tests/calendar-and-samples.test.ts` | Due-date bounds and quantity coverage per status |

###### Verification

Node v24.14.0, offline.

| Command | Actual result |
|---|---|
| `npm run typecheck` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `npm test` | 19 passed, 6 failed, exit 1 |
| `npm run build` | Passed, exit 0 |

All six seed tests failed before reaching application code because `tsx` encountered `uv_os_get_passwd returned ENOMEM` inside the Windows sandbox.

I separately ran the compiled seed command against a temporary database.

| Command | Verified result |
|---|---|
| `node server/dist/db/seed.js` | Created 30 orders with empty environment settings |
| `node server/dist/db/seed.js` again | Refused overwrite, existing data unchanged |
| `node server/dist/db/seed.js --reset --count 7` | Created seven orders starting at ID 1 |
| `node server/dist/db/seed.js --count N` | Rejected `0`, `1.5`, `12abc` and `-1` |
| `node server/dist/db/seed.js --reset` with forced insert failure | Original rows and ID sequence restored |

###### Deviations and outstanding verification

No implementation deviations. Full Vitest verification remains outstanding because the outside-sandbox approval request failed.

No installations, network access, commits or changes to `client/`.

**Plain-language summary:** Reset now restarts numbering safely, empty settings use sensible defaults, and sample quantities cover a wider range. The database behavior was verified directly. Six automated tests still need a working `tsx` environment.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 1 审查和验证（2026-12-21）

分支 `feat/database`，未提交。Codex 实现；Claude reviewer（claude-fable-5-2，新会话）独立审查；主会话重跑检查。修正用了 1 轮（上限 2）。

##### 审查结论：通过，没有必须改的问题
reviewer 逐条验证 C1–C10 成立；另故意改错 28 处，测试抓到 24 处。

##### 可选建议的处理（都由 Codex 改完，主会话看过 diff 并重跑）
1. Node 最低版本 22.13 → 22.18：eslint 10 带进来的 hookified、hashery 需要。**和批准的方案不同，要告诉用户**
2. `--reset` 后订单号从 1 开始
3. `DATABASE_PATH`、`BUSINESS_TIMEZONE` 为空时用默认值（原来会显示成功但没存下来）
4. 测试的临时文件夹改放系统临时目录
5. 补测试：改状态会更新 `updatedAt`；示例订单日期范围
6. `list` 改成普通方法，仍在同一个事务里
7. 示例数量改为 10–15,000（主会话提出，给任务 5 的优先级用）
没改：`addDays` 在负时区的测试；`list` 每次重新 prepare；没有 .env 时 seed 打印两行提示。都不影响结果。

##### 修正后的验证（主会话，Windows，Node 24.14.0）
- typecheck、lint、build 退出码 0；test 3 个文件 25 条通过
- 临时目录 `npm ci` 成功，0 个安全问题
- seed：30 张；再跑拒绝、退出码 1；`--reset --count 5000` 成功，ID 1–5000
- 修正前量过 5,000 张：第一页最慢 0.19 ms，最后一页 0.44 ms，汇总 0.73 ms（各 60 次，只量数据库）
- 两个连接同时改同一张：后一个拿旧状态去改，返回 undefined，没有覆盖

##### 没验证
- 无。C11 已在 PR 1 验证：Ubuntu 上 Node 22.24.0 和 24.24.0 四项检查都通过，各 25 个测试（run 50835170959，commit 1a774a7）

##### Codex 沙箱
第一次中途报 codex-windows-sandbox-setup.exe 找不到（事后文件在），原因未知；第二次在沙箱内 tsx 报 `uv_os_get_passwd returned ENOMEM`，6 条 seed 测试跑不了。沙箱外都通过。以后测试结果以主会话重跑为准。

##### 留给任务 2
- API 要校验分页参数（pageSize -1 会返回全部；page 0 等同第 1 页）
- 产品名要 trim；只有空格的名字数据库不拦
- 字数用 `[...name].length` 算，和 SQLite 的 length 一致
- 同状态改同状态要由状态规则拦下

</details>
