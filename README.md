# Production Order Dashboard

A dashboard that lets manufacturing managers view, create and update production orders. It is a pre-task project for SuDu AI.

> **Status:** in development. The dashboard supports listing, filtering, paging, creating and updating the status of orders. Priority scores and sorting are available. All order operations require sign-in.

## Planned scope

- List production orders with order ID, product name, quantity, status and due date
- Create an order with validated input
- Update the status of an order
- Filter, sort and page through thousands of orders
- Rank orders by a rule-based priority score
- Sign in before using the API

## Planned stack

| Part | Choice |
|---|---|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Tailwind CSS |
| Backend | Node.js, Express 5, TypeScript |
| Database | SQLite |
| Tests | Vitest, Supertest, Vue Test Utils |

## Project structure

```text
client/   Vue single-page application
  src/    API client, layout, shared components, routes, styles, types and views
  tests/  Vitest and Vue Test Utils tests with mocked API responses
server/   REST API, business rules and database access
docs/     Architecture notes and supporting documentation
```

## Setup

Use Node.js 22.18.0 or later in the 22.x line, or Node.js 24.0.0 or later. From the repository root, run `npm ci` to install dependencies.

## Database

From the repository root, run `npm run db:seed` to add 30 sample orders to an empty database.
Use `npm run db:seed -- --count 5000` for a larger dataset.
To delete existing orders and replace them with samples, run `npm run db:seed -- --reset --count 30`.

## Run the dashboard

From the repository root, run `npm run dev` to start both the API and the web client with automatic reloads.
Open http://localhost:5173. To run either process separately, use `npm run dev:api` or `npm run dev:web`.
Run `npm run build` to build both workspaces. `npm start` runs the compiled API.
The API defaults to `http://localhost:3000`. Copy `.env.example` to `.env` to override the port, SQLite path or business time zone, or to set `JWT_SECRET`. The example includes a command to generate a signing key.

`npm audit` reports moderate issues in test-only dependencies of `@vue/test-utils`.

## Using the dashboard

1. Run `npm run db:seed` from the repository root.
2. Start the app with `npm run dev`.
3. Open http://localhost:5173/login.
4. Enter the local demo account's username and password, then choose **Sign in**.

```text
manager
tfnqaxbbtGLCsJXrir2qK-Rm
```

If orders already exist, the seed command still adds the missing demo account, prints that orders already exist and exits with an error. This is expected. You do not need `--reset` for the account. It replaces orders only. Production skips account creation. Never deploy a demo database.

Open `/orders` to see 20 orders per page, highest priority first. Choose **Due date** under **Sort by** for the earliest dates first. Changing the sort or status filter returns to page 1 and keeps the other selection. Choose a status to filter the list and use Previous or Next to change pages. The summary always counts all orders.

Choose **New order**, enter a product name, quantity and due date, then choose **Create order**. New orders start as Pending. Use the buttons in **Update status** to move an order to another status.

## Priority

The score uses a transparent formula. No trained model is involved. Completed orders have no score (–). Unfinished orders due before the business date score 100.

For other orders, urgency falls from 1 today to 0 at 30 days and stays at 0 beyond that. Volume is quantity divided by 10,000, capped at 1. Round 60 × urgency + 40 × volume to the nearest integer and cap it at 99. For example, 5,000 units due in 10 days score 60 × (1 − 10/30) + 40 × 0.5 = 60.

## API

Order GET, POST and PATCH include `priorityScore` (integer 0–100 or `null` for Completed) on each returned order.

- `POST /api/auth/login` accepts JSON with `username` and `password` and returns a bearer token and `user.username`.
- `GET /api/orders` returns orders, pagination metadata and a summary across all orders. Optional parameters are `page` (default 1), `pageSize` (default 20, maximum 100), `status` and `sort`. The API defaults to `sort=dueDate` (due date, then ID). Use `sort=priority` for descending scores, nulls last, then earliest due date, largest quantity and lowest ID.
- `POST /api/orders` creates a Pending order from JSON containing `productName`, `quantity` and `dueDate` (YYYY-MM-DD, today or later).
- `PATCH /api/orders/:id` accepts a JSON `status` from the order's `allowedStatuses` and returns the updated order. If the optional `expectedStatus` differs from the current status, the API returns 409 `STATUS_CONFLICT` and leaves the order unchanged.

```sh
curl -H "Content-Type: application/json" -d '{"username":"manager","password":"<password>"}' http://localhost:3000/api/auth/login
curl -H "Authorization: Bearer <token>" "http://localhost:3000/api/orders?sort=priority&status=Pending&pageSize=10"
```

Errors use `{ "error": { "code": "VALIDATION_ERROR", "message": "Check the submitted fields.", "fields": { "quantity": "Enter a whole number from 1 to 1000000." } } }`. Only validation errors include `fields`.

- Incorrect credentials return 401 `INVALID_CREDENTIALS`.
- Missing or invalid order credentials return 401 `UNAUTHENTICATED`.
- Login allows ten attempts per IP per 15-minute window. Requests in progress temporarily occupy a slot. Only 401 responses keep their slot for the rest of the window. When all slots are occupied, login returns 429 `TOO_MANY_ATTEMPTS` with `Retry-After` in seconds.
- PATCH returns 404 `ORDER_NOT_FOUND` for a missing order, 409 `INVALID_STATUS_TRANSITION` for a disallowed change and 409 `STATUS_CONFLICT` if the status changed during the update.

## Security

- Production requires HTTPS and a random `JWT_SECRET` of at least 32 characters. Without a development secret, restarting ends sessions.
- Injected scripts can read `sessionStorage`. Production should use an HttpOnly cookie.
- Signing out does not revoke a copied token, which lasts up to eight hours.
- The in-memory attempt counter is per process and shared by users behind one IP address.

## Development workflow

Each part is built on its own branch and merged into `main` through a pull request after its tests pass.

## AI Usage Log

AI tools are used in this project. Claude Code is used for planning and review, and OpenAI Codex for implementation and tests. The prompts, relevant outputs and how they were used are being recorded during development and will be published in this section.
