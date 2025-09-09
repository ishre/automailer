# Neon Database Setup Guide

## Why Neon DB?

- ✅ **Free Tier**: 3GB storage, 1 database
- ✅ **PostgreSQL**: Full compatibility with Prisma
- ✅ **Serverless**: Perfect for Vercel deployment
- ✅ **Connection Pooling**: Built-in for better performance
- ✅ **Branching**: Database branching for development

## Setup Steps

### 1. Environment Variables

Add these to your Vercel Environment Variables:

```env
# Neon Database URLs
DATABASE_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
```

### 2. Local Development

Create `.env.local` file:

```env
# Neon Database URLs
DATABASE_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"

# Email Configuration
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"
```

### 3. Database Migration

Run these commands to set up your database:

```bash
# Generate Prisma client
npx prisma generate

# Push schema to Neon
npx prisma db push

# Test the connection
npm run migrate
```

### 4. Deploy to Vercel

1. **Set Environment Variables** in Vercel dashboard
2. **Deploy** your application
3. **Test** upload functionality

## Connection String Format

Your Neon connection string should look like:
```
postgresql://username:password@ep-xxx-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
```

## Troubleshooting

- **Connection issues**: Check your connection string format
- **Migration errors**: Ensure both DATABASE_URL and DIRECT_URL are set
- **SSL errors**: Make sure `sslmode=require` is in your connection string

## Benefits Over SQLite

- ✅ **Persistent data** across deployments
- ✅ **Better performance** for concurrent users
- ✅ **Scalable** as your app grows
- ✅ **Production-ready** database
