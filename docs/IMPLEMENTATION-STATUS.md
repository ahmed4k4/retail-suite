# Implementation status — 2.3.0

This is a source-level implementation status, not a production certification. No live Supabase project, Cloudflare secrets, Windows branch hardware, printer or restore environment was available during this build.

| Area | Implemented in source | Remaining before production |
|---|---|---|
| Fashion storefront | Arabic editorial layout, responsive hero, collection index and collection routes, shop, arrivals, dedicated search, product detail, size guide, about/contact/shipping pages, wishlist, cart, API-backed checkout and rate-limited order tracking, configurable socials, SEO sitemap/robots | Production images/domains, delivery and payment integrations, customer order tracking/notifications, browser/device QA and load tests |
| Admin | Authenticated shell, branch-based navigation, product/model and variant creation with category assignment, model images through R2 API, SKU label studio (QR + Code 128, browser print), stock intakes, ledger view, adjustments, transfer approvals/dispatch/receiving, sales/returns/orders/customers, branch/staff account provisioning, offline quota, attendance, shifts, expenses/cashboxes, reports, permissions, audit and code-template UI | Some modules are read-only or still narrow (e.g. full product editing/deactivation, category creation/management, configurable invoice editor, bulk import/export workflows, full staff schedules and approval inbox). Complete role-by-role UX and RLS tests |
| API | Worker health, CORS allowlist, authenticated admin branch/staff operations, secure image uploads, store catalog and stock-policy checkout RPC, device bootstrap/push/pull | Production rate limiting with shared storage, device enrollment/rotation UX, observability/alerts, complete event coverage and load/concurrency tests |
| Branch Agent | Electron isolated renderer, token held in main process, local Express API, SQLite WAL, sale/payment transactions, stock quota guard, returns/restock, customer cache, shifts, attendance, retrying outbox, bootstrap/pull, local backups and browser-print receipt | Cash refund accounting, multi-device/shift test, signed installer, secure OS secret store, automatic update, printer ESC/POS adapter and Arabic thermal calibration, barcode/QR hardware certification; label print alignment still needs calibration on the target printer |
| Server Agent | Token-protected local service, encrypted compressed PostgreSQL custom dumps, authenticated verification, retention, weekly XLSX, health/disk metrics | Cloud-to-local mirror replication, scheduled restore drills, Windows Service packaging, alerts, independent backup-disaster validation |
| Database | Migrations 0001–0016: core schema, operations, RLS, sync processing, customer identity, seed company/locations, store orders, inventory, branch sync, stock adjustment, transfer approval, template versioning and atomic product creation | Must apply to a fresh staging project; validate SQL against PostgreSQL, policies as every role, concurrency/idempotency and rollback; no migration was applied in the build container |
| Security | Supabase secret key remains server side, branch local token not exposed in renderer, admin API bearer validation, R2 file size/type/magic-byte checks, backup encryption, production secret guards, audit records | External security review, CSP/headers review on each deploy, key rotation, Windows hardening, threat model and penetration tests |
| Skills | Skill setup script and local guidance | Remote repositories were not downloadable in the build environment; run installer on a network-enabled machine and review upstream contents/licenses |

## Functional notes

- SKU generation now reads the active immutable code-template version. New model + variants are inserted through one database transaction. Numeric, alpha and alphanumeric segments are validated; alpha segments are padded with `A`, numeric/alphanumeric segments with `0`.
- A color alias is allocated once for each new color in the current template version. Changing an in-use template structure requires the one-time super-admin permission flow.
- Model image upload accepts JPG, PNG and WebP up to 6 MB, validates the actual file signature and rolls back the R2 object if the metadata insert fails.
- The admin label studio generates QR and Code 128 labels from the selected SKU and supports 50×30 mm / 40×25 mm browser-print layouts; printer-driver alignment is not certified.
- Stock adjustment requires a document number and reason, writes a ledger row, and cannot reduce stock below active reservations.
- Transfer dispatch requires prior approval and rechecks the available quantity.
- The online order RPC enforces the configured inventory policy and creates reservations atomically. Real payment capture is not implemented.
- The branch return currently restores stock and records the refund amount; a synchronized cashier/cashbox refund movement is still a production gap.
- Branch sync processes selected event types, not all financial/configuration/stock movement types. Do not assume full multi-directional replication.

## Build validation performed in this environment

- Static TypeScript/TSX parser diagnostics and Node JavaScript syntax checks are run before packaging.
- Package/config JSON and ZIP integrity are checked.
- Full dependency installation, Next.js production builds, PostgreSQL migrations, staging API flow, and Windows/Electron packaging cannot be verified without registry/network access and external credentials/hardware.


## Dependency baseline (2.3.0)

- Admin/Store: Next.js 15.5.29 with React 19.1.10 (pinned runtime pair for the Next 15 line).
- Admin/Worker: Supabase JS `^2.119.2` (current stable v2 line at this revision).
- Store includes its own Tailwind v4 PostCSS plugin configuration; dependencies are declared inside the Store workspace package.


## 2.3.0 — no-email account provisioning and auth session fix

- Fixed `permission denied for table profiles`: migrations 0001–0014 enabled RLS but omitted the SQL table privileges required before Postgres evaluates row policies.
- Migration 0015 grants the SQL privileges required by authenticated clients while retaining RLS. Migration 0016 revokes browser access to the legacy first-admin bootstrap RPC; first-owner provisioning is manual and staff creation uses the server-only Auth Admin API without sending email.
- Grants `INSERT` and `UPDATE` on `customers` only because the Admin currently performs a direct customer upsert, still constrained by its company RLS policy.
- No privileges are granted to `anon`, and no RLS policy is disabled.
