# Task 6: sign-in

2026-12-22. Plan: Claude Code (Claude Opus 5.6). Code: Codex (gpt-6.3-astra, low). Reviews: two new read-only Codex processes (gpt-6.3-astra, high).

**Prompts**

> 通过就 merge

*Translation: Merge if the checks pass.*

> 同意，开始

*Translation: Agreed, start.*

I made the later choices in question boxes: review with Codex now and with Claude in task 7, one more round to fix everything that was left, and always clear the password after a failed attempt.

**Output.** The sign-in endpoint and page, protection for all order endpoints, the attempt limit, the demo account and tests (117 client and 140 server in total).

**How it was used**

- Claude opened the app in Chrome and found that the Back button could show orders after signing out. The automated tests had not caught this.
- The reviews found problems that Claude's checks had missed. After a change of user, a cached page briefly kept the previous user's orders. Two correct sign-ins at the same time, or a lost connection during sign-in, could lock a user out.
- The first review said the password should also be cleared when the username is empty. Claude disagreed and asked me. I chose to always clear it.
- The last round of fixes was checked by Claude, not by a third review. A different model reviewed sign-in again in [task 7](task-7.md).

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

The user approved this plan on 2026-12-22. Implement it now without asking for approval again. The Claude session that sent this brief owns the task record, the independent review, commits and pull requests: do not start a reviewer and do not edit files outside this repository.

You are implementing Task 6 (sign-in) of a production order dashboard. Read README.md, DESIGN.md, server/src, client/src and both test folders first and follow the existing style and layering. jose and express-rate-limit are already installed; do not install anything else, use the network, commit, push or edit DESIGN.md. Never print or log a password, hash, secret or token.

Goal: nobody can read or change orders without signing in. One kind of user, no registration, no password reset, no roles, no refresh token.

Server:
- Table users in schema.ts: id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL, STRICT, CREATE TABLE IF NOT EXISTS so existing databases gain it on startup.
- domain/password.ts: async scrypt from node:crypto with N=32768, r=8, p=3, a 16-byte random salt, a 32-byte key and maxmem of 64 MiB. Store the parameters, salt and key in one string so they can change later. Compare with timingSafeEqual. A malformed stored hash fails as an internal error, not as a match.
- POST /api/auth/login with a strict JSON body: username (trimmed, 1 to 50 characters) and password (1 to 200 characters, never trimmed). Success: 200 { token, user: { username } } with Cache-Control: no-store. Wrong password and unknown user return the same 401 INVALID_CREDENTIALS "The username or password is incorrect."; for an unknown user still run scrypt once against a fixed dummy hash so the time is similar. Invalid shape: the usual 400.
- Token: jose, HS256, subject = user id, username claim, issued-at, 8 hours, fixed issuer and audience. Verification allows only HS256 and checks issuer, audience, expiry and claim types.
- middleware/require-auth.ts: requires "Authorization: Bearer &lt;token>" and returns 401 UNAUTHENTICATED "Sign in to continue." with a WWW-Authenticate header for anything missing or invalid. An unexpected internal error must stay a 500. Apply it to all of /api/orders before the JSON body is parsed, so an unauthenticated request never reaches validation or the database.
- Limit failed logins with express-rate-limit: 10 failures in 15 minutes per IP, successful logins do not count, 429 TOO_MANY_ATTEMPTS "Too many sign-in attempts. Try again in a few minutes." in our error format with Retry-After. Requests over the limit must not run scrypt. Do not enable trust proxy. Create the limiter inside createApp so tests do not share counts.
- config.ts: JWT_SECRET. In production (NODE_ENV=production) it is required and at least 32 characters, otherwise startup stops with a clear message that does not show the value. Outside production, if it is empty, generate a random secret per process and log that sessions end when the server restarts; if it is set but shorter than 32 characters, stop as well. The seed command must not need JWT_SECRET.
- seed.ts: also create the demo account manager. Keep its password in one place in the seed code, long and not a common password, and document it in README.md as a demo account. Create it only if that username does not exist, never change an existing one, and do it even when the command then refuses to overwrite existing orders. --reset replaces orders only. With NODE_ENV=production skip the account and say so.
- createApp gets what it needs as arguments so tests stay in memory. Keep all other API behaviour identical.

Client:
- stores/auth.ts: token and username, kept in sessionStorage under one key. Restore on startup, ignore damaged data, and keep working when sessionStorage throws. Functions signIn and signOut.
- api/http.ts: order requests send the Authorization header; login does not. A 401 on an order request ends the session, but only if the token that request used is still the current one: a late 401 from an earlier session must not sign out the new one. Avoid an import cycle between http, store and router.
- Ending a session clears the order data. A response that arrives after sign-out must not put old rows, counts, notices or errors back. The next user starts with priority sort, page 1 and no filter.
- Router: /login is public; every other route including the not-found page needs a session. Without one go to /login; with one /login goes to /orders. After signing in always go to /orders. Protected content must not render before the redirect. Going back after sign-out must not show orders.
- LoginView.vue: outside AppLayout, a white card centred on the grey background, at most --container-dialog wide. App name, h1 "Sign in", labelled Username (autocomplete="username", autocapitalize off, spellcheck off) and Password (autocomplete="current-password"), and a full-width 44px "Sign in" button. Required fields show their own errors as in OrderFormDialog. One submit at a time, with "Signing in..." while busy. After a failure keep the username, clear the password, show the message with role="alert" and focus the password, or the first invalid field. After an expired session show "Your session has ended. Sign in again." Signing out by hand shows no message. Focus Username on arrival.
- After sign-in move focus to main#content. Set the document title for the login page.
- AppHeader: the username (from 768px) and an outline "Sign out" button on the right. It must fit at 320px together with Menu and the page title.
- Use only tokens from DESIGN.md.

Docs: .env.example gets JWT_SECRET with a comment and a node one-liner to create one, left empty. README.md: how to seed and sign in with the demo account, the login endpoint, the 401 and 429 errors, a curl example that signs in first, and a short security section with the honest limits: sessionStorage can be read by injected scripts and production should use an httpOnly cookie; signing out does not revoke a token that was copied, which lasts up to 8 hours; the attempt counter is in memory, per process and shared by users behind one address; HTTPS is required in production. Update the status note.

Tests:
- Password: right, wrong, two hashes of one password differ, malformed hash.
- Login: success, wrong password and unknown user give the same body and both run scrypt, username case, validation, strict body, no secret in any response or log.
- Every order endpoint rejects a missing, malformed, expired, wrong-secret, wrong-issuer, wrong-audience, tampered and alg "none" token without touching the database, and invalid JSON without a token is 401.
- Limit: ten failures then 429 without scrypt; successes do not count.
- Config: production and development cases. Seed: account created once, existing password kept, account added when orders exist, skipped in production.
- An existing database without users opens and keeps its orders.
- Client: redirects both ways, restore and damaged storage, sign-in success and each failure, one submit, expired session, late 401 from an old session, sign-out while a list and a status change are loading, and no old rows for the next user.
- Existing tests: sign in through one shared helper. Their assertions may change only to include the Authorization header; list old and new versions. Do not loosen any assertion.

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build from the repository root. Seed tests may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. You cannot open a browser; Claude will check the pages. Report files changed, exact commands with real results, any deviation from this brief with the reason, any design value DESIGN.md lacks, and anything you could not verify.

