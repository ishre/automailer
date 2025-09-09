# 🚀 Neon Database Deployment Checklist

## ✅ Pre-Deployment Setup

### 1. Update Environment Variables
Edit `.env.local` with your Neon credentials:
```env
DATABASE_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"
```

### 2. Test Local Connection
```bash
# Generate Prisma client
npx prisma generate

# Push schema to Neon
npx prisma db push

# Test connection
npm run migrate
```

### 3. Verify Everything Works
- ✅ Upload CSV file
- ✅ Send test email
- ✅ Check email tracking pixel
- ✅ Verify data persists after refresh

## 🌐 Vercel Deployment

### 1. Set Environment Variables in Vercel
Go to Vercel Dashboard → Settings → Environment Variables:

| Variable | Value | Environment |
|----------|-------|-------------|
| `DATABASE_URL` | Your Neon connection string | Production, Preview, Development |
| `DIRECT_URL` | Your Neon direct connection string | Production, Preview, Development |
| `EMAIL_USER` | Your Gmail address | Production, Preview, Development |
| `EMAIL_APP_PASSWORD` | Your Gmail app password | Production, Preview, Development |

### 2. Deploy
```bash
git add .
git commit -m "Migrate to Neon database"
git push
```

### 3. Post-Deployment Test
- ✅ Visit your Vercel URL
- ✅ Upload a CSV file
- ✅ Send an email
- ✅ Check that data persists

## 🔧 Troubleshooting

### Connection Issues
- Check connection string format
- Ensure `sslmode=require` is included
- Verify credentials are correct

### Migration Issues
- Run `npx prisma db push` after deployment
- Check Vercel function logs for errors
- Ensure both DATABASE_URL and DIRECT_URL are set

### Email Issues
- Verify Gmail app password is correct
- Check EMAIL_USER and EMAIL_APP_PASSWORD are set
- Test email sending locally first

## 🎉 Success Indicators

- ✅ CSV uploads work on Vercel
- ✅ Emails send successfully
- ✅ Contact data persists across deployments
- ✅ Email tracking works correctly
- ✅ Status updates are saved

## 📊 Neon Benefits

- **Free Tier**: 3GB storage, 1 database
- **Persistent**: Data survives deployments
- **Fast**: Optimized for serverless
- **Reliable**: Production-grade PostgreSQL
