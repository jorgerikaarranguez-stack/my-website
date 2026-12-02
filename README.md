# Abodee

Multi-landlord boarding house listing and management system for **Mati City, Davao Oriental**.
Visitors browse and inquire without an account; landlords manage their properties from a dashboard; an administrator moderates the platform.

> Academic final project. See [`docs/project-plan.md`](docs/project-plan.md) for requirements, architecture, database design, and roadmap.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn/ui (Radix), Phosphor Icons, Motion |
| Forms | React Hook Form + Zod |
| Backend | Supabase (PostgreSQL, Auth, Storage, Row Level Security) |
| Hosting | Vercel |

## Getting started

Requirements: Node.js 20.9+ and a Supabase project (see [`docs/setup.md`](docs/setup.md)).

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate Next.js route types, then run the TypeScript compiler |
| `npm run check` | Lint + typecheck |
| `npm run test:db` | Database tests (RLS, triggers, constraints) in in-memory PostgreSQL |
| `npm run db:types` | Regenerate `src/types/database.ts` from the migrations |

## Project structure

```
docs/            Technical documentation
supabase/        SQL migrations, seed data, RLS tests (Phase 3)
src/app/         Routes (public site, landlord dashboard, admin dashboard)
src/components/  ui/ (shadcn), shared/, public/, dashboard/, admin/
src/lib/         Supabase clients, constants, formatting, validation
src/proxy.ts     Session refresh + redirect for protected routes
```

## Documentation

- [Project plan](docs/project-plan.md) — requirements, architecture, ERD, RLS matrix, design system, roadmap
- [Setup guide](docs/setup.md) — creating and connecting the Supabase project
- [Data dictionary](docs/database/data-dictionary.md) — every table, column, and constraint
- [Normalization](docs/database/normalization.md) — UNF → 1NF → 2NF → 3NF walkthrough
- [Database security](docs/database/security.md) — roles, RLS matrix, triggers, admin provisioning
- [Deployment guide](docs/deployment.md) — Vercel setup, environment variables, Supabase URLs
- [Testing report](docs/testing.md) — automated, security, end-to-end, accessibility and responsive results