</details>

<details>
<summary>Codex reply</summary>

Implemented Task 6 sign-in across the server, client, documentation and tests. All order endpoints now require authentication before JSON parsing or database access.

###### Verification

| Root command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 232 passed, 7 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All 104 client tests passed. On the server, 128 tests passed. The seven failures were seed subprocess tests affected by the sandbox’s `uv_os_get_passwd` ENOMEM error. I did not work around it.

###### Files changed

- **Server** — `app.ts`, `config.ts`, `index.ts`, `db/schema.ts`, `db/seed.ts`, and new password, authentication middleware, user repository and login route modules.
- **Client** — `App.vue`, `api/http.ts`, `AppHeader.vue`, `router/index.ts`, `stores/orders.ts`, and new `stores/auth.ts`, `stores/session.ts` and `LoginView.vue`.
- **Tests** — Updated existing client and server tests and added authentication tests and shared session helpers.
- **Documentation** — `README.md` and `.env.example`.

###### Existing assertion changes

| Previous | Updated |
|---|---|
| GET `{ method: 'GET' }` | `{ method: 'GET', headers: authorization }` |
| POST/PATCH `{ 'Content-Type': 'application/json' }` | `{ 'Content-Type': 'application/json', ...authorization }` |

Existing server assertions were preserved. Requests now use an authenticated test client. No assertions were loosened.

###### Remaining verification

- **Seed execution** — Blocked by the sandbox error. The existing-database migration test passed.
- **Browser checks** — Left to Claude as requested, including the 320px header layout and visual focus behaviour.
- **Design** — No missing design values identified. `DESIGN.md` was untouched.
- **Implementation detail** — Session persistence lives in a separate `stores/session.ts` module to prevent an HTTP/store import cycle.

No dependencies were installed, network used, commits created, or pull requests opened. Task records and independent review remain with Claude.

</details>

<details>
<summary>Fix prompt, round 1</summary>

Claude ran your work outside the sandbox: 239 tests, type check, lint and build pass, and the token, limit, timing, seed and configuration checks behave as asked. Fix the items below. The same limits apply: this repository only, no installs, no network, no commits, do not edit DESIGN.md, never print a secret.

1. Back after sign-out shows orders (confirmed in Chrome). A page restored from the back/forward cache keeps its old in-memory session: open /orders, load /login in the same tab (a full page load, which redirects to /orders), sign out, press Back. The old document returns with 20 orders and a working token. On `pageshow` with `event.persisted`, compare the stored session with the one in memory. If the token is the same, do nothing. If nothing is stored, end the session at once, without the "session has ended" message. If another session is stored, reload the page, so an old view never shows a mix of two sessions. Keep this in one place and remove the listener if it is registered in a component. Test all three cases.

2. After signing in on a phone, focusing main#content scrolls the header and the Menu button out of view. Focus it without scrolling.

3. Layering. The project is routes, services, domain, repositories, and the approved plan listed services/auth-service.ts and routes/auth.ts. Now routes/login.ts reads the repository itself and middleware/require-auth.ts issues tokens.
   - services/auth-service.ts: createAuthService(users, key) with login(username, password) and verify(token). It owns the dummy hash, the token claims and the jose calls.
   - routes/auth.ts: a router with the body schema and the no-store header, like routes/orders.ts.
   - middleware/require-auth.ts: only reads the header, calls verify and returns 401.
   - Domain errors such as wrong credentials go through the existing error handler, like the order errors.
   - createApp still receives everything it needs and the limiter is still created inside it.

4. config.ts: remove the module-level `temporary` value. jwtKey is called once at startup, so return a new random key and warn. Adjust its test to that behaviour and list the change.

5. Login form:
   - While signing in, use readonly inputs and aria-disabled on the button, as OrderFormDialog does, so focus is not lost. Keep one submit at a time.
   - Show `fields` from a 400 response next to the matching input and focus the first one. If no field matches, show the message. Give username and password useful messages in the server schema.
   - Screen readers must hear the ended-session message when focus lands on Username: link it with aria-describedby, together with the field error when there is one.
   - Use the same label spacing as OrderFormDialog (space-y-1).

6. Import order: follow the existing files, packages first, then project modules, in every file you touched, tests included. No unrelated reordering.

7. README.md:
   - Put sign-in in short numbered steps, with the username and demo password on their own line in a code block that is easy to copy. Say it is a local demo account.
   - List the login endpoint as a bullet with the other endpoints and the 401 and 429 errors with the other errors.
   - Replace the curl example with two plain commands: one that signs in with the username and a password placeholder, one that uses a token placeholder. No jq, no shell functions.
   - Write Security as a short bullet list. Keep every honest limit that is there now.
   - Mention JWT_SECRET where .env is explained.

Keep everything else unchanged and do not loosen any assertion. Run npm run typecheck, npm run lint, npm test and npm run build. Report the files changed, real results, changed assertions (old and new) and anything not done.

</details>

<details>
<summary>Codex reply, round 1</summary>

Implemented all seven requested fixes.

###### Results

- Cached pages now reconcile sessions on `pageshow`, preserving matching sessions, silently signing out missing sessions and reloading changed sessions.
- Post-login focus uses `preventScroll: true`.
- Authentication follows the routes, services, domain and repositories structure.
- Development JWT keys are generated fresh on each `jwtKey()` call.
- Login supports accessible field errors, readonly inputs and focus-preserving submission.
- Import ordering and README instructions are updated.

###### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 238 passed, 7 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All 110 client tests passed. Server tests had 128 passes and seven seed subprocess failures caused by the known sandbox `ENOMEM` issue. No workaround was attempted.

###### Changed assertions

Only the requested configuration assertion was replaced.

- **Old** — Two development `jwtKey()` calls return the same key.
- **New** — Both keys contain 32 bytes, their contents differ, and two warnings are issued.

Added six regression tests and additional accessibility and focus assertions. No existing assertion was loosened.

###### Files changed in this revision

- **Server:** `app.ts`, `config.ts`, `db/seed.ts`, `domain/auth-errors.ts`, `middleware/error-handler.ts`, `middleware/require-auth.ts`, `services/auth-service.ts`, and `routes/login.ts` renamed to `routes/auth.ts`.
- **Client:** `App.vue`, `AppHeader.vue`, `router/index.ts`, `stores/orders.ts`, `stores/session.ts`, `LoginView.vue`.
- **Tests:** Server `auth` and `orders`; client `auth`, `OrdersPage`, `OrdersView`, `http`, `navigation` and `orders`.
- **Documentation:** `README.md`.

