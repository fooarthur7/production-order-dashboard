# Task 3: web client shell and design rules

2026-12-22. Plan: Claude Code (Claude Opus 5.5, corrected by Claude Opus 5.6). Code: Codex (gpt-6.3-astra, medium). Review: Claude Code reviewer (Claude Fable 5.2).

**Prompts**

> 同意 merge

*Translation: Agreed, merge.*

> 同意，开始

*Translation: Agreed, start.*

**Output.** The page layout, shared components, API client, order summary, `DESIGN.md` and 25 client tests.

**How it was used**

- A new Claude session checked the plan before I approved it and corrected five points.
- The review passed. Its findings and Claude's own browser checks led to nine changes. Examples: the position of the summary numbers, keyboard focus after Retry, and a filter that would fail silently in older browsers.
- After the first fixes, Claude saw in a real browser that the Retry button was hard to read when the mouse was over it. This was fixed in a second round.
- I agreed to the pull request and then to the merge.

## Full records

Prompts for code and test work are in English. The review is in Chinese, the language I work in. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Prompt to Codex</summary>

The user approved this plan on 2026-12-22. Implement it now without asking for approval again. The Claude session that sent this brief owns the task record, the independent review, commits and pull requests: do not start a reviewer and do not edit files outside this repository.

You are implementing Task 3 (web client shell) of a production order dashboard. Read README.md, DESIGN.md, package.json, eslint.config.js and the server API in server/src (routes, schemas, service, errors) first. All dependencies are already installed. Do not install packages, use the network, commit, push or change server/ source code.

Goal: a Vue 3 single-page client with the layout, styles and API client in place. The orders page shows the four summary numbers from GET /api/orders. The order table, the create form, status changes, sign-in and priority are later tasks: do not build them.

Design: DESIGN.md is binding. Use only its colour, type, spacing, radius and shadow tokens, defined once as CSS variables or Tailwind theme values in client/src/styles/main.css. If you need a value that is not there, stop and report it instead of inventing one.

Template: TailAdmin Vue (MIT, commit a129ef53946f24eb69cd19bd1819bac869cc27de) is the visual base. Its source is at [local path] (read only). Port and trim only: the sidebar and header layout, the colour and type tokens DESIGN.md lists, and the Button, Badge, Table, Dialog, Input and Label components, plus utils/cn.ts trimmed to what you use. Remove dark mode, RTL, unused variants, the badge text shadow, logos, images and demo content. Do not port the template's Sidebar component system; build a small layout with a Reka UI Dialog as the mobile drawer. Keep a short comment at the top of each ported file naming its TailAdmin origin.

Stack: Vue 3 with &lt;script setup lang="ts">, Vue Router 5, Pinia 4, Reka UI, Tailwind CSS 4 through @tailwindcss/vite, Vite 8, Vitest with jsdom and Vue Test Utils. The '@' alias points to client/src.

