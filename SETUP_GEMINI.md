# 🚀 Quick Setup Guide - AI Draft Generation

## The Issue
The "Generate" button works but "Preview" shows nothing and "Send" doesn't have the AI draft because the **Gemini API key is not configured**.

## ✅ Quick Fix

### 1. Get Your Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" and create a new key
4. Copy the API key

### 2. Add to Environment Variables
Create or update your `.env.local` file in the project root:

```env
# Add this line to your .env.local file
GEMINI_API_KEY="your-actual-gemini-api-key-here"
```

### 3. Restart Development Server
```bash
# Stop the current server (Ctrl+C)
# Then restart
npm run dev
```

### 4. Test the Feature
1. Go to your dashboard
2. Click "Generate" next to any contact
3. Wait for "Draft generated successfully!" message
4. Click "Preview" to see the AI-generated email
5. Click "Send Email" to use the generated draft

## 🎯 What You'll Get

Once configured, the AI will generate:
- **Personalized subject lines** mentioning the company/role
- **Professional email bodies** under 120 words
- **Relevant technical skills** (React, Node.js, Python, etc.)
- **Company-specific content** showing genuine interest
- **Clear call-to-action** for job opportunities

## 🔧 Troubleshooting

### If you see "AI service not configured" error:
- Make sure your `.env.local` file has the correct API key
- Restart your development server after adding the key
- Check that there are no extra spaces or quotes around the key

### If the API key is invalid:
- Verify the key is correct in Google AI Studio
- Make sure you have access to the Gemini API
- Check if you've exceeded your quota

## 🎉 Success!
Once set up, you'll have a fully functional AI-powered email draft generation system that will dramatically speed up your job application process!

The system will:
- ✅ Generate personalized emails for each contact
- ✅ Show preview modals with the generated content
- ✅ Auto-populate the send email dialog with AI drafts
- ✅ Handle bulk generation for multiple contacts
- ✅ Provide clear error messages if something goes wrong