###### Remaining verification

Chrome back/forward cache behaviour, phone scrolling and actual screen-reader announcements still require browser verification by Claude. The seven seed tests also require execution outside the sandbox.

`DESIGN.md` was untouched. No installs, network access or commits were performed.

</details>

<details>
<summary>Review request, round 1 (Chinese)</summary>

**English translation**

Independent review request: task 6, sign-in

Read only: do not change files, commit or use the network. Write the result in Chinese. Do not print the content of any password, key or token.

- Repository: [repository], branch feat/sign-in, changes not committed. Baseline main = b12e281 (`git diff main`; find new files with `git ls-files -o --exclude-standard`)
- The user's words: “Agreed, start”. The approved plan is task-6-plan.md in the same folder: goal, out of scope, decisions 1–7, acceptance criteria S1–S14 and the instructions to Codex
- Notes on the original task: requirements.md (bonus item: “basic sign-in, for example JWT, to protect the API”; code quality looks at modularity, naming, error handling, DRY and SOLID)
- Design rules: DESIGN.md in the repository root. Screenshots: screenshots/task-6-round-2/. Before the change: screenshots/task-5-round-3/
- Test evidence: evidence/task-6-*.log
- Security checklist: [local path] (user input, sign-in and permissions, abuse, keys, dependencies and configuration)
- Limits set by the user: decisions 1–6 in the plan are approved, so do not report them as problems. Do not report missing features that are out of scope

Please:
1. Start from the requirements and check S1–S14 one by one. Run what you can yourself. The review is read only, so write “not run” for tests that need to write files.
2. Look for missed cases: getting around sign-in, old data after a change of user, concurrency and retry, error messages, old databases, configuration, whether a reader can sign in by following the README, and whether the tests can really catch problems.
3. Report only problems that affect correctness, requirements, data, security or use. For each, write which criterion it breaks, where, how to reproduce it, the consequence, the smallest change and whether this change introduced it. List uncertain points as “to be confirmed”. For problems that existed before and did not get worse, make a note only.
4. Begin with the reviewer's tool and model and the material read. The conclusion can only be pass / changes needed / not enough evidence. Finish with a few plain sentences.

**Original**

#### 独立审查请求：任务 6 登录

只读，不改文件、不提交、不联网。用中文写结果。不要输出任何密码、密钥或 token 的内容。

- 仓库：[repository]，分支 feat/sign-in，改动未提交；基线 main = b12e281（`git diff main`，新文件用 `git ls-files -o --exclude-standard` 找）
- 用户原话：“同意，开始”（批准的方案是同目录的 task-6-plan.md：目标、不做、决定 1–7、完成标准 S1–S14、给 Codex 的指令）
- 题目原文整理：requirements.md（加分项“基本登录验证（例：JWT）保护 API”；代码质量看模块化、命名、错误处理、DRY、SOLID）
- 设计规则：仓库根 DESIGN.md；截图：screenshots/task-6-round-2/；改前：screenshots/task-5-round-3/
- 验证证据：evidence/task-6-*.log
- 安全核对清单：[local path]（用户输入、登录和权限、滥用、密钥、依赖和配置这几类）
- 用户定的限制：方案“需要你留意的决定”1–6 已批准，不当作问题报；不做的范围不报缺少

请做：
1. 从需求出发逐条核对 S1–S14，能自己跑的检查自己跑（只读，不能写文件的测试写“没跑”）。
2. 找漏掉的情况：绕过登录、换用户后的旧数据、并发和重试、出错提示、旧数据库、配置、README 照做能不能登录、测试是否真的能抓到问题。
3. 只报影响正确性、需求、数据、安全或用户使用的问题；每个写清违反哪条、位置、怎么复现、后果、最小修改范围、是不是这次引入的。把握不高的列“待确认”。原本就有、没被放大的只记录。
4. 开头写审查者的工具和型号、看了哪些材料，结论只能是：通过 / 需要修改 / 证据不足。最后几句大白话。

</details>

<details>
<summary>Codex review, round 1 (Chinese)</summary>

**审查者**：OpenAI Codex，GPT-6（当前会话未提供更细的型号标识）。  
**审查材料**：已批准的 `task-6-plan.md`、`requirements.md`、项目事实卡、`DESIGN.md`、安全核对清单、相对 `main` 的 23 个改动文件、13 个新文件、改前改后截图及全部 6 份验证日志。

#### 审查结论：需要修改

发现 **4 个本次引入的问题**，其中两个建议在合并前优先修复。另外有一组测试覆盖缺口。

没有发现订单 API 可以直接绕过登录。已批准的决定 1–6 和明确排除的功能，均未作为缺陷。

##### 一、需要修改的问题

###### 1. 高优先级｜换人登录后，浏览器返回旧页面仍保留上一人的订单

**违反 S8、S9。本次引入，已复现。**

位置：session.ts:32–36、App.vue:8–10、http.ts:34。

**复现步骤**

1. 用户 A 登录并加载订单。
2. 在同一标签页中离开该页面，让浏览器保留旧页面缓存。
3. 退出并登录用户 B。
4. 返回 A 的缓存页面，延迟新页面加载。

当前代码发现登录身份变化后，只调用 `location.reload()`，没有立即清除 A 的内存会话和订单。

我用实际 Vue 组件、Pinia 和 jsdom 模拟页面恢复，观察到：

- 已经发起重新加载，但旧用户名和订单行仍在页面中。
- 内存里仍是 A，浏览器存储里已经是 B。
- 此时让 A 的旧请求返回 401，B 的登录记录也被删除。

现有 auth.test.ts:133–141 甚至明确断言重新加载前仍保留旧身份，因此抓不到这个问题。

**后果**：换人后可能短暂显示旧数据，旧请求还可能让新用户掉线。真实浏览器中闪现持续多久待确认，内存状态和错误清除新会话的问题已经复现。

**最小修改范围**：调整 `reconcileSession`，发现身份不一致时立即使旧内存会话失效、隐藏受保护页面、清空订单，同时保留浏览器中属于新用户的登录记录，再重新加载。补充重新加载尚未完成时的测试。

###### 2. 中优先级｜并发登录会提前触发限流，并持续锁住正确登录

**违反 S4。本次引入，已复现。**

位置：app.ts:17–25。

同一地址先登录失败 9 次，然后提交正确登录。使用独立的应用实例做串行和并发对照，结果如下。

| 操作 | 串行提交 | 同时提交 |
|---|---|---|
| 第一次正确登录 | 200 | 200 |
| 第二次正确登录 | 200 | 429 |
| 两次结束后等待 500ms，再正确登录 | 200 | 429 |

并发组最后一次响应仍要求等待约 897 秒。

原因是限流器先增加计数，响应成功后才扣回。并发期间被挡下的 429 又留在了失败计数中。

**后果**：实际只输错 9 次，之后全部输入正确，也可能被锁住接近 15 分钟。

批准的决定允许共用地址互相影响，但没有批准将未执行密码验证的请求算成一次密码错误。

