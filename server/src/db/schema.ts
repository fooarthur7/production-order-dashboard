export const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL CHECK (length(product_name) BETWEEN 1 AND 120),
    quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
    due_date TEXT NOT NULL CHECK (due_date IS date(due_date)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;

  CREATE INDEX IF NOT EXISTS idx_orders_due ON orders (due_date, id);
  CREATE INDEX IF NOT EXISTS idx_orders_status_due ON orders (status, due_date, id);
`
