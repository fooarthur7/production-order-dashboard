# Production Order Dashboard

A dashboard that lets manufacturing managers view, create and update production orders. It is a pre-task project for SuDu AI.

> **Status:** in development. The dashboard supports listing, filtering, paging, creating and updating the status of orders. Sorting, priority scores and sign-in are planned.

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

## Database

From the repository root, run `npm run db:seed` to add 30 sample orders to an empty database.
Use `npm run db:seed -- --count 5000` for a larger dataset.
To delete existing orders and replace them with samples, run `npm run db:seed -- --reset --count 30`.

## Run the dashboard

From the repository root, run `npm run dev` to start both the API and the web client with automatic reloads.
Open http://localhost:5173. To run either process separately, use `npm run dev:api` or `npm run dev:web`.
Run `npm run build` to build both workspaces. `npm start` runs the compiled API.
The API defaults to `http://localhost:3000`. Copy `.env.example` to `.env` to override the port, SQLite path or business time zone.

`npm audit` reports moderate issues in test-only dependencies of `@vue/test-utils`.

## Using the dashboard

Open `/orders` to see 20 orders per page. Choose a status to filter the list and use Previous or Next to change pages. The summary always counts all orders.

Choose **New order**, enter a product name, quantity and due date, then choose **Create order**. New orders start as Pending. Use the buttons in **Update status** to move an order to another status.

## API

- `GET /api/orders` returns orders, pagination metadata and a summary across all orders. Optional parameters are `page` (default 1), `pageSize` (default 20, maximum 100) and `status`.
- `POST /api/orders` creates a Pending order from JSON containing `productName`, `quantity` and `dueDate` (YYYY-MM-DD, today or later).
- `PATCH /api/orders/:id` accepts a JSON `status` from the order's `allowedStatuses` and returns the updated order. If the optional `expectedStatus` differs from the current status, the API returns 409 `STATUS_CONFLICT` and leaves the order unchanged.

```sh
curl "http://localhost:3000/api/orders?status=Pending&pageSize=10"
```

Errors use `{ "error": { "code": "VALIDATION_ERROR", "message": "Check the submitted fields.", "fields": { "quantity": "Enter a whole number from 1 to 1000000." } } }`. Only validation errors include `fields`.

PATCH returns 404 `ORDER_NOT_FOUND` for a missing order, 409 `INVALID_STATUS_TRANSITION` for a disallowed change and 409 `STATUS_CONFLICT` if the status changed during the update.

## Development workflow

Each part is built on its own branch and merged into `main` through a pull request after its tests pass.

## AI Usage Log

AI tools are used in this project. Claude Code is used for planning and review, and OpenAI Codex for implementation and tests. The prompts, relevant outputs and how they were used are being recorded during development and will be published in this section.
