# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo + React Native (Expo Router)

## App: Material Tracker

A mobile inventory management app for tracking materials in and out, monitoring stock levels, and viewing transaction history.

### Features
- **Inventory** tab: Browse all materials, search, view stock levels, add new materials
- **History** tab: Transaction log with filter (all/in/out), grouped by date
- **Dashboard** tab: Stats, low stock alerts, today's activity, category breakdown
- **Material Detail**: View stock, check in/out directly, transaction history per item
- **Add Material**: Form with name, unit, stock levels, category selector
- **Record Movement**: Stock in / stock out with material selector and notes

### Color Scheme
- Primary: Navy blue `#0F4C81` → Teal `#00B4A6`
- Stock In: Green `#38A169`
- Stock Out: Red `#E53E3E`
- Low Stock: Amber `#D69E2E`

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── mobile/             # Expo React Native app
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

### materials
- `id`, `name`, `description`, `unit`, `currentStock`, `minStock`, `category`, `createdAt`, `updatedAt`

### transactions
- `id`, `materialId`, `type` (in/out), `quantity`, `note`, `createdAt`

## API Endpoints

- `GET /api/healthz` — Health check
- `GET /api/materials` — List all materials
- `POST /api/materials` — Create material
- `GET /api/materials/:id` — Get material
- `PUT /api/materials/:id` — Update material
- `DELETE /api/materials/:id` — Delete material
- `GET /api/transactions?materialId=&limit=` — List transactions
- `POST /api/transactions` — Create transaction (updates stock automatically)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API types/hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes

## Packages

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server. Routes in `src/routes/`.

### `artifacts/mobile` (`@workspace/mobile`)
Expo React Native app. File-based routing via Expo Router.
- `app/(tabs)/index.tsx` — Inventory screen
- `app/(tabs)/history.tsx` — Transaction history
- `app/(tabs)/dashboard.tsx` — Dashboard & stats
- `app/material/[id].tsx` — Material detail
- `app/material/add.tsx` — Add material form
- `app/transaction/add.tsx` — Record movement form
- `lib/api.ts` — API helper functions
- `lib/types.ts` — TypeScript types

### `lib/db` (`@workspace/db`)
Database layer using Drizzle ORM with PostgreSQL.

Production migrations are handled by Replit when publishing. In development, use `pnpm --filter @workspace/db run push`.
