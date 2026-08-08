# Lumina architecture

Lumina is organized by responsibility so product features can grow without turning pages into large all-purpose files.

## Application layers

### `src/app`

Next.js routes, page composition, loading/error states, and server endpoints. Pages retrieve data and compose feature components. Endpoints validate input, check the signed-in user, and call shared application logic.

### `src/features`

Interactive components grouped by product feature:

- Bible reading and study tools
- Today workflow
- Journal
- Journey Figures
- Library
- Memory review
- Notifications
- Reading plans
- Settings

### `src/components`

Reusable layout and interface building blocks, including the responsive application shell, brand logo, progress bars, empty states, and section headings.

### `src/config`

Stable product definitions that are easier to review outside page code:

- Bible book and chapter metadata
- Daily verses
- Journey Figure profiles and unlock requirements
- Navigation
- Guided plan templates

### `src/lib`

Shared server-side behavior:

- Authentication and signed sessions
- PostgreSQL/Prisma client
- Bible chapter retrieval and caching
- Dashboard data
- Reading plans
- Reading rhythm tracking
- Journey Figure unlock checks
- Dates, validation support, and utilities

### `prisma`

The PostgreSQL schema, committed initial migration, and repeatable seed data. The seed creates the plan library, 33 figure profiles, sample Bible chapters, and a demo user.

## Data boundaries

- Every personal record includes a user relationship.
- Server endpoints identify the user from an HTTP-only signed cookie rather than accepting a user ID from the browser.
- Custom reading plans are owned by one user and are not visible to other accounts.
- Journey Figure unlocks are permanent records; changing a streak never deletes them.
- Bible chapters fetched from the configured source are cached in PostgreSQL.

## Adding a feature

1. Add or update the Prisma model when new persisted data is required.
2. Commit a migration.
3. Put stable definitions in `src/config`.
4. Put reusable server behavior in `src/lib`.
5. Put interactive UI in a dedicated `src/features/<feature>` folder.
6. Keep the route page focused on loading data and composing the screen.
7. Add input validation and user-ownership checks to server endpoints.
