# BIGGEST Retail Suite 2.5.0 — Release Review

## Brand and storefront scope

- Store catalog is limited in the Worker query to `audience = men` and `fit_segment = big_tall`; database constraints/triggers also enforce the same values.
- No fixed demo products, guessed stock or invented size measurements are used as customer-facing data.
- Product names, descriptions, prices, variants, categories, stock and branch records are expected from Supabase. Images are stored in R2 or served from trusted HTTPS sources owned/licensed by BIGGEST.
- Brand story, home-page copy, contact/social links, policy copy, navigation, size guide, branch information and SEO settings are editable from the Storefront admin groups. Branch name/status updates use a protected API route and audit log.
- Brand logo, homepage hero and Open Graph images can be uploaded to R2 when the Worker bucket bindings are configured.

## Source layout and duplicate assets

- `assets/brand` is the only canonical brand-asset source. Runtime copies under app `public`/Electron asset directories are generated with `pnpm brand:sync` and pre-dev/pre-build hooks; they are omitted from the source archive.
- Canonical Supabase migrations stay under `supabase/migrations` only.
- Release audit checks empty files, accidentally included env secrets, duplicate file contents, JSON validity, migration sequence, required admin API routes, men/big-tall constraints, and fixed client/server component boundary regressions.

## SEO and error boundaries

- Store uses dynamic title/description, canonical URLs, Open Graph/Twitter metadata, ProductGroup and variant structured data, Organization/ClothingStore data, robots and sitemap. Private utility pages are marked noindex.
- Route-level and global error boundaries provide retry/recovery UI. API requests have timeout/error fallbacks and the store must never invent fallback products when the cloud API is unavailable.

## Required environment for a real deployment

- Configure `NEXT_PUBLIC_API_URL` and HTTPS `NEXT_PUBLIC_STORE_URL` for the storefront.
- Configure Supabase credentials and R2 binding/public base URL (`PRODUCT_MEDIA`, `R2_PUBLIC_URL`) for the Worker.
- Apply all canonical migrations to a clean staging database, create an initial super-admin as documented, and seed only synthetic staging data. Do not apply demo seed rows to the production company.

## Verification limitation

The release audit and source/static checks are run during packaging. A complete Next.js production build, browser E2E, live Supabase/R2 test, real payment/shipping integration test and Google indexing/ranking outcome are not claimed by this review. Run those in the target Windows/Staging environment before production. Search ranking cannot be guaranteed by source code alone.