Create in client/:
- index.html (lang="en", title "Production Orders"), vite.config.ts (Vue and Tailwind plugins, '@' alias, dev proxy /api -> http://localhost:3000, Vitest jsdom), tsconfig.json, src/env.d.ts
- src/main.ts, src/App.vue, src/router/index.ts: "/" redirects to "/orders"; "/orders" shows OrdersView inside the layout; any other path shows NotFoundView with a link back. Set document.title per route.
- src/styles/main.css: Tailwind import, Outfit from @fontsource-variable/outfit, and the DESIGN.md tokens. Respect prefers-reduced-motion.
- src/lib/cn.ts, src/components/ui/... (ported components)
- src/components/layout/AppLayout.vue, AppSidebar.vue, AppHeader.vue: a "Skip to content" link first; sidebar with the text "Production Orders" and one link "Production orders" marked with aria-current="page" when active; from 1024px a fixed 240px sidebar; below 1024px a header button (aria-expanded, aria-controls) opens the sidebar as a drawer that traps focus, closes on Escape, on a link click and on the overlay, and returns focus to the button.
- src/types/order.ts: client types matching the API responses (Order, OrderStatus, OrderList with data, meta and summary).
- src/api/http.ts: a small fetch wrapper. Non-2xx responses become ApiError { status, code, message, fields? } read from the server format { error: { code, message, fields? } }. A network failure becomes ApiError with status 0 and code NETWORK_ERROR; a 5xx response without the server's JSON error format (the Vite proxy sends one when the API is not running) becomes code SERVER_UNREACHABLE with a message that the server cannot be reached and to try again; any other response that is not the expected JSON becomes code INVALID_RESPONSE. Messages must be suitable to show to a user.
- src/api/orders.ts: listOrders({ page?, pageSize?, status? }), createOrder(input), updateOrderStatus(id, status). Build query strings with URLSearchParams and omit undefined values.
- src/views/OrdersView.vue: page title "Production orders"; four summary cards (Overdue first, then Pending, In Progress, Completed) from listOrders({ pageSize: 1 }); loading state with aria-busy; error state with the ApiError message and a Retry button; an empty state when there are no orders at all; four columns from 1024px, two below.
- src/views/NotFoundView.vue

Root: add client scripts (dev = vite, build = vite build, typecheck = vue-tsc --noEmit, test = vitest run, preview). Root scripts: "dev" runs the API and the web client together with concurrently (names api and web), plus "dev:api" and "dev:web". Make sure the root typecheck, test and build scripts include the client. Extend eslint.config.js with eslint-plugin-vue and @vue/eslint-config-typescript so .vue files are linted, keep the existing server rules passing, and fix all warnings rather than disabling rules. Add THIRD_PARTY_NOTICES.md with the full TailAdmin MIT licence text (copy it from the template's LICENSE) and a note that Outfit is licensed under the SIL Open Font License 1.1. README.md: update the run instructions (one command starts both; the web client is at http://localhost:5173) and the project structure; mention that npm audit reports moderate issues in test-only dependencies of @vue/test-utils. Change nothing else in the README. Do not edit DESIGN.md.

Tests in client/tests (Vitest, jsdom; stub fetch, no network):
- http.ts: success JSON, 400 with fields, 409, 500, network failure, non-JSON 200 response, non-JSON 500 response
- orders.ts: query string building, request methods and JSON bodies
- OrdersView: loading, success numbers, empty, error then Retry succeeds
- layout: the active link has aria-current; the drawer button toggles aria-expanded and Escape closes it
- router: unknown path shows NotFoundView, "/" redirects to "/orders"

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build from the repository root. The six server seed tests may fail inside your sandbox because tsx reports ENOMEM; report that and do not work around it. You cannot open a browser; Claude will check the pages. Report files changed, exact commands with real results, any deviation from this brief with the reason, any design value you needed but DESIGN.md lacks, and anything you could not verify.

</details>

<details>
<summary>Codex reply</summary>

##### 1. Result

**Task 3 is implemented and ready for Claude’s review.** All 20 client tests pass.

The web client includes responsive navigation, an accessible mobile drawer, four order summary cards, loading and empty states, error recovery, routing, and the typed API client.

Files changed or added:

- `client/index.html`, `vite.config.ts`, `tsconfig.json`, `package.json`
- `client/src/` — application entry, router, styles, layout, six UI components, API client, order types and views
- `client/tests/` — four test files
- Root `package.json`, `eslint.config.js`, `README.md`, `THIRD_PARTY_NOTICES.md`

No changes to server source, `DESIGN.md`, or the existing lockfile.

##### 2. Verification

| Root command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm test` | 20 client passed, 95 server passed, 6 server failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All six failures were in `server/tests/seed.test.ts`, with the anticipated `tsx` sandbox error `uv_os_get_passwd returned ENOMEM`. No workaround attempted.

The TailAdmin licence text was also verified against the original file.

##### 3. Outstanding

- **Browser verification:** Awaiting Claude’s desktop and mobile checks, including live API integration.
- **Server seed tests:** Require a sandbox-external rerun.
- **Independent review, task records, commits and PR:** Left to Claude as instructed.
- **Missing design values:** None identified.
- **Scope deviations:** None. The empty state displays zero counts and a message without a create button, since creation belongs to a later task.

No packages installed, network accessed, commits created or pushes made.

##### 4. Plain-language summary

The dashboard now has its working foundation. It can request order totals, display them, and let users retry if loading fails. The automated client checks pass. Claude still needs to inspect the actual pages and confirm the server tests outside the sandbox.

</details>

<details>
<summary>Fix prompt, round 1</summary>

The review of Task 3 found the issues below. Fix all of them now, without asking for approval. The same limits apply: no package installs, no network, no commits or pushes, no server/ source changes, do not edit DESIGN.md (Claude has just clarified its rule on number alignment; read it again), do not start a reviewer, do not edit files outside this repository.

1. client/src/views/OrdersView.vue: summary numbers must be left-aligned under their label, not right-aligned, and formatted with thousands separators in a fixed English locale (1,667). The loading skeleton must keep the same card height as the loaded number (38px line), so nothing shifts when data arrives.
2. OrdersView.vue: pressing Retry with the keyboard drops focus to &lt;body>, because the error block is removed. While retrying, keep the error block and its button mounted, set aria-busy on the section, show "Retrying..." on the button, use aria-disabled instead of disabled, and ignore repeated presses. If the retry fails, focus stays on the button and the new message is shown. If it succeeds, move focus to the summary section (tabindex="-1"). The first load must not move focus.
3. client/src/components/layout/AppHeader.vue: when the drawer is open and the window grows to 1024px or wider, the drawer and overlay stay on top of the desktop sidebar. Close the drawer when matchMedia('(min-width: 1024px)') starts matching, and remove the listener on unmount. Focus must not be left on the hidden Menu button or on &lt;body>: move it to main#content in that case.
4. client/src/components/layout/AppHeader.vue: the text of "Close menu" starts 4px to the right of the navigation link text. Align them.
5. client/src/api/orders.ts: URLSearchParams.size does not exist in Safari 16.4 or Chrome 111, which Vite's default target supports, so filters would be dropped silently. Use params.toString() instead.
6. client/vite.config.ts: the /api proxy is fixed to port 3000, but README.md says PORT in the root .env changes the API port. Read PORT the way the API does: the process environment first, then the root .env, then 3000. Keep vitest working.
7. THIRD_PARTY_NOTICES.md: include the Outfit copyright line and the full SIL Open Font License text, copied exactly from node_modules/@fontsource-variable/outfit/LICENSE.
8. Tests: add coverage for items 1, 2 (success and repeated failure, including focus), 3 and 5 (with URLSearchParams.prototype.size unavailable), and a test that a non-2xx response with a success-shaped body is rejected. jsdom has no matchMedia, so stub it in the tests; do not weaken production code for that.

Do not weaken or delete existing assertions. If one must change, list the old and new versions with the reason.

Before finishing, run npm run typecheck, npm run lint, npm test and npm run build from the repository root. The six server seed tests may fail in your sandbox (ENOMEM). Report files changed, exact commands with real results, deviations with reasons, and anything not verified.

</details>

<details>
<summary>Codex reply, round 1</summary>

##### Result

All eight review items are addressed. **All 25 client tests pass**, including five new regression tests. Existing assertions remain unchanged.

- Summary numbers are left-aligned, formatted using `en-US`, and share the same 38px line height as their loading skeletons.
- Retry preserves keyboard focus through repeated failures, prevents duplicate requests and focuses the summary after success.
- The drawer closes at 1024px, moves focus to the main content and removes its resize listener on unmount.
- Close menu text aligns with the navigation link.
- Query parameters work without `URLSearchParams.size`.
- The proxy respects process `PORT`, root `.env`, then port 3000.
- The complete Outfit licence was copied and verified byte for byte.

###### Files changed

- `client/src/views/OrdersView.vue`
- `client/src/components/layout/AppHeader.vue`
- `client/src/components/ui/UiDialog.vue`
- `client/src/api/orders.ts`
- `client/vite.config.ts`
- `client/tests/OrdersView.test.ts`
- `client/tests/navigation.test.ts`
- `client/tests/orders.test.ts`
- `THIRD_PARTY_NOTICES.md`

##### Verification

| Root command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm test` | 25 client passed, 95 server passed, 6 server failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

Additional checks confirmed the generated CSS uses the 38px metric height and left alignment. Vite configuration loading was verified with simulated port settings of 3000, 4567 and 4321.

##### Outstanding

- The six server seed tests encountered the expected `tsx` sandbox `ENOMEM` error. No workaround attempted.
- Browser rendering, actual keyboard interaction and live API integration remain for Claude to verify.
- No deviations from the brief. No existing assertions weakened or removed. No changes to `DESIGN.md` or server source.

##### Plain-language summary

The summary cards should now stay steady while loading, keyboard users retain their place when retrying, and resizing to desktop dismisses the mobile menu correctly. The automated client checks are green. Browser confirmation remains outstanding.

</details>

<details>
<summary>Fix prompt, round 2</summary>

One issue is left from the Task 3 fixes. The same limits apply as before (no installs, no network, no commits, no server/ changes, do not edit DESIGN.md, no reviewer).

In a real browser, pressing Retry with the mouse leaves the pointer over the button. While it shows "Retrying...", the hover rule `enabled:hover:bg-brand-600` wins over `aria-disabled:bg-gray-100`, so the button has gray-500 text on a brand-600 background and is hard to read. DESIGN.md says disabled controls use a gray-100 background with gray-500 text.

Fix it in client/src/components/ui/UiButton.vue so that every variant treats aria-disabled="true" exactly like disabled: gray-100 background, gray-500 text, no hover change and no pointer cursor. Then remove the now redundant aria-disabled classes from OrdersView.vue. Keep keyboard focus and all existing behaviour. Do not weaken existing assertions.

Run npm run typecheck, npm run lint, npm test and npm run build from the repository root, and report files changed and real results.

</details>

<details>
<summary>Codex reply, round 2</summary>

**Fixed the Retry hover issue across all three button variants.** Both `disabled` and `aria-disabled="true"` now use gray-100 backgrounds, gray-500 text, no hover change and no pointer cursor. Keyboard focus and existing behaviour are preserved.

###### Files changed

- `client/src/components/ui/UiButton.vue` — centralized disabled styling and restricted hover and pointer rules.
- `client/src/views/OrdersView.vue` — removed redundant disabled styling.

###### Verification

| Root command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm test` | 25 client passed, 95 server passed, 6 server failed |
| `npm run build` | Passed |

The generated CSS confirms hover and pointer selectors explicitly exclude `[aria-disabled=true]`. All existing test assertions remain unchanged.

###### Outstanding

The six server seed tests encountered the expected sandbox `ENOMEM` error. Real-browser hover verification remains with Claude.

No deviations from the brief.

</details>

<details>
<summary>Review and verification record (Chinese)</summary>

#### 任务 3 审查记录

##### 第 1 轮（2026-12-22）
- 审查者：Claude `reviewer` 子 agent（claude-fable-5-2，high）。只给需求、批准的方案、DESIGN.md、diff、截图，没给 Codex 的回复，也没给主会话的发现。
- 材料：codex/task-3-round-1.diff、screenshots/task-3-round-1/
- 结论：**通过**。W1–W9 成立；W10 本地成立，GitHub 检查要等开 PR。16 处故意改坏，测试抓到 14 处。
- 不做双审查：用户 2026-12-21 决定，只限本项目。

| # | 问题 | 谁发现 | 处理 |
|---|---|---|---|
| 1 | 汇总数字靠右，和标签对不上，和效果图不同；没有千位逗号 | 主会话实测 | 交 Codex 改；DESIGN.md 写清“靠右”只用于表格 |
| 2 | 按 Retry 后键盘焦点丢失 | 两边 | 交 Codex 改 |
| 3 | 抽屉开着时窗口拉宽过 1024，抽屉不收起 | 两边 | 交 Codex 改 |
| 4 | Close menu 文字比导航偏右 4px；载入完成时卡片高度会变 | 主会话 / 审查者 | 交 Codex 改 |
| 5 | `URLSearchParams.size` 在较旧的 Safari / Chrome 不存在，筛选会静默失效 | 审查者 | 交 Codex 改 |
| 6 | 网页代理写死 3000，README 说可以改 PORT | 两边 | 交 Codex 改 |
| 7 | Outfit 许可只有一句话 | 审查者（待确认） | 放完整 OFL（方案 W8 写的就是放许可） |
| 8 | 去掉成功分支的 `response.ok` 判断，测试抓不到 | 审查者 | 补测试 |

##### 留给以后（不是本轮缺陷）
- 任务 4：对话框没有宽度上限，DESIGN.md 要先补一档；取消请求不能显示成断网；订单数据搬到 Pinia；空状态加 New order 按钮。
- 任务 8：README 第 5 行还写着 “This first commit contains the project structure only”。

##### 修正
- 第 1 轮修正：上表 8 项全部处理（codex/task-3-fix-prompt.md）。原有断言没有放宽，新增 5 个测试。
- 主会话复查发现 1 项：鼠标点 Retry 后，灰字落在 brand-600 底上。第 2 轮修正（codex/task-3-fix2-prompt.md），复查为 gray-100 底、gray-500 字。
- 第 1 轮审查只有小问题，按 [private workflow rule] 由主会话自己验证，没有开第二轮审查。

##### 最后验证（2026-12-22，沙箱外，未提交的工作区）
- typecheck、lint、test、build 退出码 0；前端 25 个、后端 101 个测试通过；`git diff --check` 干净；server/ 没有改动。
- W1 `npm run dev` 一个命令启动两端，最终代码重跑过。W2 页面 596 / 1,667 / 1,667 / 1,666，和接口一致。
- W3 载入中、出错、空库、正常都在浏览器看过；真的停掉后端时显示 “The server cannot be reached. Please try again.”（代理返回 502）。
- W5 1440 和 375 宽没有横向滚动；W6 跳到内容、抽屉焦点循环、Esc、焦点返回；抽屉打开时拉宽窗口会自动收起，焦点到正文。
- Retry：键盘连按只发 1 次请求；再次失败焦点留在按钮；成功后焦点到汇总区。骨架和载入后的卡片都是 100px 高。
- 网页代理跟随环境变量 PORT（用 3917 实测）；根目录 .env 那条路只由 Codex 模拟过。
- W8 MIT 和 OFL 全文与来源逐字相同。
- GitHub 检查：PR 3，run 51035112738，Node 22 和 24 都通过。
- 没验证：真实读屏软件、触屏设备、Safari、Firefox。

</details>
