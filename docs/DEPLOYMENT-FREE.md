# Lumina — no-card portfolio deployment

This guide is intentionally designed for a **$0 portfolio/demo deployment that does not require a bank card, PayPal, Google Pay, or a checkout flow** for the services used by Lumina itself.

Recommended stack:

- **Vercel Hobby** — Next.js hosting for a personal/non-commercial portfolio.
- **Neon Free** — PostgreSQL.
- **Cloudinary Free** — authenticated image/video storage and delivery.
- **GitHub** — repository and CI.

> Checked August 2026: Cloudinary explicitly advertises its Free plan as $0 with no credit card required. Neon explicitly advertises its Free plan as $0 with no credit card required. Vercel's Hobby plan is the free personal/non-commercial tier. If any dashboard unexpectedly asks you to upgrade or enter payment details, do not proceed with that paid feature.

## 1. Before you begin

You need:

- a GitHub account;
- a Vercel account;
- a Neon Free database;
- a Cloudinary Free account;
- Node.js 22.12+ locally.

Do **not** put secrets in GitHub commits or in variables whose names begin with `NEXT_PUBLIC_`.

## 2. Install and verify the project locally

From the project folder:

```powershell
npm install
npm run db:generate
```

Playwright Chromium was already installed if your earlier `npx playwright install chromium` completed successfully. Otherwise run:

```powershell
npx playwright install chromium
```

Do not run `npm audit fix --force` during setup. Get the project building first; dependency upgrades can be reviewed separately.

## 3. Configure Neon Free PostgreSQL

1. Create a Neon account and choose the **Free** plan.
2. Create a project/database.
3. Copy the PostgreSQL connection string.
4. In your local PowerShell session, set it temporarily:

```powershell
$env:DATABASE_URL="YOUR_NEON_CONNECTION_STRING"
```

5. Apply migrations. If this is a fresh database that has **not** previously failed a Lumina migration, run:

```powershell
npm run db:deploy
npx prisma migrate status
```

If you previously saw Prisma `P3018` for `20260808051953_community_polish_followup` with `CommunityPostShare does not exist`, this archive includes the ordering fix. Recover the failed migration first:

```powershell
npx prisma migrate resolve --rolled-back 20260808051953_community_polish_followup
npm run db:deploy
npx prisma migrate status
```

6. Bootstrap the administrator only from your trusted local shell:

```powershell
$env:INITIAL_ADMIN_EMAIL="you@example.com"
$env:INITIAL_ADMIN_PASSWORD="use-a-strong-password-over-12-characters"
$env:SEED_DEMO_ACCOUNT="true"
$env:DEMO_ACCOUNT_EMAIL="demo@lumina.app"

npm run db:seed

Remove-Item Env:INITIAL_ADMIN_PASSWORD
Remove-Item Env:INITIAL_ADMIN_EMAIL
```

Never publish the admin password in `.env.example`, README, Vercel variables, screenshots, or your portfolio.

## 4. Create Cloudinary Free media storage — no card and no upload preset

### 4.1 Create the account

1. Sign up for Cloudinary's **Free** Image & Video API plan using email, Google, or GitHub.
2. Do not upgrade to a paid plan.
3. Open your Cloudinary Console.
4. Find your product environment's **Cloud name**, **API Key**, and **API Secret**.

Lumina does **not** require:

- a credit/debit card;
- PayPal or Google Pay;
- a Cloudflare account;
- an S3 bucket;
- CORS configuration;
- an unsigned upload preset.

### 4.2 Add the three local variables

In your local `.env`:

```dotenv
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

The API key may be sent to Cloudinary by the browser as part of a signed upload. The **API secret must stay server-side** and must never be placed in a `NEXT_PUBLIC_*` variable.

Restart `npm run dev` after changing `.env`.

### 4.3 How Lumina uploads media now

The upload flow is:

```text
Browser selects a file
        │
        ▼
Lumina /api/uploads
  - checks login/demo state
  - checks permissions
  - checks MIME type + size
  - applies PostgreSQL rate limit
  - generates a Cloudinary signature
        │
        ▼
Browser uploads directly to Cloudinary
  - authenticated delivery type
  - generated public ID scoped to the user
  - overwrite is disabled to prevent signed-upload replay from replacing a verified asset
  - API secret is never sent to the browser
        │
        ▼
Lumina verifies the uploaded asset through Cloudinary Admin API
        │
        ▼
