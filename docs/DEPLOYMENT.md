# Deployment Guide

## Supabase

1. Create a project and configure Auth redirect URLs.
2. Link CLI and apply migrations.
3. Configure RLS and test using non-owner users. Never ship service role to the browser.
4. Set API secrets in Cloudflare Worker secrets, not in source control.

## Cloudflare

Deploy the Worker with `pnpm --filter @suite/api deploy` (the Wrangler script is in the API package) and configure every variable in `apps/api/.dev.vars.example` as a Cloudflare secret/variable. The product-image R2 binding is named `PRODUCT_MEDIA` and the configured bucket is `biggest-product-media`; create it with `wrangler r2 bucket create biggest-product-media`. Attach a public custom domain to the bucket (for example `images.example.com`) and set `R2_PUBLIC_URL` to that domain. Also set `NEXT_PUBLIC_R2_PUBLIC_URL` in the Admin build environment to the same public base URL so the admin can render saved images. Do not expose private documents in this public image bucket. Deploy the two Next.js apps with a supported Next.js host/adapter; validate its current compatibility matrix before using an edge runtime.

## Product media

The Admin image uploader sends a Supabase-authenticated multipart request to `/v1/admin/models/:modelId/images`. It accepts JPG, PNG and WebP, up to 6 MB, and checks the file signature on the Worker. The Worker writes the image to R2 and stores only the object key in `model_images`. For local development, create the R2 bucket and set `R2_PUBLIC_URL` in `apps/api/.dev.vars`; set `NEXT_PUBLIC_R2_PUBLIC_URL` in the root `.env` before starting the Admin app. The public domain must serve the bucket objects without changing the stored key paths.

## Branch Windows package

Each physical till needs its own `BRANCH_ID`, `BRANCH_LOCATION_ID`, `BRANCH_DEVICE_ID`, `BRANCH_DEVICE_TOKEN`, `BRANCH_CASHIER_ID`, `BRANCH_ATTENDANCE_EMPLOYEE_ID` and a random `BRANCH_LOCAL_TOKEN` of at least 32 characters. The device token is registered in `sync_devices` as a SHA-256 hash of the exact token text; never store the plain device token in the database. Ensure its branch location and offline quotas exist before a first bootstrap. Build and sign the Electron app on Windows. Set data directory under `%ProgramData%`, configure automatic startup, Windows Firewall rules, device registration and daily backup to a second physical disk. Do not expose the loopback printer endpoint to the public network. LAN mode must use an explicit allowlist and device token.

## Local server

Run Server Agent under a dedicated least-privilege Windows service account. Configure `LOCAL_DATABASE_URL`, `PG_DUMP_PATH`, `SERVER_API_TOKEN` (32+ random characters) and `BACKUP_ENCRYPTION_KEY` (32+ random characters). Use a separate data disk and a separate backup disk; enable BitLocker. Verify restore monthly. Current Server Agent backups a configured local PostgreSQL instance; it is not yet a full automatic cloud-to-local replication engine.

## First super-admin user

The bootstrap migration creates the BIGGEST company, a generic main branch, warehouse/branch/online locations, the initial code template and default feature flags. It intentionally does not invent an Auth user. Create the owner's account in Supabase Auth, then insert a matching `public.profiles` row using that exact Auth UUID, the seeded company UUID `10000000-0000-4000-8000-000000000001`, and `role='super_admin'`. Add real branches, branch locations, cashboxes, device registrations, hashed device tokens and offline quotas before enrolling a branch machine. Never use the demo MAIN branch as a production branch without confirming its identity.

For local Worker development, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars`. Store the Supabase service-role key only in this Worker secret file or Cloudflare secret storage.

## Local development commands

Run `corepack enable`, `corepack prepare pnpm@10.20.0 --activate`, and `pnpm install` from the repository root. Use separate terminals for `pnpm dev:api`, `pnpm dev:admin`, `pnpm dev:store`, `pnpm dev:branch`, and `pnpm dev:server`. The Worker reads `apps/api/.dev.vars`; browser apps read the root `.env`. Electron packaging and its SQLite native module must be built/tested on the target Windows architecture.

## Migration application and release gate

The repository currently includes migrations `0001_core.sql` through `0012_atomic_product_catalog.sql`. Apply them to an empty staging project first, not directly to production. Exercise each role and every sensitive RPC, then run inventory concurrency, order idempotency, offline event replay, backup decryption and restore tests. The source archive has not been applied to a live database or signed/built on Windows.
