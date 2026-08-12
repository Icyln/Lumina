# Lumina

**Lumina** is a full-stack Bible reading and Christian community platform built around:

> **Read → Reflect → Remember → Connect**

It combines Scripture reading, journaling, reading plans, memory review, progress tracking, Christian resources, community interaction, moderation, and an administrator workspace in one product.

## Highlights

- Bible reader with progress, highlights, bookmarks, notes, focus mode, and optional licensed-version/audio integrations
- Guided and custom reading plans
- Private journal, goals, history, statistics, and Scripture memory review
- Journey Figure unlock system
- Community posts, visibility controls, comments, polls, follows, blocking, messaging, reports, appeals, and moderation
- User/Admin role separation and signed HTTP-only sessions
- Read-only shared portfolio demo mode
- Direct private object-storage uploads for profile photos, resource covers, community images, and video
- Database-backed rate limiting suitable across multiple app instances
- Responsive light/dark UI with accessibility improvements
- 28 focused Vitest tests, 6 Playwright flows, ESLint, Prettier, and GitHub Actions CI

## Stack

- Next.js 16 / React 19
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma ORM + PostgreSQL adapter
- Zod
- Cloudinary authenticated image/video storage
- Vitest + Playwright

## Quick local start

1. Install Node.js 22.12+ and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `SESSION_SECRET`, and `CRON_SECRET`.
3. Install packages and initialize the database:

```powershell
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

The seed contains **no fixed administrator password**. To bootstrap an administrator, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` before `npm run db:seed`.

For the optional shared portfolio demo, set `SEED_DEMO_ACCOUNT=true`. The login page exposes a read-only demo button rather than embedding a public password.

Uploads require only the three `CLOUDINARY_*` server variables. No bucket, CORS rule, upload preset, card, PayPal, or checkout is required for the Cloudinary Free setup. See **[docs/DEPLOYMENT-FREE.md](./docs/DEPLOYMENT-FREE.md)** for the no-card Vercel/Neon/Cloudinary walkthrough.

Windows users can also use [SETUP-WINDOWS-POSTGRESQL.md](./SETUP-WINDOWS-POSTGRESQL.md).
Review the implementation details and migration caveats in [CHANGES-PORTFOLIO-HARDENING.md](./CHANGES-PORTFOLIO-HARDENING.md).

## Verification commands

```powershell
npm run lint             # ESLint
npm run typecheck        # TypeScript
npm test                 # 28 Vitest tests
npm run test:coverage    # Optional V8 coverage report
npm run test:e2e         # 6 Playwright flows
npm run build            # Next.js production build
npm run format:check     # Prettier check
```

CI in `.github/workflows/ci.yml` runs PostgreSQL migrations/seed, lint, typecheck, unit tests, build, and Playwright tests on pushes to `main` and pull requests.

## Project organization

```text
.github/workflows/       Continuous integration
prisma/                  Schema, committed migrations, and seed data
public/                   Static brand and Journey Figure assets
scripts/                  Setup/verification utilities
src/app/                  Next.js pages and API routes
src/components/           Shared UI/layout components
src/config/               Stable Bible/navigation/plan definitions
src/features/             Feature-specific interactive UI and hooks
src/lib/                  Auth, database, object storage, rate limits, utilities
tests/unit/               Focused Vitest tests
tests/e2e/                Playwright user flows
docs/                     Architecture, safety, and deployment notes
```