PostgreSQL stores public ID + metadata only
```

Images are resized and re-encoded to WebP in the browser first. Community video is uploaded directly from the browser to Cloudinary, so the video body does not pass through a Vercel Function.

### 4.4 Privacy behavior

Lumina uploads user media using Cloudinary's **authenticated** delivery type rather than ordinary public delivery.

When someone requests a profile photo or community media:

1. Lumina checks authentication.
2. Lumina checks blocking/visibility/follower rules.
3. Only then does the server create a short-lived Cloudinary download URL.
4. The browser is redirected to that temporary URL.

This preserves the profile-photo blocking fix and community visibility checks.

## 5. Verify locally before deploying

Run:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Then manually test:

- register and log in;
- the read-only demo account;
- profile-photo upload;
- community image upload;
- one small MP4/WebM upload;
- block/unblock behavior;
- journal ownership;
- admin login;
- reading completion.

If Cloudinary is not configured, the reading/journal parts can still work, but upload-related features will return a clear media-storage configuration error.

## 6. Push to GitHub

After `npm install`, make sure your refreshed `package-lock.json` is committed.

Typical sequence:

```powershell
git status
git add .
git commit -m "Harden portfolio deployment and use Cloudinary media storage"
git push
```

GitHub Actions will run lint, TypeScript, Vitest, build, and Playwright against a temporary PostgreSQL service.

## 7. Deploy on Vercel Hobby

1. In Vercel, import your GitHub repository.
2. Keep the project on **Hobby**.
3. Do not enable paid add-ons, AI Gateway billing, paid storage, a paid domain, or Pro features.
4. Add these environment variables:

```text
DATABASE_URL
SESSION_SECRET
CRON_SECRET
SEED_DEMO_ACCOUNT=true
DEMO_ACCOUNT_EMAIL=demo@lumina.app
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

Optional integrations:

```text
API_BIBLE_KEY
API_BIBLE_URL
GROQ_API_KEY
GROQ_MODEL
```

Do **not** add `INITIAL_ADMIN_PASSWORD` to Vercel. Bootstrap the administrator from your local trusted terminal instead.

5. Deploy.
6. Open the production URL in an incognito/private window.
7. Test the read-only demo and one newly registered account.
8. Upload one small image and confirm it appears in the Cloudinary Media Library.

## 8. Keep the portfolio safely within free usage

For a portfolio demo:

- keep the shared demo account read-only;
- limit your own test video uploads;
- delete unused media from Cloudinary;
- avoid placing the deployment link on high-traffic public forums;
- do not enable paid Cloudinary add-ons;
- do not upgrade Neon or Vercel;
- use the default `vercel.app` domain rather than buying a domain.

Cloudinary Free uses monthly credits for transformations, storage, and bandwidth. Lumina deliberately uses short-lived authenticated download URLs for private user media; Cloudinary documents that this download flow is not CDN-cached and consumes more bandwidth than ordinary public delivery, so keep portfolio videos short and small. If you approach the free allowance, stop uploading large videos or remove test assets rather than upgrading.

## 9. Troubleshooting

### `Media storage is not configured`

One of these is missing:

```text
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

Restart the development server after adding them.

### Cloudinary says `Invalid Signature`

Check that:

- `CLOUDINARY_API_SECRET` is the current secret from the same product environment as the cloud name/API key;
- there are no accidental quotes/spaces copied into the value;
- your computer clock is reasonably correct;
- you restarted Next.js after changing `.env`.

### Upload succeeds but Lumina says verification failed

Lumina checks the public ID, authenticated delivery type, resource type, file format, and exact byte size before attaching the upload to a database record. Delete the failed test asset from Cloudinary and try again. If the issue persists, inspect the Cloudinary response and server console.

### Video upload is slow

The 25 MB limit is an application maximum, not a recommendation. For a portfolio demo, use short videos of a few megabytes so you conserve Cloudinary bandwidth/credits and recruiters do not wait on large uploads.

### Vercel asks for a payment method

Do not enter one. Confirm the project/account is on Hobby and that you are not trying to enable a paid product or purchase a domain. The Lumina application itself does not depend on Vercel Blob, Vercel AI Gateway, or any paid Vercel add-on.

## 10. Final portfolio architecture

```text
GitHub
  │ push / CI
  ▼
Vercel Hobby ─────────────► Neon Free PostgreSQL
     │
     │ signed upload authorization
     ▼
Cloudinary Free
  images + videos
```

PostgreSQL stores application data and media metadata. Cloudinary stores the actual image/video bytes. Vercel runs the Next.js application. No card-based storage account is required for this setup.
