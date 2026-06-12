# Farmico Admin Rebuild Implementation TODO

This checklist rebuilds the admin panel from scratch using fresh, latest stable pnpm packages. Do not copy legacy source files blindly, do not reuse the old lockfile, and do not carry over old vulnerable package overrides.

## 0. Ground Rules

- [ ] Use `pnpm` for every install, script, and package operation.
- [ ] Start from a fresh Next.js App Router project.
- [ ] Install latest stable packages with `@latest`.
- [ ] Run an audit after every major dependency install.
- [ ] Rebuild route by route from `REBUILD_SPEC.md`.
- [ ] Send all REST calls through one typed API client.
- [ ] Do not add direct `fetch` or separate Axios instances inside pages/components.
- [ ] Add env validation before building API features.
- [ ] Add security headers before production deployment.
- [ ] Production must use `pnpm build` and `pnpm start`, never `pnpm run dev`.

## 1. Create The New App

Run from the parent directory where the new app should be created:

```bash
pnpm create next-app@latest farmico-admin-ui-rebuild --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-pnpm
cd farmico-admin-ui-rebuild
```

- [ ] Confirm no old `package.json`, `pnpm-lock.yaml`, `node_modules`, or package overrides were copied from the legacy repo.
- [ ] Confirm TypeScript is strict in `tsconfig.json`.
- [ ] Remove unused default public assets unless intentionally needed.
- [ ] Commit or snapshot this clean baseline before adding dependencies.

Initial verification:

```bash
pnpm install
pnpm audit
pnpm build
```

## 2. Install Core UI Dependencies

Install UI/runtime packages:

```bash
pnpm add axios@latest zod@latest @t3-oss/env-nextjs@latest @tanstack/react-query@latest react-hook-form@latest @hookform/resolvers@latest sonner@latest socket.io-client@latest lucide-react@latest class-variance-authority@latest clsx@latest tailwind-merge@latest
pnpm audit
```

Install Radix primitives as needed by the route map:

```bash
pnpm add @radix-ui/react-dialog@latest @radix-ui/react-dropdown-menu@latest @radix-ui/react-select@latest @radix-ui/react-tabs@latest @radix-ui/react-avatar@latest @radix-ui/react-accordion@latest @radix-ui/react-label@latest @radix-ui/react-slot@latest @radix-ui/react-checkbox@latest
pnpm audit
```

- [ ] Regenerate shadcn-style primitives from current templates or recreate equivalent local components.
- [ ] Do not copy legacy UI primitive files verbatim.
- [ ] Keep dense admin screens utilitarian, responsive, and accessible.

## 3. Check Framework And Transport Versions

Check Next.js and Axios versions after install:

```bash
pnpm list next react react-dom axios
pnpm outdated next react react-dom axios
```

- [ ] Confirm `next`, `react`, `react-dom`, and `axios` are latest stable or document why any package is pinned.
- [ ] If a package update is available, update it and run:

```bash
pnpm update next react react-dom axios --latest
pnpm audit
pnpm build
```

## 4. Add Env Validation

- [ ] Create `src/env.ts`.
- [ ] Validate `NEXT_PUBLIC_API_URL` as a required URL.
- [ ] Validate `NEXT_PUBLIC_WS_URL` as an optional URL.
- [ ] Ensure invalid env values fail early during local boot/build.
- [ ] Preserve only variable names in `.env.example`; never commit real env values.

Suggested files:

- [ ] `src/env.ts`
- [ ] `.env.example`

Verification:

```bash
pnpm build
pnpm audit
```

## 5. Build One Typed API Client

- [ ] Create `src/lib/api/client.ts`.
- [ ] Use a single Axios instance or a single fetch wrapper, not both.
- [ ] Centralize `baseURL`, timeout, auth attachment, response parsing, and error normalization.
- [ ] Centralize `401`/`403` handling.
- [ ] Do not log tokens, request bodies, response bodies, files, or user data in production.
- [ ] Add typed endpoint modules under `src/lib/api/endpoints`.
- [ ] Add shared API types under `src/lib/api/types`.
- [ ] Add response validation with Zod where practical, especially auth, pagination, and mutation responses.

Minimum structure:

```text
src/lib/api/client.ts
src/lib/api/errors.ts
src/lib/api/endpoints/auth.ts
src/lib/api/endpoints/dashboard.ts
src/lib/api/endpoints/users.ts
src/lib/api/endpoints/products.ts
src/lib/api/endpoints/product-listings.ts
src/lib/api/endpoints/commodities.ts
src/lib/api/endpoints/product-attributes.ts
src/lib/api/endpoints/storage-units.ts
src/lib/api/endpoints/bans.ts
src/lib/api/endpoints/funds.ts
src/lib/api/endpoints/orders.ts
src/lib/api/types/
```

Verification:

```bash
pnpm build
pnpm audit
```

## 6. Configure Security Headers

- [ ] Add security headers in `next.config.ts`.
- [ ] Use an image remote host allowlist instead of `hostname: "**"`.
- [ ] Add CSP suitable for the real API, websocket, image, and font domains.
- [ ] Add `Referrer-Policy`.
- [ ] Add `Permissions-Policy`.
- [ ] Add clickjacking protection with CSP `frame-ancestors` and/or `X-Frame-Options`.
- [ ] Add `X-Content-Type-Options: nosniff`.
- [ ] Confirm headers in a production build, not only dev mode.

Verification:

```bash
pnpm build
pnpm start
```

In another terminal:

```bash
curl -I http://localhost:3000/login
```

Stop the test server after verification.

## 7. Add Auth And Protected Route Foundation

- [ ] Prefer HttpOnly secure session cookies if backend support exists.
- [ ] If bearer tokens must remain temporarily, isolate storage behind one auth module and document the risk.
- [ ] Add middleware or server layout guards for `/dashboard/:path*`.
- [ ] Add server-side role checks for superadmin/admin-only areas where backend support exists.
- [ ] Mirror role capability in the UI, but do not rely on UI-only protection.
- [ ] Replace `window.location.href` and reloads with Next router navigation and query invalidation.

Suggested files:

- [ ] `src/middleware.ts`
- [ ] `src/lib/auth/session.ts`
- [ ] `src/features/auth/AuthProvider.tsx`
- [ ] `src/app/(auth)/login/page.tsx`
- [ ] `src/app/(dashboard)/layout.tsx`

Verification:

```bash
pnpm build
pnpm audit
```

## 8. Add Query, Toast, Layout, And Navigation Shell

- [ ] Add TanStack Query provider.
- [ ] Add `sonner` toaster.
- [ ] Recreate root layout.
- [ ] Recreate auth layout.
- [ ] Recreate dashboard sidebar/topbar shell.
- [ ] Add route constants for all internal navigation.
- [ ] Add loading, empty, and error states shared by route screens.

Routes to scaffold first:

- [ ] `/`
- [ ] `/login`
- [ ] `/dashboard`
- [ ] `not-found`

Verification:

```bash
pnpm build
pnpm audit
```

## 9. Rebuild Routes One By One

For every route:

- [ ] Define page-specific types and Zod schemas.
- [ ] Add endpoint functions to the typed API client first.
- [ ] Add query keys and mutation invalidation.
- [ ] Build loading, empty, error, and success states.
- [ ] Add forms with React Hook Form and Zod.
- [ ] Add route-level smoke test notes before moving on.
- [ ] Run `pnpm build` after each completed route or route group.

Route order:

- [ ] `/dashboard` summary dashboard.
- [ ] `/dashboard/admins` superadmin admin management.
- [ ] `/dashboard/attributes` product attributes CRUD.
- [ ] `/dashboard/commodities` commodity CRUD with images.
- [ ] `/dashboard/products` product CRUD.
- [ ] `/dashboard/products/create-sku` SKU creation/listing.
- [ ] `/dashboard/products/[productId]/listings` primary listing management.
- [ ] `/dashboard/products/[productId]/pending-listings` stage approval workflow.
- [ ] Decide whether `/dashboard/products/[productId]/listings-table` is still required.
- [ ] `/dashboard/storage-units` storage unit CRUD.
- [ ] `/dashboard/users` user CRUD, license grant, CSV upload.
- [ ] `/dashboard/users/pending` pending user approval and CSV upload.
- [ ] `/dashboard/users/funds` pending fund request processing.
- [ ] `/dashboard/bans` user/listing/broker bans.

Verification after each major route group:

```bash
pnpm build
pnpm audit
```

## 10. File Upload And Form Validation

- [ ] Create shared upload constraints for images, documents, and CSV files.
- [ ] Validate MIME type, extension, file size, and file count.
- [ ] Revoke object URLs used for previews.
- [ ] Keep upload field names aligned with backend contracts: `images`, `documents`, user file fields, and `csvFile`.
- [ ] Replace `prompt()` rejection flows with controlled dialogs.
- [ ] Validate product listing dates and capacity rules before API calls.
- [ ] Validate numeric ranges for tradeable units, prices, durations, quantities, and capacities.