**最小修改范围**：调整登录限流的计数方式，区分正在处理的请求、实际失败和已被拦截的请求，保留超限时不执行密码计算的保护。增加上述并发回归测试。

###### 3. 中优先级｜损坏的登录记录可能让页面陷入错误重试

**违反 S7，以及方案中忽略损坏存储的要求。本次引入，已复现。**

位置：session.ts:6–16、auth.ts:6–13、http.ts:24–30。

**复现步骤**

在浏览器存储中保留结构正确的会话对象，但将认证字段损坏为不含空白的非 ASCII 内容，然后刷新订单页。

实际结果：

- 客户端认为已经登录，进入订单页。
- 浏览器无法构造该请求头，请求没有到达服务器。
- 页面提示网络错误，点击 Retry 仍然失败。
- 主动访问 `/login` 又被送回订单页。

**后果**：用户会误以为网络有问题，需要手动退出才能恢复。没有发现因此取得订单数据的情况。

**最小修改范围**：在恢复存储和接受登录响应时，共用严格的认证字段格式检查，拒绝无法组成合法 JWT 请求头的内容。补充损坏记录的测试。

###### 4. 低优先级｜用户名为空时提交，密码没有清空

**违反 S10。本次引入，已复现。**

位置：LoginView.vue:30–39。

用户名留空或只输入空格，填写密码后提交。页面正确提示用户名错误，也正确移动焦点，但密码仍然保留。

本地校验失败分支提前返回，跳过了后面的密码清空逻辑。

**后果**：与批准的“出错后用户名保留，密码清空”行为不一致。

**最小修改范围**：在本地校验失败的返回分支清空密码，保留第一错误字段的焦点。增加只缺用户名的测试。

##### 二、S1–S14 逐条核对

| 标准 | 结果 | 核对依据 |
|---|---|---|
| S1 订单接口保护 | 通过 | 独立检查 27 个无效认证组合，全部 401，数据库变化为 0。未登录的错误 JSON 也返回 401。 |
| S2 登录与错误一致性 | 通过 | 正确登录 200，错误密码和不存在账号均为相同 401。两组各测 4 次，耗时分别为 186–214ms、184–191ms。 |
| S3 凭据保护 | 通过 | 数据库保存带独立盐的哈希，正常登录、失败响应及现有日志未发现敏感内容泄露；登录响应禁止缓存。 |
| S4 登录限流 | **需要修改** | 串行情况符合要求，并发情况提前锁定，见问题 2。 |
| S5 配置与生产限制 | 通过 | 独立验证生产环境拒绝缺失、过短和全空白配置，开发环境可生成临时配置并提醒。 |
| S6 旧数据库与 seed | 通过 | 用 `main` 的旧 schema 在内存升级，原订单保持不变。重复 seed、生产跳过账号、reset 保留账号均符合要求。 |
| S7 路由保护 | **需要修改** | 正常双向跳转通过。损坏的登录记录处理不完整，见问题 3。 |
| S8 刷新、退出、换人 | **需要修改** | 正常刷新和退出通过。浏览器缓存恢复后仍保留旧身份，见问题 1。 |
| S9 过期与迟到请求 | **需要修改** | 普通页面内切换会话通过。跨缓存页面的旧 401 可以影响新登录，见问题 1。 |
| S10 提交与错误处理 | **需要修改** | 重复提交、断网、401、429、500 均符合预期。缺用户名时密码未清空，见问题 4。 |
| S11 无障碍 | 部分验证 | 标签、自动填充属性、键盘焦点、错误关联及过期提示符合方案。未使用真实读屏软件和密码管理器验证。 |
| S12 响应式与设计 | 通过 | 对照 1440、1024、768、375、320 截图及设计变量，未见新增遮挡、横向溢出或工作区缩小。 |
| S13 原功能回归 | 通过 | 原测试断言未见放宽。现有回归日志覆盖分页、排序、筛选、状态更新、失败重试和长内容。 |
| S14 整体验证 | 证据不足 | 类型检查和 lint 独立通过。已有测试与构建成功记录，但缺少生产依赖审计结果，以及当前分支的远端 CI 结果。 |

##### 三、测试是否真的能抓到问题

现有测试覆盖了多数核心行为，但 `evidence/task-6-mutations.log` 有 **28 次故意改坏代码的检查，其中 5 次没有被测试发现**。

| 故意引入的错误 | 现有测试结果 | 最小补充范围 |
|---|---|---|
| 签发的凭据永不过期 | 未抓到 | 检查签发结果必须有过期时间 |
| 有效期变成 80 小时 | 未抓到 | 检查有效期严格为 8 小时 |
| 接受没有过期时间的凭据 | 未抓到 | 增加缺少过期声明的拒绝测试 |
| 登录请求错误携带已有认证信息 | 未抓到 | 在已经存在会话的条件下检查登录请求 |
| 退出后没有清除浏览器存储 | 未抓到 | 退出后直接检查持久化记录并模拟刷新 |

位置主要在 server/tests/auth.test.ts 和 client/tests/auth.test.ts。

这些是**测试覆盖缺口**。当前实现的 8 小时有效期、过期检查和正常退出清理均有正确实现，不能将这五项直接算成五个实际产品故障。

另外，原有订单测试的变化已经逐项对照：

- 前端原有 GET、POST、PATCH 请求断言增加认证请求头，保留原方法、地址和请求体检查。
- 后端由直接请求应用改成通过已登录的共享客户端请求，原有状态码与业务断言保留。
- 未发现为了让测试通过而删除原业务断言的情况。

##### 四、安全、README 与设计核对

###### 安全检查

- 用户查询使用参数化 SQL，用户名通过 Vue 文本插值显示。
- 三个订单接口共用服务端认证中间件，位于 JSON 解析之前。
- 签名算法、签发者、接收者及过期时间均有检查。
- 密码使用方案指定的异步 scrypt 参数，独立验证了正确、错误、不同盐和损坏哈希。
- 新依赖来自 npm 官方仓库，锁文件固定了实际版本和完整性信息。
- 未发现新增宽松跨域设置、关闭 TLS 验证或将服务端签名配置带入客户端的改动。

限流和会话隔离的例外已列为问题 1、2。

###### README

演示账号资料与 seed 实现一致。已有订单时，seed 虽然返回非零退出码，但确实能先补建账号，且不会覆盖原订单。

**原有问题，仅记录**：`main` 的 README 已经缺少首次安装依赖的步骤，当前版本仍然缺少。全新克隆仓库后，没有安装依赖就直接执行文档中的 seed 和启动命令，无法完成登录。建议在 README 的运行说明前补充支持的 Node 版本及 `npm ci`。

另建议说明旧数据库补建账号时出现拒绝覆盖订单的提示是预期行为，避免评审误以为必须执行 reset。

###### 界面增量检查

对照 DESIGN.md 和两轮截图，登录卡片、44px 主按钮、顶栏退出按钮、用户名显示断点、错误状态、加载状态及窄屏布局符合现有设计规则。

