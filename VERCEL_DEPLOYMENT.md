# Vercel Deployment Guide

## Environment Variables Required

Set these in your Vercel project settings:

### Database
```
DATABASE_URL="file:./dev.db"
```

### Email Configuration
```
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"
```

## Deployment Steps

1. **Push to GitHub** - Make sure all changes are committed and pushed
2. **Connect to Vercel** - Import your GitHub repository
3. **Set Environment Variables** - Add the variables above in Vercel dashboard
4. **Deploy** - Vercel will automatically build and deploy

## Build Configuration

The following changes have been made for Vercel compatibility:

- ✅ **Build Script**: `prisma generate && next build --turbopack`
- ✅ **Postinstall**: `prisma generate` runs after npm install
- ✅ **Vercel Config**: `vercel.json` with proper settings
- ✅ **Prisma Output**: Configured for production build

## Database Considerations

For production, consider upgrading from SQLite to:
- **Vercel Postgres** (recommended)
- **PlanetScale** (MySQL)
- **Neon** (PostgreSQL)

Update `DATABASE_URL` accordingly and run `npx prisma db push` after changing.

## Troubleshooting

If you still get Prisma errors:
1. Check that environment variables are set correctly
2. Ensure `prisma generate` runs during build
3. Verify database URL format
4. Check Vercel function logs for detailed errors
