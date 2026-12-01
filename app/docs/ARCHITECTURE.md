# HLB PLUX ENTERPRISE POS: Architecture

## Stack
Static frontend (HTML/CSS/ES modules, Bootstrap 5, Chart.js, SheetJS, jsPDF) + Supabase (Auth, Postgres, RLS).

## Setup (Stage 1)
1. Create a Supabase project.
2. SQL Editor → paste and run `supabase/migrations/001_schema.sql`.
3. Authentication → Users → add your own account. The **first user becomes Super Administrator**.
4. Authentication → disable public sign-ups (admins create staff accounts).
5. Copy Project URL and anon key into `js/core/config.js` (created in Stage 2).

## Roles and access
| Module | Super Admin | Manager | Cashier | Inventory | Accountant |
|---|---|---|---|---|---|
| Dashboard | ✔ | ✔ | own sales | ✔ (stock) | ✔ |
| POS | ✔ | ✔ | ✔ | – | – |
| Inventory | ✔ | ✔ | read | ✔ | read |
| Customers | ✔ | ✔ | add/read | – | read |
| Suppliers/Purchases | ✔ | ✔ | – | ✔ | read/pay |
| Expenses | ✔ | ✔ | – | – | ✔ |
| Reports | ✔ | ✔ | – | stock | ✔ |
| Import | ✔ | ✔ | – | ✔ | – |
| Users / Settings | ✔ | – | – | – | – |
| Audit logs | ✔ | read | – | – | – |

The UI hides what a role cannot use, and RLS enforces it in the database.

## Integrity rules
- Sales are written only through `complete_sale()`: atomic, row-locked, server-priced, stock-checked.
- Stock changes only via `complete_sale()` / `adjust_stock()`, and every change creates a `stock_movements` row.
- `audit_logs` and `stock_movements` have no client write policies, so they cannot be edited or forged.
- Imports never overwrite unless `import_batches.allow_overwrite` is explicitly set by an authorized user.

## Known design decisions to confirm
- Tax mode: prices **tax-inclusive** by default (configurable). Ghana VAT/NHIL/GETFund levies can be modelled as a combined rate or as separate taxes (needs your accountant's input).
- Loyalty: 1 point per 10 GH₵ spent (adjustable).
- Order-level discounts reduce the total but not the itemised tax figure (simple approach; can be made proportional).

## Next stages
2 Dashboard/navigation → 3 POS → 4 Inventory → 5 Receipts → 6 Auth/Users → 7 Customers/Suppliers → 8 Expenses/Reports → 9 Import → 10 Hardening.