改前和改后截图使用的订单数量不同，因此只能确认布局和控件变化，不能视为完全相同数据下的像素对照。

##### 五、实际验证与未完成

**本次独立运行且退出码为 0 的检查**

```text
git diff main --check
node node_modules/typescript/bin/tsc --noEmit -p server
node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p client
node node_modules/eslint/bin/eslint.js . --no-cache
```

另通过 Node.js 24.14.0 的内存执行方式加载实际源码，使用内存 SQLite、模拟 HTTP 请求以及 Vue、Pinia、jsdom 检查登录、认证、配置、旧数据库、并发、重试和页面状态。没有启动联网服务。

**已有证据**

- `task-6-checks.log` 记录前端 110 项、后端 135 项测试通过，构建成功。
- `task-6-api.log` 记录 API 检查通过。
- `task-6-browser.log` 有一次历史返回检查失败。
- `task-6-regression.log` 后续记录退出后返回的首帧检查通过，但没有证明换人后重新加载完成前的旧页面已经清空。

**未完成**

- **未做**：完整 `npm test`、`npm run build` 和真实磁盘 seed 重跑。这些操作可能写入文件，与本次只读要求冲突。
- **未做**：`npm audit --omit=dev`、远端 CI 查询及从全新克隆开始的安装验证。本次禁止联网，现有六份日志也没有完整审计结果。
- **待确认**：真实浏览器换人后缓存页面的闪现时间，以及真实读屏软件、密码管理器的识别效果。
- **未做**：修改代码、提交、推送或更新审查记录。全程遵守只读要求。

##### 大白话说明

登录这道门基本装好了，没有登录的人不能直接查看或修改订单。

现在最需要修的是两件事。第一，换人使用电脑后，按浏览器返回可能还会看到上一个人的页面。第二，两个正确登录同时发生时，系统可能误以为有人连续输错密码，把人锁住。

这两处修好，再补上损坏登录记录、密码清空和测试覆盖，才适合进入合并前检查。

</details>

<details>
<summary>Fix prompt, round 2</summary>

An independent review found the problems below; Claude checked each against the code. This is the last planned fix round, so test each one. The same limits apply: this repository only, no installs, no network, no commits, do not edit DESIGN.md, never print a secret.

1. A cached page of a previous user stays alive until the reload finishes. In reconcileSession, when another session is stored, first end the in-memory session so the protected page and the order data are gone in the same frame, then reload. Do not remove or change the stored session: it belongs to the new user. A late 401 from a request the old page sent must not remove it either. Replace the current test that expects the old identity to remain before the reload with one that checks: no rows and no username, storage unchanged, reload called once, late 401 harmless. List the old and new assertion.

2. The login limiter counts the wrong things. express-rate-limit adds one when a request starts and takes it back only when the response counts as successful, so a blocked 429 stays counted. After 9 wrong passwords, two correct sign-ins at the same time lock the address for the rest of the window. Count only real failures: use requestWasSuccessful so that only a 401 keeps its count. Requests in progress still count while they run, on purpose, because otherwise parallel guesses would pass the limit. Keep: ten wrong passwords, then 429 without scrypt. Tests: 9 failures, two parallel correct sign-ins, then a correct sign-in succeeds; and more than ten parallel wrong passwords never run scrypt more than ten times. Check in the installed version that the decrement also runs for blocked requests, and tell me if it does not.

3. A damaged stored token such as "é" cannot be sent as a header, so the page shows a network error and /login redirects back to it. Accept only the compact JWT form, three non-empty base64url parts separated by dots, when restoring and when accepting a login response. Use one shared check. Update the test helpers' fake tokens to that form.

4. Add tests that fail when: the issued token has no expiry or not exactly 8 hours; a token without exp is accepted; a login request made while a session exists carries an Authorization header; signing out leaves the session in sessionStorage.

5. README.md: a new reader cannot start from it. Before the seed command, state the supported Node versions from package.json and `npm ci`. In the sign-in part, say that when orders already exist the seed command still adds the account, prints that orders already exist and exits with an error, and that this is expected; `--reset` is not needed for the account. Update the description of the attempt limit if it is no longer exact.

Not a problem, leave as is: when the username is empty, the typed password stays, because nothing was sent.

Do not loosen any assertion. Run npm run typecheck, npm run lint, npm test and npm run build. Report the files changed, real results, changed assertions (old and new) and anything not done.

</details>

<details>
<summary>Codex reply, round 2</summary>

Implemented all five review items. All new regression tests passed.

###### Results

- Cached pages clear the previous identity and order data before reloading. The replacement session survives late 401 responses.
- The login limiter retains only 401 failures. Pending requests still reserve slots.
- Stored sessions and login responses share strict compact JWT format validation.
- Added tests for eight-hour expiry, missing expiry, login headers, sign-out storage cleanup and concurrent login attempts.
- Updated README setup instructions, seed behaviour and attempt-limit documentation.

**Limiter verification:** Installed `express-rate-limit` 8.7.6 registers its response-finish callback before rejecting over-limit requests. The decrement therefore runs for blocked 429 responses. Both concurrency tests passed.

###### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 242 passed, 7 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All 112 client tests passed. Server tests had 130 passes and seven seed subprocess failures caused by the known sandbox `ENOMEM` issue.

###### Changed assertion

| Previous | Replacement |
|---|---|
| Cached session retains the previous username before reload. | Username is undefined and rows are empty when reload starts. Replacement storage remains unchanged, reload occurs once, and a late 401 cannot remove the replacement session. |

All other existing assertions were preserved.

###### Files changed

- `client/src/stores/session.ts`
- `client/src/stores/auth.ts`
- `client/tests/session.ts`
- `client/tests/auth.test.ts`
- `server/src/app.ts`
- `server/tests/auth.test.ts`
- `README.md`

###### Remaining verification

The seven seed tests require execution outside the sandbox. Actual Chrome back/forward cache behaviour remains unverified in a browser.

The empty-username password behaviour was left unchanged. No installs, network access, commits or `DESIGN.md` edits were performed.

</details>

<details>
<summary>Review request, round 2 (Chinese)</summary>

**English translation**

Round 2 independent review: fixes to task 6, sign-in

Read only: do not change files, commit or use the network. Write the result in Chinese. Do not print the content of any password, key or token. You took no part in the implementation or in the round 1 review.

- Repository: [repository], branch feat/sign-in, changes not committed. Baseline main (`git diff main`; new files with `git ls-files -o --exclude-standard`)
- Material in this folder: task-6-plan.md (acceptance criteria S1–S14; decisions 1–6 are approved by the user), task-6-review-codex.md (round 1 review), codex/task-6-fix-1.md and codex/task-6-fix-2.md (instructions for the two rounds of fixes), screenshots/task-6-round-3/
- Not a problem: number 4 of round 1 (the password stays when the username is empty). “Error” in the plan means a failure after sending, and no request is sent here. The user will make the final decision
- In the sign-in limit, “requests in progress also take a slot” is intended. Otherwise many requests at the same time could get around the limit

