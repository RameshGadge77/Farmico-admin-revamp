# Farmico-admin-revamp

The **admin panel** for Farmico. The operations team uses it to approve users and listings, credit funds, manage the catalogue and warehouses, grade quality, watch deals and handle support tickets. All data comes from [farmico-admin-api](https://github.com/RameshGadge77/farmico-admin-api).

| | |
|---|---|
| Runs on | EC2 server 4, `/home/ubuntu/Farmico-admin-revamp`, port `3001` (PM2) |
| Talks to | `https://api.farmico.com` |
| Stack | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Radix UI · TanStack Query · React Hook Form + Zod · Axios |
| Package manager | pnpm 10 |

---

## Screens

The menu is defined in `src/components/layout/nav-items.ts`. Every `/dashboard/*` route requires login.

| Route | What the admin can do |
|---|---|
| `/login` | Email + password sign-in |
| `/dashboard` | Counts of users, products, commodities and pending user approvals |
| `/dashboard/users` | List, search and filter users (buyers, sellers, buyer+seller, brokers); details popup with funds and Aadhaar/PAN/GST; add user; ban/unban; CSV export |
| `/dashboard/users/pending` | KYC queue: approve, or reject with a reason |
| `/dashboard/users/funds` | Fund requests: approve (amount editable) or reject |
| `/dashboard/users/lead-forms` | Marketplace and trade-finance enquiries; server-side paging; CSV export |
| `/dashboard/deal-rooms` | Monitor all deals by status, with totals, disputes and CSV export (read only) |
| `/dashboard/help-and-support` | Support tickets with images; set open, pending or closed; CSV export |
| `/dashboard/products/pending-listings` | Final listing approval: inspect photos, documents, videos and receipt; verify lot metrics (crop/season, moisture %, broken %, foreign material %, etc.); approve, reject with a reason, or allot a product for outside cold stores |
| `/dashboard/commodities` | Add, edit and delete commodities; CSV export |
| `/dashboard/products` | Add, edit and delete products; CSV export; per-product listings |
| `/dashboard/products/[productId]/listings` | Edit or delete a product's live listings |
| `/dashboard/products/[productId]/pending-listings` | Approval queue for one product |
| `/dashboard/products/create-sku` | Add, edit and delete SKUs (warehouse lots) |
| `/dashboard/attributes` | Packaging, quality and category (with image) |
| `/dashboard/storage-units` | Warehouses and cold stores |
| `/dashboard/quality-test` | Grade a lot A/B/C/Rejected with photos and notes, compare with benchmarks, generate a certificate PDF |
| `/dashboard/admins` | Add, edit and delete panel admins (`admin` / `superadmin`) |
| `/dashboard/settings/app-versions` | Minimum and latest iOS/Android app versions and store links |
| `/dashboard/bans` | Ban users, listings or brokers (not in the menu) |

A plain-language walkthrough for the operations team is in [`docs/FUNCTIONALITY-FLOW.md`](docs/FUNCTIONALITY-FLOW.md).

## How it works

- **API client**: one Axios client in `src/lib/api/client.ts` attaches the bearer token and uses a 15 s timeout. Each feature has its endpoint file in `src/lib/api/endpoints/` (users, products, product-listings, funds, deal-rooms, support, benchmark-suite, app-config, …), and responses are checked with Zod.
- **Data fetching**: TanStack Query. Keys are in `src/lib/queries/keys.ts`; results are cached for 30 s with 1 retry.
- **Auth**: `POST /auth/login` returns a token, which is stored in localStorage (`src/lib/auth/session.ts`). A marker cookie, `farmico_admin_session`, lets `src/proxy.ts` redirect logged-out visitors to `/login`.
- **Shared screens**: most CRUD pages use `src/features/admin/resource-page.tsx`; approval queues use `review-queue-page.tsx`.
- **Security headers**: CSP, `X-Frame-Options`, `nosniff`, Referrer-Policy and Permissions-Policy are set in `next.config.ts`.
- **Realtime**: `src/lib/realtime/use-orderbook-socket.ts` (socket.io) exists but isn't used by any screen yet.

## Environment variables

Copy `.env.example` to `.env.local`. Variables are validated in `src/env.ts`.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | Backend base URL, e.g. `https://api.farmico.com` |
| `NEXT_PUBLIC_WS_URL` | no | socket.io URL for realtime (not used yet) |

## Run locally

```bash
corepack enable        # provides pnpm
pnpm install
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at your backend
pnpm dev               # http://localhost:3001
```

| Script | What it does |
|---|---|
| `pnpm dev` | Dev server on port 3001 |
| `pnpm build` / `pnpm start` | Production build / serve on port 3001 |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm test:e2e` | Playwright smoke tests |

## Deploy

Current production setup on server 4:

```bash
cd /home/ubuntu/Farmico-admin-revamp
git pull
pnpm install
pnpm build
pm2 restart <process-name>   # check with `pm2 list`
```

## Project structure

```
src/
  app/(auth)/login           login page
  app/(dashboard)/dashboard  all admin screens
  components/                layout (sidebar, topbar, nav-items) and UI primitives
  features/admin/            shared resource and review-queue pages
  lib/api/                   API client, endpoints, error mapping, schemas
  lib/auth/                  session storage
  lib/queries/               React Query keys
  lib/realtime/              socket.io hook (unused)
  proxy.ts                   route guard for /dashboard
  env.ts                     env validation
docs/FUNCTIONALITY-FLOW.md   operations guide
tests/e2e/                   Playwright smoke tests
```

## Known issues

- Only **stage 2** listing approval has a screen. Stage 1 endpoints exist in `product-listings.ts` but no screen calls them.
- **No role-based access.** Every admin sees and can use every screen, including Admins.
- The **Edit user** button always fails (`users.ts` throws, because the backend has no admin user-update route).
- Fund reject and user ban act instantly with a fixed reason and no confirmation.
- The Bans page is hidden from the menu, and its "remove" action always unbans a *user*.
- Lists load at most 1,000 records and filter in the browser. Quality Test sees only the latest 100 listings.
- The token is kept in localStorage. There is no automatic sign-out on 401, and the page guard only checks that the cookie exists.
- Tests cover helpers and a login smoke test only.
- `IMPLEMENTATION_TODO.md` was never ticked off, and the `REBUILD_SPEC.md` it references isn't in the repo.

## Related repos

| Repo | Role |
|---|---|
| [farmico-admin-api](https://github.com/RameshGadge77/farmico-admin-api) | Backend API |
| [farmico-website](https://github.com/RameshGadge77/farmico-website) | Public website |
| [farmico-app-share](https://github.com/RameshGadge77/farmico-app-share) | Share links / deep links |
| [farmico-privacy](https://github.com/RameshGadge77/farmico-privacy) | Privacy and support pages |
