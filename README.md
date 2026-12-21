# Production Order Dashboard

A dashboard that lets manufacturing managers view, create and update production orders. It is a pre-task project for SuDu AI.

> **Status:** in development. This first commit contains the project structure only. Features and setup instructions will be added as each part is built and tested.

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
server/   REST API, business rules and database access
docs/     Architecture notes and supporting documentation
```

## Database

From the repository root, run `npm run db:seed` to add 30 sample orders to an empty database.
Use `npm run db:seed -- --count 5000` for a larger dataset.
To delete existing orders and replace them with samples, run `npm run db:seed -- --reset --count 30`.

## Development workflow

Each part is built on its own branch and merged into `main` through a pull request after its tests pass.

## AI Usage Log

AI tools are used in this project. Claude Code is used for planning and review, and OpenAI Codex for implementation and tests. The prompts, relevant outputs and how they were used are being recorded during development and will be published in this section.