Verification:

```bash
pnpm build
pnpm audit
```

## 11. Realtime Orderbook And Trade Hooks

- [ ] Create one Socket.IO hook.
- [ ] Use validated env values for websocket URLs.
- [ ] Send auth without logging tokens.
- [ ] Validate event payloads before updating UI state.
- [ ] Add reconnect limits and visible connection state.
- [ ] Remove dev-only market data console logs.

Verification:

```bash
pnpm build
pnpm audit
```

## 12. Install And Add Tests

Install test dependencies only when ready to write tests:

```bash
pnpm add -D vitest@latest @testing-library/react@latest @testing-library/jest-dom@latest jsdom@latest playwright@latest
pnpm audit
```

Install Playwright browser binaries:

```bash
pnpm exec playwright install
pnpm audit
```

- [ ] Add unit tests for env validation, API helpers, error normalization, upload constraints, and Zod schemas.
- [ ] Add component tests for login and major mutation forms.
- [ ] Add Playwright smoke tests for login, protected route access, navigation, and critical CRUD happy paths.

Verification:

```bash
pnpm test
pnpm exec playwright test
pnpm build
pnpm audit
```

## 13. Final Dependency And Vulnerability Review

Check installed versions:

```bash
pnpm list --depth 0
pnpm list next react react-dom axios
pnpm outdated
pnpm audit
```

- [ ] Update any outdated direct dependency unless there is a documented compatibility reason.
- [ ] Do not add legacy overrides unless a current advisory requires a narrowly documented mitigation.
- [ ] Document any unavoidable audit findings with advisory ID, affected package, severity, exploitability, and mitigation.

If updates are needed:

```bash
pnpm update --latest
pnpm audit
pnpm build
```

## 14. Production Build

Use this production build command:

```bash
pnpm build
```

- [ ] Confirm the build succeeds without disabling TypeScript or ESLint checks.
- [ ] Confirm no production page depends on `pnpm run dev`.
- [ ] Confirm env validation passes with production env values.
- [ ] Confirm image domains, API URL, websocket URL, and CSP match production infrastructure.

## 15. Production Start With pnpm

Start locally in production mode:

```bash
pnpm start
```

- [ ] Confirm the app serves correctly on the configured production port.
- [ ] Confirm protected routes do not render for unauthenticated users.
- [ ] Confirm security headers are present.
- [ ] Confirm API calls use the single typed API client.

## 16. Start With PM2

Install PM2 on the target host if it is not already installed:

```bash
pnpm add -g pm2@latest
pm2 --version
```

Start the production Next.js server with PM2:

```bash
pm2 start pnpm --name farmico-admin-ui -- start
pm2 status
pm2 logs farmico-admin-ui
```

Persist PM2 process configuration:

```bash
pm2 save
pm2 startup
```

If a specific port is required, set it before starting:

```bash
PORT=3000 pm2 start pnpm --name farmico-admin-ui -- start
```

On Windows PowerShell:

```powershell
$env:PORT="3000"; pm2 start pnpm --name farmico-admin-ui -- start
```

- [ ] Confirm PM2 is running `pnpm start`, not `pnpm run dev`.
- [ ] Confirm `pm2 logs farmico-admin-ui` does not show env validation errors.
- [ ] Confirm app restart works:

```bash
pm2 restart farmico-admin-ui
pm2 status
```

## 17. Deployment Readiness Checklist

- [ ] `pnpm audit` is clean or documented.
- [ ] `pnpm build` passes.
- [ ] Production starts with `pnpm start`.
- [ ] PM2 starts `pnpm start`.
- [ ] `/dashboard/:path*` is server-protected.
- [ ] Admin/superadmin roles are enforced by backend and mirrored in UI.
- [ ] Session tokens are not stored in `localStorage` unless explicitly accepted as a temporary risk.
- [ ] CSRF protection exists if cookie sessions are used.
- [ ] CSP and security headers are configured.
- [ ] Image remote domains are allowlisted.
- [ ] No secrets or real env values are committed.
- [ ] No sensitive request/response logging exists in production.
- [ ] Upload validation exists for images, documents, and CSV.
- [ ] API errors are normalized and do not expose backend stack traces.
- [ ] E2E smoke tests cover login, protected route access, and critical admin mutations.