Look only at what was fixed and what it affects:
1. Are problems 1, 2 and 3 of round 1 really fixed? Do the fixes cause new problems (a cached page after a change of user, during the reload, two sessions, old requests, concurrency and 400/500 in the limit, whether the token format check can reject a valid token)?
2. Can the new tests really catch the matching problems?
3. Can a new reader install and sign in by following the README?
Run what you can. For tests that write files, write “not run”.

Report only problems that affect correctness, requirements, data, security or use: where, how to reproduce, consequence, smallest change, and whether this change introduced it. List uncertain points as “to be confirmed”.
Begin with the reviewer's tool and model and the material read. The conclusion can only be pass / changes needed / not enough evidence. Finish with a few plain sentences.

**Original**

#### 第 2 轮独立审查：任务 6 登录的修正

只读，不改文件、不提交、不联网。用中文写结果。不要输出任何密码、密钥或 token 的内容。你没有参与实现，也没有参与第 1 轮审查。

- 仓库：[repository]，分支 feat/sign-in，改动未提交；基线 main（`git diff main`，新文件用 `git ls-files -o --exclude-standard`）
- 本目录材料：task-6-plan.md（完成标准 S1–S14，决定 1–6 已由用户批准）、task-6-review-codex.md（第 1 轮审查）、codex/task-6-fix-1.md 和 codex/task-6-fix-2.md（两轮修正的指令）、screenshots/task-6-round-3/
- 不当作问题：第 1 轮的问题 4（用户名为空时密码保留）。方案说的“出错”指送出后失败，这里没有送出请求；会由用户最后决定
- 登录限流里“正在处理的请求也占名额”是有意的，否则同时发很多请求就能绕过上限

只看修过的地方和它影响到的地方：
1. 第 1 轮的问题 1、2、3 是否真的修好，会不会引出新问题（换人后缓存页面、刷新期间、两个会话、旧请求、限流的并发和 400/500、token 格式检查会不会挡掉合法 token）。
2. 新增测试是否真的能抓到对应的问题。
3. README 的安装和登录步骤，新读者照做是否走得通。
能自己跑的就跑；会写文件的测试写“没跑”。

只报影响正确性、需求、数据、安全或用户使用的问题：位置、怎么复现、后果、最小修改范围、是不是这次引入的。把握不高的列“待确认”。
开头写审查者的工具和型号、看了哪些材料，结论只能是：通过 / 需要修改 / 证据不足。最后几句大白话。

</details>

<details>
<summary>Codex review, round 2 (Chinese)</summary>

**审查者**：OpenAI Codex，GPT-6（当前会话未提供更细的型号标识）。  
**审查材料**：项目事实卡、`task-6-plan.md`、第 1 轮审查报告、两轮修正指令、`feat/sign-in` 相对 `main` 的相关改动及新文件、第 3 轮相关截图、已安装的限流和 JWT 依赖源码。

#### 审查结论：需要修改

第 1 轮的三个原始复现案例均已修好。但复查发现 **2 个已复现的问题、1 个待确认的会话隔离问题**。

##### 一、需要修改的问题

###### 1. 中优先级｜登录请求中途断开，限流名额没有归还

**涉及 S4，与本次登录功能一起引入，第二轮修正后仍存在。**

位置：server/src/app.ts:17–27。

**复现步骤**

1. 同一地址连续登录失败 9 次。
2. 第 10 次提交正确登录。
3. 在服务器完成验证之前断开请求。
4. 等服务器完成验证，再次正确登录。

使用实际 Express 应用、限流器和模拟 HTTP 连接复现，结果如下。

| 检查 | 实际结果 |
|---|---|
| 前 9 次失败 | 全部 401 |
| 第 10 次请求断开 | 收到 `close` 事件 |
| 第 10 次密码验证 | 成功完成 |
| 再次正确登录 | **429** |

已安装的 `express-rate-limit` 在当前配置下，通过响应的 `finish` 事件归还名额。连接提前断开时，可能只有 `close`，没有 `finish`。

**后果**：用户实际上只输错了 9 次，正确登录时碰上断网或关闭页面，仍可能被锁到当前窗口结束。

**最小修改范围**：调整登录限流的名额释放逻辑，覆盖连接提前关闭的情况，同时保留正在验证的请求占用名额的保护，避免重复归还。补充断开连接的回归测试。

###### 2. 低优先级｜跨秒签发时，有效期可能多出一秒

**涉及批准的 8 小时有效期和新增测试。本次登录实现引入，第二轮新增断言使其可能表现为偶发测试失败。**

位置：

- server/src/services/auth-service.ts:17–19
- server/tests/auth.test.ts:57–60

当前代码分别调用 `setIssuedAt()` 和 `setExpirationTime('8h')`。核对已安装的 `jose` 源码，两次调用各自读取当前时间。

我用内存时钟模拟两次读取恰好跨秒。

| 场景 | 有效期 |
|---|---:|
| 两次读取在同一秒 | 28,800 秒 |
| 两次读取跨秒 | **28,801 秒** |
| 新测试要求 | 28,800 秒 |

**后果**：有效期偶尔不满足精确断言，可能导致本地测试或 CI 无规律失败。

**最小修改范围**：签发时只读取一次当前时间，使用同一个时间计算签发时间和过期时间。保留现有精确断言。

##### 二、待确认

###### 3. 高影响｜缓存登录页中迟到的登录成功响应可能覆盖新会话

**涉及 S8、S9。代码层面已复现，真实浏览器是否保留这种未完成请求仍待确认。**

位置：

- client/src/stores/auth.ts:6–14
- client/src/stores/session.ts:36–43
- client/src/views/LoginView.vue:40–59

**复现步骤**

1. A 在登录页提交登录，暂缓返回结果。
2. 同一标签页的另一个文档完成 B 的登录。
3. 恢复旧登录页，触发会话核对，暂缓重新加载完成。
4. 让 A 的旧登录请求成功返回。

使用实际 Vue 组件、Pinia、路由和 jsdom 模拟，结果如下。

| 时点 | 内存会话 | 浏览器存储 | 页面 |
|---|---|---|---|
| 等待重新加载 | 无 | B | 登录页 |
| A 的旧登录成功返回 | A | **A** | A 的订单页 |

原因是订单请求已有会话归属检查，但 `signIn()` 收到成功结果后直接保存，没有判断原来的登录操作是否已经失效。

**后果**：假如浏览器允许该请求在缓存恢复后继续完成，新用户的登录可能被旧用户覆盖。

**最小修改范围**：让登录请求也能识别自己是否已失效。在退出或发现另一会话时，使之前的登录操作失效，并阻止它继续保存会话和跳转。补充迟到登录成功的测试。

**是否本次引入**：属于任务 6 新增的登录流程。尚未证明是第二轮修正本身造成的回归。

##### 三、第 1 轮问题复核

