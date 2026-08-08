# Lumina setup on Windows without Docker

Lumina uses a normal PostgreSQL installation. Docker and SQLite are not required.

## 1. Install the required programs

### Node.js

Install Node.js 22.12 or newer. Open a new PowerShell window and confirm:

```powershell
node --version
npm --version
```

### PostgreSQL

Install PostgreSQL for Windows. During installation:

- Keep the PostgreSQL server selected.
- Keep pgAdmin selected.
- Keep the default port `5432` unless another program already uses it.
- Create and remember the password for the `postgres` user.
- Allow the installer to start the PostgreSQL service.

You do not need Docker.

## 2. Extract Lumina

Extract the ZIP to a simple path, for example:

```text
C:\Projects\Lumina
```

Open the folder containing `package.json`, `setup.ps1`, and `start.ps1`.

## 3. Open PowerShell in the project folder

Click the File Explorer address bar, type `powershell`, and press Enter.

Allow local scripts for this PowerShell window only:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## 4. Run automatic setup

```powershell
.\setup.ps1
```

The script asks for:

- PostgreSQL host: usually `localhost`
- PostgreSQL port: usually `5432`
- Database name: use `lumina`
- Database user: usually `postgres`
- The PostgreSQL password selected during installation

The script then:

1. Checks Node.js and npm.
2. Connects to PostgreSQL.
3. Creates the `lumina` database when needed.
4. Generates private session and scheduled-task secrets.
5. Writes `.env`.
6. Installs the packages.
7. Applies the PostgreSQL migration.
8. Adds plans, figure profiles, sample Scripture, and demo data.
9. Verifies the transparent figure and brand assets.

## 5. Start Lumina

```powershell
.\start.ps1
```

Open:

```text
http://localhost:3000
```

Demo account:

```text
Email: demo@lumina.app
Password: Welcome123!
```

Press `Ctrl+C` in PowerShell to stop the website.

## Starting it later

PostgreSQL normally starts with Windows. Open PowerShell in the Lumina folder and run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\start.ps1
```

## Manual setup

Use this method when the automatic script cannot find PostgreSQL tools.

### Create the database in pgAdmin

1. Open pgAdmin.
2. Connect to your local PostgreSQL server.
3. Right-click **Databases**.
4. Choose **Create → Database**.
5. Enter `lumina` as the database name.
6. Save.

### Create `.env`

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Generate two different secrets:

```powershell
node scripts/generate-secrets.mjs
```

Open `.env` and set your connection. Special characters in the password must be URL-encoded.

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/lumina?schema=public"
SESSION_SECRET="PASTE_THE_FIRST_GENERATED_VALUE"
CRON_SECRET="PASTE_THE_SECOND_GENERATED_VALUE"
NEXT_PUBLIC_APP_NAME="Lumina"
BIBLE_API_URL="https://bible-api.com"
```

Then run:

```powershell
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run verify:assets
npm run dev
```

## Using hosted PostgreSQL instead

A hosted PostgreSQL database can be used when installing PostgreSQL locally is not possible. Create a PostgreSQL database with your provider, copy its connection string into `DATABASE_URL`, and run:

```powershell
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

The provider must allow a standard PostgreSQL connection from your computer.

## Common problems

### `psql` is not recognized

The automatic script searches common PostgreSQL installation folders. When manual commands need `psql`, add the PostgreSQL `bin` folder to PATH or use pgAdmin instead. A common path is:

```text
C:\Program Files\PostgreSQL\17\bin
```

The installed version number may differ.

### Password authentication failed

Use the password selected during PostgreSQL installation. Confirm the username is `postgres`, then try signing in through pgAdmin.

### Port 5432 is already in use

Use the port selected by the PostgreSQL installer. Enter that port when `setup.ps1` asks for it. The same port must appear in `DATABASE_URL`.

### The database cannot be created

Create a database named `lumina` manually in pgAdmin, then rerun `setup.ps1`.

### `npm install` fails

Confirm internet access and run:

```powershell
npm cache verify
npm install
```

### Port 3000 is already in use

```powershell
npm run dev -- -p 3001
```

Then open `http://localhost:3001`.

### Reset all Lumina data

This permanently deletes all users, progress, notes, and settings in the configured database:

```powershell
.\reset-database.ps1
```

Type `RESET` only when you intend to delete everything.

## Production build

```powershell
.\build.ps1
npm run start
```

A production deployment also needs HTTPS, secure environment variables, regular PostgreSQL backups, and a scheduler for the protected daily-task endpoint.
