# Architecture

## Overview

```mermaid
flowchart TB
  subgraph browser["Browser: Vue 3 single-page app"]
    views["Views and components"] --> stores["Pinia order store, session module"]
    stores --> client["API client"]
  end
  client -->|"HTTP and JSON"| auth
  subgraph api["Express API"]
    auth["Middleware: JWT check for orders, attempt limit for sign-in"] --> routes["Routes: read and validate input"]
    routes --> services["Services: use cases"]
    services --> domain["Domain: status rules, priority formula"]
    services --> repos["Repositories: SQL"]
  end
  repos --> db[("SQLite: orders, users")]
  db -. "calls the priority formula when sorting" .-> domain
```

| Part | Folder | Responsibility |
|---|---|---|
| Views and components | `client/src/views`, `client/src/components` | Show data and collect input. No direct API calls |
| Stores | `client/src/stores` | Orders, filter, sorting, page, loading and error states (Pinia). The session is a small separate module |
| API client | `client/src/api` | Send requests, check the shape of every response and turn errors into one type |
| Routes and middleware | `server/src/routes`, `server/src/middleware` | HTTP only: validation, sign-in check, status codes and error format |
| Services | `server/src/services` | Use cases such as “change the status of an order” |
| Domain | `server/src/domain` | Business rules with no Express or SQL |
| Repositories | `server/src/repositories` | All SQL queries of the API |
| Database | `server/src/db` | Schema, connection and sample data, with their own SQL |

The domain rules can be tested without a server or a database. Replacing SQLite would change the repositories and `server/src/db`, and make the data access asynchronous.

## What happens when a manager changes a status

1. The manager selects **Start** on a pending order.
2. The store sends `PATCH /api/orders/42` with the new status and the status the manager can see (`expectedStatus`).
3. The middleware checks the token. The route checks the input.
4. The service reads the order. If its status is no longer the expected one, it answers 409 and changes nothing. If the change is not allowed, it also answers 409.
5. The repository runs `UPDATE … WHERE id = ? AND status = ?`. If another request changed the status between steps 4 and 5, no row matches and the answer is 409.
6. The store shows the updated order and loads the list again, so the order, the summary and the sorting come from the server.

If two managers act on the same order, and the status is no longer the one the second manager sees, the second change is refused with a clear message. The check compares only the status. If an order was changed and then changed back, an old page can still update it.

## Data model

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT NOT NULL CHECK (length(product_name) BETWEEN 1 AND 120),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date TEXT NOT NULL CHECK (due_date IS date(due_date)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_orders_due ON orders (due_date, id);
CREATE INDEX idx_orders_status_due ON orders (status, due_date, id);
```

The source is [`server/src/db/schema.ts`](../server/src/db/schema.ts). The database repeats the most important input rules, so a mistake in the API cannot store an invalid quantity, status or date.

The priority score is not stored, because it changes every day. The formula lives in one function, [`order-priority.ts`](../server/src/domain/order-priority.ts). SQLite calls that function when it sorts, and the API calls it for each order it returns, so both always agree.

## Main decisions

| Decision | Why | Cost |
|---|---|---|
| SQLite | Suggested by the task. No database server to install, so the project is easy to run | One machine, and only one write at a time |
| `better-sqlite3` | Mature and synchronous, which keeps the code simple | Needs a native file for each platform |
| No ORM | Two tables and a few queries. Plain SQL is easy to read and check | SQL must be adjusted when the database changes |
| Express 5 | Suggested by the task. Errors in async handlers reach the error handler automatically | The structure is up to us |
| Layers in the API | Rules can be tested alone and moved into separate services later | More files |
| The server sends `allowedStatuses` | The status rules exist in one place. The page only shows the buttons it is given | Slightly larger responses |
| Paging and sorting on the server | The browser never loads thousands of orders | Every change of page needs a request |
| JWT for sign-in | Any API instance with the same key can check it | A copied token works until it expires |
| Fixed formula for priority | A manager can check every score | It does not learn from past orders |
| Only selected parts of the TailAdmin template | The repository contains only what the page uses | The parts had to be adapted by hand |

## Scaling

### Thousands of orders, today

- The API returns 20 orders per page, and at most 100.
- Sorting by due date uses an index, with or without a status filter.
- Sorting by priority calculates the score of every matching order. That is fast for thousands of orders, but the time grows with the table.
- With 5,000 orders, each of 18 kinds of request was sent 60 times. The slowest answer took 11.4 ms. With 20 requests at the same time, the slowest took 109 ms. Both were measured on one Windows PC with the client and the server on the same machine.

### More orders and more users

These steps are a plan. None of them is built.

1. **PostgreSQL** replaces SQLite, so that several API instances can share one database.
2. **Several API instances** run behind a load balancer. Orders are not kept in memory and tokens need no shared session. The sign-in limit does live in memory, so it moves to Redis.
3. **Stored priority.** A daily job and every order change write the score to an indexed column, so the database no longer calculates it for every row.
4. **Cursor paging.** The next page starts after the last order seen, so late pages are as fast as the first one.
5. **Caching.** Redis keeps the summary numbers for a few seconds.
6. **Read replicas** answer list requests, while changes go to the main database.

### Separate services

```mermaid
flowchart LR
  web["Web client"] --> gateway["API gateway and load balancer"]
  gateway --> authsvc["Auth service"]
  gateway --> ordersvc["Order service"]
  gateway --> prioritysvc["Priority service"]
  authsvc --> authdb[("Users database")]
  ordersvc --> orderdb[("Orders database and outbox")]
  orderdb --> queue["Message queue"]
  queue --> prioritysvc
  prioritysvc --> prioritydb[("Scores database")]
```

| Service | Owns | Starts from |
|---|---|---|
| Order service | Orders and status rules | `order-service.ts`, `order-status.ts`, `order-repository.ts` |
| Auth service | Users and tokens | `auth-service.ts`, `password.ts`, `user-repository.ts` |
| Priority service | Scores, and later a trained model | `order-priority.ts` |

- Each service has its own database. Services do not read each other's tables.
- When an order changes, the order service saves the change and an event in the same transaction (the outbox pattern). A worker then sends the event to a message queue. An event is not lost if the queue is down for a while.
- The same event can arrive twice, so each service must handle repeats safely.
- The priority list can then be a few seconds behind the orders.
- Tokens would be signed with a private key and checked with a public one, so only the auth service can create them.

I would split the services only when teams or load need it. For one page and a few thousand orders, a single API is simpler to run and to change.
