# HLB PLUX offline-first and two-way sync implementation plan

Status: planning baseline on `offline-cloud-upgrade`. This document does not connect to Supabase, change the live app, or migrate business data.

## Confirmed requirements

- Desktop and phone can both create and edit permitted business records.
- Changes synchronise in both directions when connectivity is available.
- Each device remains usable offline and queues its own changes for later upload.
- The owner has Super Administrator access; staff access is individually restricted and enforced in the database.
- The initial deployment is one shop, but the data model must support additional branches later.
- Keep the existing `main` branch and existing JSON backup untouched.

## Verified repository baseline

- Root `index.html` is the current feature-rich application. It stores a snapshot in IndexedDB database `hlb-plux`, object store `kv` (key `state`), with separate `uploads` and `backups` stores. Its login credential hashes are also stored in localStorage. No cloud sync implementation or service worker was found in this file.
- `app/` is a separate Supabase-backed scaffold. `app/js/core/config.js` still contains placeholder project URL and anon key. `app/js/core/supabase.js` creates the Supabase client, and `app/js/core/app.js` provides authentication and navigation. Most modules are placeholders; the dashboard module is present.
- Ten SQL migration files currently exist, numbered 001 through 010.
- The existing cloud schema includes products, categories, customers, suppliers, purchases, sales, expenses, profiles, audit logs and stock movements, plus RLS policies and server-side sale/stock functions.
- No offline outbox/sync queue or branch identifier was found in the reviewed initial schema.

## Data-model gaps to resolve before migration

1. The existing desktop product record exposes separate shop and warehouse quantities, while the cloud `products` table currently has one `stock_qty` field. Do not collapse these quantities. Introduce branch-aware stock locations / stock balances and retain movement history.
2. The desktop product record includes a supplier. The initial cloud `products` definition reviewed does not include a supplier reference. Decide whether products can have one preferred supplier or multiple suppliers, then model that relationship explicitly.
3. Add a branch model and `branch_id` to branch-owned records before multi-branch rollout. Create the first shop as the initial branch. Do not make branch support a reason to expose other branches' data.
4. Inspect the exact legacy export structure and all product/customer/sale relationships before writing an importer. Preserve legacy identifiers as migration references and generate stable UUIDs for cloud records.
5. Review all existing RLS policies and RPCs against the final branch model; UI-hidden controls are not security.

## Target sync design

### Local-first write path
- Every device writes a change to its local IndexedDB data and a durable outbox entry in the same IndexedDB transaction.
- Each queued mutation has a stable operation UUID, entity type, entity ID, operation type, payload, branch ID, device ID, user ID, local sequence, creation time, and retry state.
- The UI shows clear states: Saved on this device, Waiting to sync, Syncing, Synced, or Needs attention.
- Never discard queued mutations just because a request fails or the device closes.

### Upload and download
- When online and authenticated, upload queued operations in bounded batches.
- Server-side processing validates permissions and branch access, deduplicates by operation UUID, and records the result before the client marks the operation synced.
- Pull changes using a server change cursor / updated timestamp plus stable ID tie-breaker; use Supabase Realtime as a prompt to refresh, not as the only durable delivery mechanism.
- Resume safely after interruptions. Retry transient network errors with backoff; surface permanent validation or permission errors to the user.
- A service worker may cache the application shell, but it is separate from the database sync engine.

### Conflict and transaction rules
- Products and customers: use version numbers / updated timestamps and optimistic concurrency. If two offline edits conflict, preserve both versions and require a safe resolution rather than silently overwriting important fields.
- Sales: append-only business events. Give each sale a stable client-generated operation UUID; the server must enforce idempotency and process sale, payment and stock movement atomically. A retry must never create a second sale.
- Stock: never sync a device's absolute stock number as an ordinary last-write-wins field. Sync stock movements and apply them transactionally on the server, with branch and stock-location identity.
- Deletes: prefer archive/soft-delete records so offline devices can receive deletion state without resurrecting old records.

### Security and backups
- Use Supabase Auth identities and database Row Level Security for every protected table and RPC.
- Keep only the public anon key in the browser; never put a Supabase service-role key in frontend code.
- Super Administrator and staff permissions must be enforced by RLS/RPCs, not merely by hiding buttons.
- Keep independent cloud backups and test restoration. Device-local backups are not a substitute for cloud backups.

## Delivery sequence

1. Complete schema and legacy-data mapping, including shop/warehouse quantities and supplier links.
2. Add branch and stock-location foundations plus secure, idempotent sync operation tables/functions.
3. Implement and test the local IndexedDB outbox and download cursor.
4. Connect products and customers first; test desktop-to-phone and phone-to-desktop sync, offline queues, retries, conflicts, and duplicate prevention.
5. Connect stock movements, sales and payments using atomic server-side operations.
6. Connect remaining modules, audit trail, role permissions, backups and recovery.
7. Run a migration dry-run against a COPY of the JSON backup; compare record counts and key totals before any production import.

## Safety gates

- Do not run SQL against a production Supabase project until the schema has been reviewed and a separate test project is available.
- Do not import the backup into a live database until a dry-run passes and the user approves the migration.
- Do not replace or deploy the root `index.html` as part of this planning stage.
- Do not merge this branch into `main` or change the GitHub Pages publishing branch without explicit approval.
- Do not enter live sales into the development build.
