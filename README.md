# Production Order Dashboard

A web page where production managers view, create and update production orders. I built it as a pre-task project for SuDu AI.

![Orders page on a computer, sorted by priority](docs/images/orders-desktop.png)

| Phone | Sign-in |
|---|---|
| <img src="docs/images/orders-phone.png" alt="Orders page on a phone" width="260"> | <img src="docs/images/sign-in.png" alt="Sign-in page" width="480"> |

**What it does**

- Lists orders with order ID, product name, quantity, status, due date and priority
- Creates orders and checks the input on the page and on the server
- Changes the status of an order and refuses changes that are not allowed
- Filters by status, sorts by priority or due date, and loads one page at a time
- Marks overdue orders and always puts them first when sorting by priority
- Requires sign-in for every order operation
- Works on phones and with only a keyboard

**Contents:** [For non-technical readers](#for-non-technical-readers) · [Quick start](#quick-start) · [Using the dashboard](#using-the-dashboard) · [Technology](#technology) · [Architecture](#architecture) · [API](#api) · [Security](#security) · [Testing](#testing) · [Scaling](#scaling) · [Assumptions](#assumptions) · [Known limitations](#known-limitations) · [Possible improvements](#possible-improvements) · [AI Usage Log](#ai-usage-log)

## For non-technical readers

Production managers often track orders in spreadsheets and decide by hand what to make next. This page keeps every order in one place, puts the most urgent ones at the top and shows overdue orders in red. Changing a status takes one click, and the system refuses changes that do not make sense.

SuDu AI aims to automate 80% of daily operations. This page covers one part of that: sorting and checking orders is automatic, so the manager spends time on the decisions that need a person.

## Quick start

You need [Node.js](https://nodejs.org) 22.18 or later in the 22.x line, or 24 or later. From the project folder:

```sh
npm ci
npm run db:seed
npm run dev
```

`npm run db:seed` creates the database with 30 sample orders and a demo account. Open http://localhost:5173 and sign in:

```text
manager
tfnqaxbbtGLCsJXrir2qK-Rm
```

This account exists only for local demos. Never deploy a database that contains it.

<details>
<summary>More commands and settings</summary>

| Command | Result |
|---|---|
| `npm run db:seed -- --reset --count 5000` | Deletes all orders and creates 5,000 sample orders |
| `npm run dev:api` or `npm run dev:web` | Starts only the API or only the web client |
| `npm run build` | Builds both parts |
| `npm start` | Runs the built API on port 3000 (API only) |
| `npm run typecheck`, `npm run lint`, `npm test` | Runs the checks |

- If orders already exist, `npm run db:seed` leaves them alone, adds the demo account if it is missing, prints a message and exits with an error. This is expected.
- The message `.env not found. Continuing without it.` is normal. To change the port, database file, time zone or signing key, copy `.env.example` to `.env` and edit it.
- `npm audit` reports moderate issues in packages that only the tests use. `npm audit --omit=dev` reported none on 2026-12-24. Newer npm versions also warn about install scripts. The app still installs and runs.

</details>

## Using the dashboard

- **See what is urgent.** The list starts with the highest priority. Choose **Due date** under **Sort by** to see the earliest dates first.
- **Filter.** Choose a status above the list. The four numbers at the top always count all orders.
- **Create an order.** Choose **New order** and enter a product name, quantity and due date. New orders start as Pending.
- **Update an order.** Use the buttons in **Update status**. Pending can move to In Progress. In Progress can move back to Pending or on to Completed. Completed can be reopened to In Progress.

### Priority score

The score goes from 0 to 100. It is a fixed formula that a manager can check by hand, not a trained AI model.

- Unfinished orders past their due date score 100. Completed orders have no score.
- All other orders score `60 × urgency + 40 × volume`, rounded, with a maximum of 99.
- **Urgency** is 1 for an order due today and falls evenly to 0 at 30 days.
- **Volume** is the quantity divided by 10,000, with a maximum of 1.

Example: 5,000 units due in 10 days score 60 × (1 − 10/30) + 40 × 0.5 = 60.

## Technology

Claude proposed this stack and compared the options. I reviewed and approved it.

| Part | Choice | Why |
|---|---|---|
| Web client | Vue 3, TypeScript, Vite | Vue 3 is the version the task prefers. Types catch mistakes before the page runs |
| Pages and shared data | Vue Router, Pinia | The official Vue libraries. The router keeps signed-out users away from the orders page. Pinia keeps orders, filter, sorting and page in one place |
| Styling | Tailwind CSS, Reka UI, `clsx`, `tailwind-merge` | Tailwind keeps sizes and colours consistent. Reka UI provides an accessible dialog. The two small helpers combine style names |
| API | Node.js, Express 5 | Small and well known. Express 5 also passes errors from async code to one error handler |
| Validation on the server | Zod | All input rules are in one place and give an error for each field. The form has its own quick check, but the server decides |
| Database | SQLite with `better-sqlite3` | Nothing to install or start, real SQL and transactions, and fast enough for thousands of orders. It suits one server. See [Scaling](#scaling) for more |
| Sign-in | `jose`, Node.js scrypt, `express-rate-limit` | Standard signed tokens, slow password hashing and a limit on wrong passwords |
| Tests | Vitest, Supertest, Vue Test Utils, jsdom | One test runner for both parts. jsdom simulates a browser |

The layout is based on parts of [TailAdmin Vue](https://github.com/TailAdmin/vue-tailwind-admin-dashboard) (MIT), adapted to the rules in [DESIGN.md](DESIGN.md). The font is Outfit (OFL-1.1). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Some choices were mine and shaped the product:

- I chose the white ERP layout from three mockups.
- I decided that overdue orders always come first. Without that rule, a very large order could rank above a late one.
- I chose to let completed orders be reopened. Claude had suggested locking them, but a manager may select Complete by mistake, or a finished order may need more work.
- I had the API changed so that a change is refused when the order no longer has the status the user sees.

## Architecture

```mermaid
flowchart LR
  subgraph browser["Browser"]
    ui["Vue pages"] --> store["Order store and session"] --> client["API client"]
  end
  subgraph api["Express API"]
    routes["Routes: token check for orders, attempt limit for sign-in, validation"] --> services["Services and business rules"] --> repos["Repositories: SQL"]
  end
  client -->|"JSON over HTTP"| routes
  repos --> db[("SQLite")]
```

```text
client/   Vue web client and its tests
server/   API, business rules, database, sample data and tests
docs/     Architecture, AI usage records and images
```

Business rules do not depend on Express or SQL, so they can be tested alone and moved later. [docs/architecture.md](docs/architecture.md) explains the request flow, the data model and the cost of each decision.

## API

| Method and path | Purpose | Success | Errors |
|---|---|---|---|
| `POST /api/auth/login` | Sign in and get a token | 200 | 400, 401, 429 |
| `GET /api/orders` | List orders | 200 | 400, 401 |
| `POST /api/orders` | Create an order | 201 | 400, 401 |
| `PATCH /api/orders/:id` | Change the status | 200 | 400, 401, 404, 409 |

- **List** accepts `page` (default 1), `pageSize` (default 20, maximum 100), `status` and `sort`. `sort=dueDate` is the default and `sort=priority` puts the highest score first. The answer contains the orders in `data`, page details in `meta` and totals for all orders in `summary`.
- **Create** needs `productName` (1 to 120 characters), `quantity` (a whole number from 1 to 1,000,000) and `dueDate` (`YYYY-MM-DD`, today or later).
- **Change** needs `status`. The optional `expectedStatus` is the status the user can see. If the order now has a different status, the API answers 409 and changes nothing. The web page always sends it. It compares only the status, so it does not notice an order that was changed and then changed back.

Try it while the app is running. These commands are for bash or zsh:

```sh
TOKEN=$(curl -s http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"manager","password":"tfnqaxbbtGLCsJXrir2qK-Rm"}' \
  | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).token")

curl "http://localhost:3000/api/orders?sort=priority&status=Pending&pageSize=5" \
  -H "Authorization: Bearer $TOKEN"

curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"productName":"Steel bracket","quantity":500,"dueDate":"2027-12-31"}'

curl -X PATCH http://localhost:3000/api/orders/1 \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"In Progress","expectedStatus":"Pending"}'
```

The last command starts sample order 1. Run it a second time and it answers 409, because the order is no longer Pending. All errors have the same form, and only validation errors include `fields`:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Check the submitted fields.", "fields": { "quantity": "Enter a whole number from 1 to 1000000." } } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `CLIENT_ERROR` (also used for other rejected requests, such as 413 for a body that is too large) |
| 401 | `INVALID_CREDENTIALS` (sign-in), `UNAUTHENTICATED` (orders) |
| 404 | `ORDER_NOT_FOUND`, `NOT_FOUND` |
| 409 | `INVALID_STATUS_TRANSITION`, `STATUS_CONFLICT` |
| 429 | `TOO_MANY_ATTEMPTS`, with `Retry-After` in seconds |
| 500 | `INTERNAL_ERROR`, without internal details |

## Security

- Every order request needs a valid token. Tokens last eight hours.
- Passwords are stored as salted scrypt hashes. All SQL values are passed as parameters.
- Ten wrong passwords from one IP address within 15 minutes block sign-in from that address until the 15 minutes end. IPv6 addresses are counted in groups (`/56`), because one user can have many. A request in progress also counts until it finishes.
- In production the API does not start without a `JWT_SECRET` of at least 32 characters, and the seed command does not create the demo account. Without a `JWT_SECRET` in development, restarting the API ends all sessions.

Before real use I would change four things:

- Serve the app over HTTPS and keep the token in an HttpOnly cookie. It is now in `sessionStorage`, which injected scripts could read.
- Let the server cancel tokens. Signing out now removes the token from the browser, but a copied token works until it expires.
- Keep the count of wrong passwords in shared storage. It is now in the memory of one process.
- Tell the API which proxy to trust (`trust proxy` in Express). Behind a web server or load balancer, all users would otherwise share one address and one limit.

## Testing

Run `npm test`. There are 271 automated tests. GitHub Actions also runs the type check, lint and build on Node.js 22 and 24 for every pull request.

| Layer | What is tested | Tools |
|---|---|---|
| Business rules | Status changes, priority score, dates, sample data | Vitest |
| Database | Constraints, paging, sorting, seed command | Vitest with temporary SQLite databases |
| API (140 server tests with the two rows above) | Creating orders, validation, status codes, conflicts, sign-in, attempt limit | Vitest and Supertest |
| Web client (131 tests) | Order list, form, filter, sorting, errors and retry, focus, sign-in and sign-out | Vitest, Vue Test Utils and a simulated browser with mocked API responses |

Before the final merge, these checks were also done in real browsers. Their scripts are not part of this repository.

| Check | Result |
|---|---|
| Speed with 5,000 orders | Slowest of 60 runs for each of 18 kinds of request: 11.4 ms. Slowest of 20 requests at the same time: 109 ms. Measured on one Windows PC |
| Main steps in Chrome, Edge, Firefox 159, Safari 27.2 and WebKit 27.2 | Passed after fixes |
| Main steps on one iPhone in Safari, upright and sideways | One problem found and fixed: the date field was wider than the form |
| Only the keyboard | Passed |
| Accessibility rules with axe-core | No problems found |
| Widths from 320 to 1440 pixels, including the page widths that 200% zoom gives (640 and 720) | Passed |
| Windows Narrator | Passed, with one [limitation](#known-limitations) |

Two small sets of changes came after these checks: a fix for the Back button after sign-out, and improvements from a final review of all the code, such as clearing the New order form after Cancel. All automated tests ran again each time. In the browser, only the affected steps were repeated, in Chrome. The Back button and Cancel steps were later repeated in Safari on a Mac.

The fix for the date field came last. All automated tests ran again, and I checked the field on the same iPhone.

**Not tested:** Android phones and other iPhones (only simulated screens), other screen readers such as NVDA, JAWS and VoiceOver, password managers, those last changes in Firefox, and speed with more than 20 order requests at the same time.

## Scaling

The page is ready for thousands of orders: the server filters, sorts and returns one page at a time, and indexes support the due date order.

If orders and users keep growing, I would take these steps in this order. None of them is built yet.

1. Move from SQLite to **PostgreSQL**.
2. Run several copies of the API behind a **load balancer**.
3. **Store the priority score** and update it daily, instead of calculating it for each list.
4. Page by the last order seen (**cursor paging**), so late pages stay fast.
5. **Cache** the summary numbers in Redis for a few seconds, and read lists from **database replicas**.
6. Split the API into an **order service**, an **auth service** and a **priority service**, each with its own database. When an order changes, the order service saves an event in the same transaction and a queue delivers it to the others. The code already separates these three areas.

[docs/architecture.md](docs/architecture.md#scaling) has the details and a diagram.

## Assumptions

The task left these points open:

- There is one role. Every signed-in user is a production manager and can see and change all orders.
- Orders can be created and their status can be changed. Other fields cannot be edited, and orders cannot be deleted.
- Quantity is a whole number from 1 to 1,000,000.
- The due date is a calendar date without a time. New orders cannot be due in the past.
- “Today” follows one factory time zone, `Asia/Kuala_Lumpur` by default. The form first checks the due date with the date on the user's device, so a user in another time zone may be stopped from choosing the current factory date.
- An order is overdue from the day after its due date, unless it is completed.
- The interface is in English.

## Known limitations

- When the New order form has errors, Windows Narrator reads the product name error automatically. For quantity and due date, use the arrow keys to hear the error text.
- If the same session is open in two tabs, signing out in one tab does not affect the other until it is reloaded.
- The Back button can still show an old orders page after signing out if the user visited another website in between and the browser blocks local storage, or its clock is far ahead of the server.
- There is no way to create accounts for production yet.
- `npm start` runs only the API. A deployment also needs a web server for the files in `client/dist`.
- On a very busy computer, a few tests can reach their time limits. Run them again when it is idle.

## Possible improvements

- Search by product name or order ID
- A history of who changed an order and when
- Live updates when another manager changes an order
- Browser tests that run automatically on every pull request
- Separate roles, for example read-only access for the sales team
- A priority score that learns from past orders, compared with the fixed formula first

## AI Usage Log

I used AI for most of this project. I decided the scope and the product rules, and I approved every plan before work started and every result before it was merged. I did not write the code by hand.

| Tool | Used for |
|---|---|
| Claude Code (Claude Opus 5.5, then Opus 5.6) | Requirements, plans, design rules, browser checks and documentation |
| OpenAI Codex (gpt-6.3-astra) | All application code and automated tests, except one style line that Claude wrote ([iPhone check](#iphone-check-2026-12-24)) |
| ChatGPT Skydive | One run through the main steps in Safari |
| Separate reviewers (Claude Fable 5.2 or a new Codex process) | Independent reviews of each part, and of all the code before submission |

The development tasks followed the same steps: Claude wrote a plan, I approved it, Codex wrote the code, a reviewer who had not seen the work checked it, and I approved the result. That is why many of my prompts are short.

My prompts are in Chinese and are quoted as I wrote them, with a translation. **The full prompts, Codex replies and reviews are in [docs/ai-usage](docs/ai-usage/README.md).** Paths on my computers and other private details were removed there.

### Planning (2026-12-21)

**Prompts** (the five main ones, some shortened; [full text](docs/ai-usage/planning.md))

> 你帮我做总结并准备一个项目的目录 … *Summarise this for me and prepare a project folder …* (the rest of this session was not saved)
>
> 用提问方式问我 handoff 里列出的待定事项，每题给出你的建议。根据我的回答出计划和完成标准，等我批准后才开始写代码。 *Ask me about the open points and give your suggestion for each. Write a plan and acceptance criteria from my answers, and wait for my approval before writing code.*
>
> 先告诉我对方所有的要求和规则和条件 … *First tell me all of their requirements, rules and conditions …*
>
> 根据每个功能和要求进行任务分配和整理，设置优先级和困难程度 … *Split the work into tasks by feature and requirement, with priority and difficulty …*
>
> 你写方案后，由codex写代码和做测试，过后交给你审查 … *After you write the plan, Codex writes the code and the tests, then hands them to you for review …*

**Output:** requirements checklist, template comparison, three mockups, technical plan and task list.

**How I used it:** I rejected two suggestions: I let completed orders be reopened instead of locking them, and I started from a template instead of a blank page. I also changed who does what: Codex writes the code and Claude reviews it. In tasks 4 to 6 the Claude reviewer had run out of quota, so new Codex processes did the reviews. That is a weaker check, so Claude reviewed sign-in again in task 7.

### Task 1: database, sample data and CI (2026-12-21)

**Prompt:** 同意，开始 (*Agreed, start*), in answer to the plan. [Records](docs/ai-usage/task-1.md)

**Output:** schema, data access, seed command, GitHub Actions and 25 tests.

**How I used it:** accepted after seven small changes from the review, including a higher minimum Node.js version.

### Task 2: orders API (2026-12-22)

**Prompt:** 同意，开始 (*Agreed, start*). [Records](docs/ai-usage/task-2.md)

**Output:** three endpoints, validation, status rules and one error format.

**How I used it:** accepted after two rounds of fixes. The first round broke the handling of malformed URLs. Claude noticed it and had it corrected.

### Task 3: web client shell (2026-12-22)

**Prompt:** 同意，开始 (*Agreed, start*). [Records](docs/ai-usage/task-3.md)

**Output:** layout, shared components, API client and design rules.

**How I used it:** accepted after two rounds of fixes, for example for keyboard focus after Retry.

### Task 4: orders page (2026-12-22)

**Prompt:** 同意，开始 (*Agreed, start*). [Records](docs/ai-usage/task-4.md)

**Output:** order list, filter, paging, form and status buttons.

**How I used it:** the first review found that an old page could reopen an order someone else had completed. I had the API and the page changed to prevent it. I also had the six problems from the second review fixed.

### Task 5: priority score and sorting (2026-12-22)

**Prompt:** 同意开始，另外中央文档更新了，先同步中央文档再继续任务 (*Agreed, start. The shared workflow documents were also updated, so sync them first and then continue*). [Records](docs/ai-usage/task-5.md)

**Output:** the formula, sorting and tests.

**How I used it:** a review found a rounding error in 68 of 320,000 combinations, which could put orders in the wrong place. I had it fixed, and every combination was checked again. I also chose to fix all remaining findings instead of listing them as known issues.

### Task 6: sign-in (2026-12-22)

**Prompt:** 同意，开始 (*Agreed, start*). [Records](docs/ai-usage/task-6.md)

**Output:** sign-in page, protected API, attempt limit and demo account.

**How I used it:** the reviews found cases where a correct sign-in could be blocked and where a cached page kept the previous user's orders. I had them fixed. When Claude and the reviewer disagreed about clearing the password, I decided to always clear it.

### Task 7: acceptance testing (2026-12-22 to 2026-12-24)

**Prompts:** 同意，开始 (*Agreed, start*) · 改位置 (*Move it*) · 不改，写进说明 (*Do not change it, write it in the documentation*) · 修 (*Fix it*). [Records](docs/ai-usage/task-7.md)

**Output:** tests in real browsers, a second sign-in review and a list of findings.

**How I used it:** I had the message that covered Sign out moved, accepted the Narrator limitation above, and had the Back button problem after sign-out fixed.

### Task 8: documentation (2026-12-22 to 2026-12-24)

**Prompts:** I chose “先写方案” (*Write the plan first*) in a question box, so Claude wrote a plan for the documents. My answer to the plan was: 任务8的方案暂时没有问题，但需要先完成测试后并没有问题才可以进行文档整理 (*The plan for task 8 is fine for now, but finish the tests without problems before writing the documentation*).

**Output:** this README, the architecture document and the AI usage records, written by Claude. [Records](docs/ai-usage/task-8.md)

**How I used it:** I approved the plan on the condition above, so the writing started after task 7 was merged. A new Codex process then compared the documents with the code and the original records. It found 12 points, for example statements that promised more than the code does and prompts without a translation. Claude corrected the documents, and a second new Codex process checked the corrections. I also agreed to longer time limits for four tests that ran out of time on a busy computer.

### Final code review (2026-12-24)

**Prompt:** 今天就开始 (*Start today*). The later choices were made in question boxes. [Records](docs/ai-usage/final-review.md)

**Output:** two reports by new Claude reviewers who read all the code, one for the server and one for the client. Both passed.

**How I used it:** nothing had to be fixed, but I chose to make all eleven suggested improvements. Two important checks had been missing: no test noticed a wrong address in the sign-in request or a shorter time window for the attempt limit. I also decided that Cancel clears the New order form. Codex made the changes, and a third new reviewer checked the first round.

### Task 9: final checks (2026-12-24)

**Prompts:** I chose “现在写方案” (*Write the plan now*), “同意，开始” (*Agreed, start*) and “全文公开” (*Publish the full text*, about the two code review reports) in question boxes.

**Output:** a plan by Claude, the last AI usage records, a search of all files and commits for private information, and a comparison with the task text. A new Claude reviewer compared the new records with the original ones, because Codex had run out of quota.

**How it was used:** the reviewer found file names that GitHub would show wrongly, and that its own review was not mentioned yet. Claude corrected both. I also had advice about how to explain the project removed from the published reviews; the findings are complete. I left out a hosted demo and a video, so that the time went into checking what is already here.

### iPhone check (2026-12-24)

**Prompts:** 这部分可以交给codex的skydive执行吗 (*Can Codex's Skydive do this part?*) · duedate的格子超出界面了，其他正常，没有问题 (*The due date field goes past the edge; everything else is fine*) · 正常了 (*It is fine now*)

**Output:** Skydive, a tool that operates the computer, went through ten steps in Safari on my Mac and reported no problems. Later, Claude found why the date field was too wide on the iPhone: Safari there adds the padding and border to the width of its own date field. One style line in `UiInput.vue` fixes it.

**How I used it:** I also went through the steps on the computer myself, and then on my own iPhone. That is where I found the date field, which the simulated phone screens had not shown. Codex had run out of quota, so Claude wrote the line. No separate reviewer checked this small change; I checked it on the iPhone.
