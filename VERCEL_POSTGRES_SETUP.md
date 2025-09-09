# Vercel Postgres Setup Guide

## Why SQLite Doesn't Work on Vercel

SQLite files are **ephemeral** on Vercel's serverless environment:
- Files get reset on each deployment
- No persistent storage between function invocations
- Uploads and data are lost

## Solution: Vercel Postgres

### Step 1: Create Vercel Postgres Database

1. Go to your Vercel project dashboard
2. Navigate to **Storage** tab
3. Click **Create Database** → **Postgres**
4. Choose a name (e.g., `emailtracker-db`)
5. Select a region close to your users
6. Click **Create**

### Step 2: Get Connection String

1. In your Postgres database settings
2. Go to **Connection Pooling** tab
3. Copy the **Connection String** (starts with `postgres://`)
4. It will look like: `postgres://default:password@host:port/verceldb?sslmode=require`

### Step 3: Set Environment Variable

1. Go to **Settings** → **Environment Variables**
2. Add new variable:
   - **Name**: `DATABASE_URL`
   - **Value**: Your Postgres connection string
   - **Environment**: Production, Preview, Development

### Step 4: Deploy and Migrate

1. **Push your changes** to GitHub
2. **Redeploy** on Vercel
3. **Run migration** (one-time setup):
   ```bash
   npx prisma db push
   ```

## Alternative: Other Cloud Databases

If you prefer other options:

### PlanetScale (MySQL)
```env
DATABASE_URL="mysql://username:password@host/database?sslaccept=strict"
```

### Neon (PostgreSQL)
```env
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"
```

### Supabase (PostgreSQL)
```env
DATABASE_URL="postgresql://postgres:password@host:port/postgres"
```

## Testing the Fix

After setting up Postgres:

1. **Upload CSV** - Should work and persist data
2. **Send emails** - Contacts should remain in database
3. **Track opens** - Status updates should persist
4. **Refresh page** - Data should still be there

## Cost Considerations

- **Vercel Postgres**: Free tier available (500MB, 1 database)
- **PlanetScale**: Free tier (1GB, 1 database)
- **Neon**: Free tier (3GB, 1 database)

## Troubleshooting

- **Connection issues**: Check environment variables are set correctly
- **Migration errors**: Ensure Prisma schema matches database
- **Data not persisting**: Verify you're using the correct DATABASE_URL