| 原问题 | 结果 | 独立验证 |
|---|---|---|
| 1. 换人后缓存页面保留旧订单 | 原案例已修好 | 重新加载回调执行时，内存会话和订单已清空。Vue 下一次更新后旧用户名、订单和受保护页面消失。迟到的订单 401 和成功响应均未破坏 B 的会话 |
| 2. 并发正确登录导致长期锁定 | 原案例已修好 | 9 次失败后，并发正确登录得到 200、429，随后正确登录得到 200 |
| 3. 损坏的登录记录造成错误重试 | 已修好 | 7 个现有损坏样本和 2 个额外非 ASCII 样本，在恢复存储及接受登录响应时均被拒绝 |

另外确认以下行为。

- 15 个并发错误登录产生 10 个 401、5 个 429，只执行了 10 次密码验证。
- 普通 400、损坏 JSON 的 400、内部异常的 500 均没有持续占用限流名额。
- 32 个使用实际 JWT 库签发的合法凭据全部通过前端格式检查，包括含中文用户名的情况。
- 同一账号连续签发的两个会话可以区分。
- 缺少过期时间的凭据被服务器拒绝。

正在处理的请求占用名额符合用户指定的设计，不列为问题。

##### 四、新增测试是否有效

| 测试目标 | 判断 | 依据 |
|---|---|---|
| 换人后立即清空旧会话、订单 | 有效 | 检查重新加载回调执行时的状态 |
| 迟到的订单 401 不删除新会话 | 有效 | 检查新会话的完整存储内容保持不变 |
| 被拦截的并发请求归还名额 | 有效 | 并发结束后再次正确登录必须返回 200 |
| 并发错误登录不超过验证上限 | 有效 | 同时检查响应数量和验证调用次数 |
| 损坏凭据的两处格式检查 | 有效 | 分别验证存储恢复和登录响应 |
| 缺少过期时间、有效期错误 | 有效 | 能抓到此前漏掉的错误，但存在上述跨秒问题 |
| 已有会话时登录不带认证信息 | 有效 | 在已有会话的条件下检查请求头 |
| 退出后清除浏览器存储 | 有效 | 直接检查存储项已删除 |

还有两处覆盖不足。

- client/tests/auth.test.ts:134–162 通过 `visit()` 进入 `/missing`，再手动加入订单。能检查状态清空，但没有实际渲染订单列表后再验证旧订单消失。
- server/tests/auth.test.ts:94–112 覆盖了 400 和并发 429，尚未覆盖 500 及连接提前断开。500 本次独立复测正常，断开连接则已发现问题。

##### 五、README 安装和登录步骤

**静态核对未发现阻止新读者完成登录的问题。**

README.md:35–65 已补充以下必要信息。

- 支持的 Node 版本与根目录 `package.json` 一致。
- 安装依赖的 `npm ci` 已放在 seed 命令之前。
- seed 和开发启动命令与实际工作区脚本一致。
- 演示账号资料与 seed 实现匹配。
- 已说明旧数据库补建账号后出现错误退出属于预期行为，无须重置订单。
- 登录限流说明已包含正在处理的请求占用名额的规则。

根目录和两个工作区声明的直接依赖均与锁文件匹配。

由于本次禁止联网和写文件，未从全新克隆环境实际安装并登录。

##### 六、实际验证与未完成

**实际执行，退出码均为 0**

```text
git diff main --check
node node_modules/typescript/bin/tsc --noEmit -p server
node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p client
node node_modules/eslint/bin/eslint.js . --no-cache
```

另使用 Node.js 24.14.0，在内存中加载实际源码，执行上述会话、并发、错误响应、断开连接、凭据格式和时间边界检查。查看了第 3 轮的退出返回、手机登录后及 320px 订单页截图。

**未完成**

- **没跑**：完整 `npm test`、构建、磁盘 seed、全新安装，可能写入文件。
- **没跑**：联网审计和远端 CI 查询。
- **待确认**：真实浏览器缓存恢复时，未完成的旧登录请求是否还能覆盖新会话。
- **未修改**：代码、测试、任务记录，未提交、未联网。

##### 大白话说明

上次发现的三个问题，这次都能通过原来的检查了。

不过，还有一个实际会影响使用的问题。登录时如果突然断网，系统可能一直算你占着一个登录名额，导致后来输入正确也进不去。

另外，登录有效期偶尔会多一秒，旧登录请求也还有一个需要真实浏览器确认的情况。建议先处理这两项已确认的问题，再决定是否进入下一步。

</details>

<details>
<summary>Fix prompt, round 3</summary>

A second review confirmed your last fixes and found the points below. The user approved one more fix round for them, and there will be no further review of it, so keep the change small and test each point. The same limits apply: this repository only, no installs, no network, no commits, do not edit DESIGN.md, never print a secret.

1. Login limiter and dropped connections. express-rate-limit gives a slot back on the response's "finish" event. When the client disconnects before the answer, only "close" fires, so a correct sign-in keeps its slot: 9 wrong passwords plus one correct sign-in that lost its connection lock the address. Decide by the result of the password check, not by the connection:
   - a request that does not end in wrong credentials gives its slot back exactly once, after its processing has ended, connected or not;
   - a wrong password keeps its slot even when the client disconnects early;
   - a slot is never given back while scrypt is still running, otherwise connecting and dropping would allow unlimited work;
   - never give a slot back twice.
   Use the installed library's public API (for example its store and the key on req.rateLimit); check it in node_modules. Keep the code short and explain the reason in one comment.
   Tests with real connections: 9 wrong passwords, a correct sign-in aborted during verification, then a correct sign-in returns 200; ten wrong passwords aborted during verification, then 429. Wait for the work to end through a spy or promise, not a fixed sleep. All present limiter tests stay.

2. Token lifetime. auth-service.ts reads the clock twice, so a token can last 28801 seconds and the exact test can fail at random. Read the time once and use it for issued-at and expiry. Add a test in which the clock moves to the next second between two reads, and keep the exact assertion.

3. Late sign-in answers. A sign-in that is still waiting when its page's session state changes (sign-out, another session found on pageshow, a newer sign-in) must not save its session or navigate when it finally succeeds. Guard it where the session is saved. A stale result must not show an error on a page that is being reloaded either. Test: a pending sign-in, another session stored, reconcileSession, then the old answer succeeds: storage still holds the other session, memory stays empty and there is no navigation.

4. After signing in with Enter, main#content shows its focus outline as a blue line under the header. Remove the visible outline for this one container only (it is a focus target, not a control). Every other focus outline stays, and focus still moves to main.

5. The user decided: whenever the form shows an error, also when a required field is empty and nothing was sent, clear the password. Keep the username. Focus still goes to the first invalid field. Test the case with only the username missing. When only the username was missing, show the error for the username only.

6. README.md, sign-in steps: between seeding and opening the page, say to start the app with `npm run dev`.

