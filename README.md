# Lumina

**Lumina** is a personal Bible reading and Christian community platform built around a simple rhythm:

> **Read → Reflect → Remember → Connect**

It brings Bible reading, journaling, reading plans, Scripture memory, progress tracking, Christian resources, and community into one place.

## Main Features

- English Bible reader with chapter audio, progress saving, highlights, bookmarks, notes, and focus mode
- Guided reading plans and custom personal plans
- Private journal for reflections, prayers, gratitude, sermons, and reading notes
- Scripture memory review with spaced practice
- Personal library for saved verses, notes, highlights, bookmarks, and resources
- Reading history, goals, calendar, progress, and statistics
- 34 biblical figures with unlockable Journey content
- Optional **Ask Lumina** AI-assisted Bible study
- Admin-curated **Discover** resources including books, sermons, podcasts, courses, and articles
- Community posts, comments, reactions, reposts, polls, follows, messaging, reports, and blocking
- Official admin announcements, notices, polls, and community posts
- Admin workspace for users, resources, community moderation, reports, bans, suspensions, and appeals
- Community, reading, and official notifications
- Profile photo, account, reading, appearance, and notification settings
- Secure authentication with **User** and **Admin** roles
- Responsive desktop and mobile experience with light and dark modes

## Purpose

Lumina aims to make Bible reading more consistent and meaningful by connecting:

**Scripture → Reflection → Memory → Progress → Community**

## Stack

- Next.js 16 and React 19
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma ORM with the PostgreSQL driver adapter
- Zod validation

Docker and SQLite are not used.

## Quick start on Windows

1. Install Node.js 22.12 or newer.
2. Install PostgreSQL for Windows and remember the password selected for the `postgres` account.
3. Extract this project.
4. Open PowerShell in the project folder.
5. Run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\setup.ps1
.\start.ps1
```

Open `http://localhost:3000`.

Demo account:

```text
Email: demo@lumina.app
Password: Welcome123!
```

Local administrator account (created by `npm run db:seed`):

```text
Email: admin@lumina.app
Password: Admin123!
```

Change or remove both seeded passwords before deploying. Administrators are sent to the separate `/admin` workspace and do not receive access to the normal reading interface while using an admin-role account.

See [SETUP-WINDOWS-POSTGRESQL.md](./SETUP-WINDOWS-POSTGRESQL.md) for detailed instructions and troubleshooting.

## Useful commands

```powershell
npm run dev             # Start development mode
npm run build           # Create a production build
npm run typecheck       # Check TypeScript
npm run verify:assets   # Confirm figure and logo assets
npm run db:deploy       # Apply committed migrations
npm run db:seed         # Add initial data
npm run db:studio       # Open Prisma Studio
```

## Project organization

```text
prisma/                 Database schema, migration, and seed data
public/brand/           Transparent Lumina SVG brand marks
public/figures/         Optimized transparent Journey Figure artwork
scripts/                Setup support and asset verification
src/app/                Pages and server endpoints
src/components/         Shared interface components
src/config/             Bible, navigation, plan, and figure definitions
src/features/           Feature-specific interactive components
src/lib/                Authentication, database, progress, plans, and utilities
src/types/              Shared application types
```

