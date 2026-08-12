# Lumina architecture

Lumina is organized by responsibility so pages stay focused on composition while feature logic, security rules, and infrastructure live in dedicated modules.

## Application layers

### `src/app`

Next.js pages, layouts, loading/error states, and API endpoints. Server endpoints identify the signed-in actor, validate input, enforce ownership/role/privacy rules, then call shared logic.

### `src/features`

Interactive product UI grouped by feature: Bible reading, Today, journal, Journey Figures, library, memory, notifications, plans, community, contributor tools, settings, and admin tools. Large workspaces are split into focused visual sections and hooks; for example the Bible reader state/side effects live in `use-bible-workspace.ts` while `bible-workspace.tsx` composes the interface.

### `src/components`

Reusable layout and interface building blocks such as the responsive app shell, logo, avatars, progress indicators, empty states, and auth form.

### `src/config`

Stable product definitions: Bible metadata, navigation, Journey Figure profiles/unlock requirements, and reading plan templates.

### `src/lib`

Shared behavior including authentication, sessions, PostgreSQL/Prisma, Bible retrieval, reading progress, plans, community permissions, upload policy, Cloudinary media signing, database-backed rate limiting, and utilities.

### `prisma`

PostgreSQL schema, committed migrations, and repeatable seed data. Passwords are not hardcoded in the seed. Administrator bootstrap values come from environment variables, and the optional shared portfolio demo is marked `isDemo=true`.

## Security and ownership boundaries

- Personal records are always related to an authenticated user.
- API routes derive user identity from a signed HTTP-only session cookie instead of trusting a browser-supplied user ID.
- User writes are blocked for the shared demo account at the API layer.
- Admin routes use a separate admin-role guard.
- Community visibility, blocking, and follower checks happen server-side before protected content/media is delivered.
- Profile-photo delivery checks blocking before reading photo metadata or issuing an object-storage URL.
- Passwords are hashed with bcrypt.
- Security headers are applied globally through Next.js configuration.

## Uploaded media architecture

PostgreSQL stores **metadata and object keys, not media bytes**.

1. The browser requests a short-lived upload URL from `/api/uploads`.
2. The server validates the actor, role/community permission, MIME type, size, and a shared PostgreSQL rate limit.
3. Images are decoded client-side, resized, re-encoded as WebP, and thereby stripped of original metadata.
4. The server signs a scoped upload authorization with `authenticated` delivery and overwrites disabled; the browser uploads directly to Cloudinary while the Cloudinary API secret remains server-only.
5. Before a database record is attached, the server calls Cloudinary's authenticated Admin API to verify public ID, asset type, format, and byte size.
6. PostgreSQL stores the Cloudinary public ID plus type/size/dimensions.
7. Downloads are authorized in Lumina first, then redirected to a five-minute signed Cloudinary download URL.

This keeps large community video bodies out of Next.js/Vercel Functions while preventing ordinary public Cloudinary delivery URLs from bypassing Lumina's privacy checks.

## Shared rate limiting

`src/lib/rate-limit.ts` uses the `RateLimitBucket` PostgreSQL table and an atomic `INSERT ... ON CONFLICT ... UPDATE` counter. It therefore works across multiple server instances instead of relying on a process-local `Map`. Expired rows are cleaned opportunistically so no paid external cron is required for the portfolio deployment.

## Testing and CI

- `tests/unit`: 28 focused Vitest tests around authentication, community permissions/privacy, ownership, admin authorization, upload policy, profile-photo blocking, and reading completion.
- `tests/e2e`: 6 Playwright flows covering auth, journal ownership, community visibility, blocking, admin authorization/login, and a complete Bible-reading action.
- `.github/workflows/ci.yml`: PostgreSQL service, `npm ci`, migrations/seed, ESLint, TypeScript, Vitest, production build, and Playwright.

## Adding a feature

1. Add/update a Prisma model when persistence is required and commit a migration.
2. Put stable definitions in `src/config`.
3. Put reusable server behavior and security rules in `src/lib`.
4. Put interactive UI in `src/features/<feature>`.
5. Keep route pages focused on data loading and composition.
6. Validate all writes and enforce ownership/role/privacy server-side.
7. Add focused unit tests and an E2E flow when the change affects a critical user journey.