Do not loosen any assertion. Run npm run typecheck, npm run lint, npm test and npm run build. Report the files changed, real results, changed assertions (old and new) and anything not done.

</details>

<details>
<summary>Codex reply, round 3</summary>

Implemented all six fixes. All new regression tests passed, including both real-connection disconnect scenarios.

###### Results

- Login attempts now release their slot exactly once according to the processing outcome. Wrong credentials retain their slot even after disconnection.
- JWT issuance uses one clock reading, guaranteeing an eight-hour lifetime.
- Stale sign-in responses cannot overwrite sessions, navigate or display errors.
- Only `main#content` loses its focus outline. Focus still moves there.
- Validation errors clear the password while preserving the username and identifying only invalid fields.
- README includes `npm run dev` between seeding and opening the login page.

###### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 250 passed, 7 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All 117 client tests passed. Server tests had 133 passes and seven seed subprocess failures caused by the known sandbox `ENOMEM` issue.

Both disconnect tests used real loopback connections and waited for verification completion without fixed sleeps.

###### Changed assertions

**None replaced or loosened.** All existing assertions remain, including the exact 28,800-second lifetime assertion. Eight new test cases and additional assertions cover this round.

###### Files changed

- `server/src/app.ts`
- `server/src/routes/auth.ts`
- `server/src/services/auth-service.ts`
- `server/tests/auth.test.ts`
- `client/src/stores/session.ts`
- `client/src/stores/auth.ts`
- `client/src/views/LoginView.vue`
- `client/src/components/layout/AppLayout.vue`
- `client/tests/auth.test.ts`
- `README.md`

###### Remaining verification

The seven seed tests require execution outside the sandbox. The focus-outline change was verified through component tests and compiled CSS, but not visually in Chrome.

No installs, external network access, commits or `DESIGN.md` edits were performed.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 6 审查和验证记录（登录）

##### 实现和修正
- Codex 实现：gpt-6.3-astra，low，会话 [session id]；指令 codex/task-6-prompt.md，回复 codex/task-6-reply.md
- 主会话自测后修正第 1 轮：gpt-6.3-astra，low；codex/task-6-fix-1.md、task-6-fix-1-reply.md
  1. 退出后按“返回”，浏览器整页恢复旧页面，看得到 20 张订单（主会话在 Chrome 实测发现；自动测试抓不到）→ 已修，恢复后第一帧就没有订单
  2. 手机登录后顶栏被滚出画面 → 已修
  3. 登录没有按 routes/services 分层、config 有模块级状态、登录中丢焦点、过期提示没有和输入框关联、字段错误只有笼统提示、README 太挤 → 已修

- 第 1 轮审查后修正第 2 轮：gpt-6.3-astra，low；codex/task-6-fix-2.md、task-6-fix-2-reply.md
  1. 换人后缓存页面在刷新完成前保留上一人的会话和订单 → 已修
  2. 9 次失败后两个正确登录同时进行，地址被误锁到窗口结束 → 只有 401 留在计数里，已修
  3. 存储里的 token 格式损坏时页面卡在网络错误 → 已修
  4. 补 5 个缺的测试；README 补 Node 版本、npm ci、seed 提示说明

- 第 2 轮审查后修正第 3 轮（用户选“加一轮全修”）：gpt-6.3-astra，low；codex/task-6-fix-3.md、task-6-fix-3-reply.md
  - V1 名额按“密码验证的结果”归还，不看连接有没有断；V2 只读一次时间；V3 过期的登录请求不能保存会话；蓝线去掉；没填用户名时也清空密码（用户选“一律清空”）；README 补 npm run dev
  - 没有改旧断言，只新增

##### 主会话验证（修正第 3 轮之后，最终代码）
| 检查 | 结果 | 证据 |
|---|---|---|
| typecheck、lint、test、build | 退出码 0；前端 117 + 后端 140 = 257 个测试 | evidence/task-6-checks.log |
| 接口：坏 token、校验、限制（含并发）、泄漏 | 25 项 0 失败 | evidence/task-6-api.log |
| 真实断线：正确登录断线不误锁；错密码断线照样计数 | 3 项 0 失败 | evidence/task-6-drop.log |
| 密码错和用户名不存在的用时 | 差不多，通过 | evidence/task-6-drop.log |
| 浏览器登录流程（含蓝线、清空密码） | 50 项 0 失败，控制台无错误 | evidence/task-6-browser.log |
| 任务 5 的 62 项登录后重跑，加“返回”、换人、坏 token 4 项 | 66 项 0 失败；5,000 张最慢 51 ms（两个浏览器同时跑） | evidence/task-6-regression.log |
| 旧数据库、正式环境、密钥（第 1 轮修正前跑的；config 和 seed 代码之后没再改，相关行为有测试） | 符合 S5、S6 | evidence/task-6-seed-and-config.log |
| 故意改坏 | 前两批见日志；第 3 批 8 处抓到 7 处，漏的 1 处改法不会跨秒，换回原来有问题的写法后抓到 | evidence/task-6-mutations.log |
| 干净目录照 README：npm ci、seed、dev、登录 | 通过；npm audit --omit=dev 0 个 | 对话记录 |

测试准备问题（不算产品失败）：并发检查有一次显示验证了 20 个。查明是脚本用 localhost，同时走 IPv4 和 IPv6，限流按地址计数，每个地址都准确停在 10；脚本固定地址后通过。由此知道：同时有 IPv4 和 IPv6 的机器，两个地址各有 10 次。

截图：screenshots/task-6-round-4/（round-1 至 3 是修正前）

##### 独立审查
都由全新的 Codex 只读进程做（gpt-6.3-astra，high；用户 2026-12-22 选择现在用 Codex，任务 7 再请 Claude reviewer 补看）。审查前后工作区指纹一致，没有改文件。
- 第 1 轮（会话 [session id]）：需要修改，4 个问题；1–3 已修。4“没填用户名时密码没清空”没修：请求没有送出，等用户决定。task-6-review-codex.md
- 第 2 轮（会话 [session id]）：第 1 轮的 3 个都确认修好；还有 3 个。task-6-review-2-codex.md
  - V1 中：正确登录途中断网，名额没归还；之前已错 9 次的人会被锁到窗口结束
  - V2 低：签发时读两次时间，跨秒时有效期是 8 小时零 1 秒，测试会偶发失败
  - V3 待确认：缓存的登录页里迟到的登录成功，可能盖掉新用户的会话
- 主会话另外发现：按 Enter 登录后，顶栏下出现一条蓝线（main 的焦点框）
- 用户 2026-12-22 选择：加一轮全修，不做第三轮审查；没填用户名时密码也清空（第 1 轮的问题 4）。V1–V3 和蓝线都已修，由主会话自己验证
- V3 只在组件测试里验证，没有在真实浏览器里造出“缓存页还有未完成的登录请求”

##### 没验证
真实读屏软件、密码管理器、真实手机、Safari、Firefox。GitHub 检查已通过：PR 6，run 51088471691，Node 22 和 24

</details>
