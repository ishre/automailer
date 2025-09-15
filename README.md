## EmailTracker

EmailTracker is a Next.js 14 application for sending personalized outreach emails, tracking opens via a 1x1 pixel, and automatically scheduling follow‑ups. It uses Google OAuth for authentication, Prisma with PostgreSQL, and Nodemailer for email delivery. AI-assisted draft generation is available via Gemini.

Important access note: authentication is currently restricted to admin emails only, controlled via `ALLOWED_EMAILS`. You can change this at any time (see Access Control).

### Key Features

- Email sending with Gmail SMTP (App Password)
- Open tracking with unique 1x1 pixel per contact
- Two-stage automated follow-ups with business-hours scheduling
- AI draft generation (subject + body) via Gemini
- CSV upload for bulk contacts
- Per-contact timeline and status updates
- Dashboard to manage contacts, sending, and follow-ups
- Settings to configure display name, signature, follow-up delays, and notifications

### Tech Stack

- Next.js App Router, TypeScript, Tailwind
- NextAuth (Google) with JWT sessions
- Prisma ORM with PostgreSQL (Neon/Vercel Postgres compatible)
- Nodemailer (Gmail SMTP via App Password)
- Vercel-ready (serverless API routes)

---

## Quick Start

1) Clone and install
```bash
git clone https://github.com/ishre/automailer.git
cd emailtracker
npm install
```

2) Create `.env.local`
Copy the template below and fill in values (see Example Environment Variables).

3) Set up the database
```bash
npx prisma generate
npx prisma db push
```

4) Run the app
```bash
npm run dev
```
Visit http://localhost:3000

---

## Example Environment Variables

Create a `.env.local` file in the project root with the following:

```env
# App
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-random-secret"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"

# Auth (Google OAuth)
GOOGLE_CLIENT_ID="your-google-oauth-client-id"
GOOGLE_CLIENT_SECRET="your-google-oauth-client-secret"

# Access control (comma-separated emails). Default is a single admin.
ALLOWED_EMAILS="admin@example.com"

# Database (PostgreSQL recommended for dev/prod)
DATABASE_URL="postgresql://username:password@host/db?sslmode=require"
# Optional, for Prisma migrations on some providers
DIRECT_URL="postgresql://username:password@host/db?sslmode=require"

# Email (Gmail SMTP with App Password)
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"

# AI (Gemini)
GEMINI_API_KEY="your-gemini-api-key-here"

# Cron and batch processing
CRON_SECRET="your-secret-key"
FOLLOWUP_BATCH_SIZE="25"
```

Notes:
- If you prefer Vercel Postgres or Neon, set `DATABASE_URL` accordingly (see `NEON_SETUP.md` and `VERCEL_POSTGRES_SETUP.md`).
- `ALLOWED_EMAILS` controls who can sign in; see Access Control.

---

## Access Control (Admin‑Only by Default)

Sign‑in is restricted to emails listed in `ALLOWED_EMAILS`.

- Where it’s enforced: `lib/auth.ts` in the NextAuth `signIn` callback.
- Default: Only the maintainer email is allowed if you don’t set `ALLOWED_EMAILS`.
- To allow multiple admins: set `ALLOWED_EMAILS` to a comma‑separated list, e.g. `admin1@example.com,admin2@example.com`.

To remove the restriction entirely (not recommended), you can modify the `signIn` callback to always return `true`.

---

## Core Workflows

### Upload Contacts
- Navigate to Upload page
- Import `sample-contacts.csv` or your own CSV with headers: `name,email,company,role`

### Send Email
- From Dashboard, click "Send Email" for a contact
- Edit subject/body; default templates interpolate `{Name}` and `{Company}`
- Emails include a hidden tracking pixel and optional signature/attachment

### Track Opens
- Each email embeds a unique pixel served by `/api/open/[id].png`
- When opened, the contact’s status and open metrics update

### Follow‑ups
- Automatic two‑stage follow‑ups are scheduled within business hours
- You can stop follow‑ups per contact or globally via Settings

### AI Drafts
- Use the Generate Draft action to create a subject/body from templates via Gemini

---

## Configuration and Settings

Navigate to Settings to configure:
- Email display name and signature
- Follow‑up delays (minutes) and business hours/timezone
- Open notifications and profile name

These map to the `Settings` model in Prisma and are persisted in your database.

---

## Deployment

1) Configure env vars in your hosting platform (Vercel, etc.). At minimum:
- `DATABASE_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `EMAIL_USER`, `EMAIL_APP_PASSWORD`, `ALLOWED_EMAILS`, `GEMINI_API_KEY` (optional), `NEXT_PUBLIC_BASE_URL`, `CRON_SECRET`

2) Build and deploy
```bash
npm run build
npm start
```

See `VERCEL_DEPLOYMENT.md`, `VERCEL_POSTGRES_SETUP.md`, and `NEON_SETUP.md` for provider‑specific guidance.

---

## Cron for Follow‑ups

Use the helper script to print a curl you can schedule:

```bash
node scripts/setup-cron.js
```

This triggers `POST /api/cron/followups` with `Authorization: Bearer <CRON_SECRET>`. Schedule it (e.g., every 10–15 minutes) with your preferred cron service.

---

## Scripts

Useful scripts under `scripts/`:
- `setup-cron.js`: Print a curl to trigger follow‑up processing
- `test-followups.js`: Manually invoke follow‑up processing
- `test-tracking.js` / `test-tracking-pixel.js`: Validate pixel tracking
- `migrate-to-postgres.js`: Local data migration helper

---

## Troubleshooting

- Authentication fails: verify `ALLOWED_EMAILS`, Google OAuth credentials, and `NEXTAUTH_URL`
- Emails not sending: confirm `EMAIL_USER` and `EMAIL_APP_PASSWORD`; check Gmail App Password
- Pixel/open tracking not updating: confirm `NEXT_PUBLIC_BASE_URL` and that your email client loads images
- Prisma errors: verify `DATABASE_URL` and run `npx prisma generate && npx prisma db push`
- 401 on cron: ensure `CRON_SECRET` matches your scheduler

---

## License

Proprietary – internal use only unless explicit permission is granted.
