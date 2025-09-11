# AI Email Draft Generation - Setup Guide

## 🚀 Overview

Your email tracker now includes AI-powered draft generation using Google Gemini 1.5 Flash! This feature automatically creates personalized job application emails for each contact based on their company, role, and other details.

## 🔧 Setup Instructions

### 1. Get Your Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" and create a new key
4. Copy the API key

### 2. Configure Environment Variables

Create or update your `.env.local` file with:

```env
# Add this line to your existing .env.local file
GEMINI_API_KEY="your-actual-gemini-api-key-here"
```

### 3. Test the Setup

Run the test script to verify everything works:

```bash
node scripts/test-ai-draft.js
```

## ✨ Features

### Individual Draft Generation
- Click "Generate" button next to any contact
- AI creates personalized email based on contact details
- Real-time status indicators (Generating, Generated, Failed)

### Bulk Draft Generation
- Select multiple contacts using checkboxes
- Click "Generate Drafts" in the bulk actions bar
- Processes contacts in batches to avoid rate limits

### Draft Preview
- Click "Preview" button to see generated email
- View contact info, subject line, and email body
- Option to send the draft directly or edit it

### Smart Email Integration
- Generated drafts automatically populate the send email dialog
- Visual indicator shows when using AI-generated content
- Fallback to default template if no draft available

## 🎯 AI Email Features

The AI generates emails that:
- ✅ Stay under 120 words for better engagement
- ✅ Mention recipient by name and company
- ✅ Reference specific role and company
- ✅ Highlight relevant tech skills (React, Node.js, Python, etc.)
- ✅ Show enthusiasm for the specific opportunity
- ✅ Include clear call-to-action
- ✅ Maintain professional yet enthusiastic tone
- ✅ Mention being a final year MTech CSE student

## 📊 Database Schema

New fields added to contacts table:
- `draftSubject` - Generated email subject
- `draftBody` - Generated email body
- `draftStatus` - Generation status (Not Generated, Generating, Generated, Failed)
- `draftGeneratedAt` - Timestamp when draft was created
- `draftError` - Error message if generation failed

## 🔄 Workflow

1. **Upload Contacts** - Import your contact list via CSV
2. **Generate Drafts** - Use individual or bulk generation
3. **Preview & Edit** - Review generated emails before sending
4. **Send Emails** - Use generated drafts or fallback to templates
5. **Track Opens** - Monitor email engagement with existing tracking

## 🛠️ Technical Details

### API Endpoints
- `POST /api/generate-draft` - Generate single or bulk drafts
- Uses Google Gemini 1.5 Flash model for cost-effectiveness
- Implements rate limiting and error handling

### Error Handling
- API failures are gracefully handled
- Failed generations show error status
- Retry options available for failed drafts
- User-friendly error messages

### Performance
- Bulk generation processes in batches of 3
- 1-second delay between batches
- Real-time progress indicators
- Efficient database updates

## 🎨 UI Enhancements

### Contact Table
- New "Draft Status" column with visual indicators
- Generate/Preview buttons for each contact
- Status icons (wand, checkmark, error, loading)

### Bulk Actions
- "Generate Drafts" button in selection toolbar
- Progress tracking for bulk operations
- Clear visual feedback

### Preview Modal
- Full-screen draft preview
- Contact information display
- Generated timestamp
- Direct send option

## 🔒 Security & Privacy

- API keys stored securely in environment variables
- No sensitive data logged
- Rate limiting prevents API abuse
- Error messages don't expose internal details

## 📈 Cost Optimization

- Uses Gemini 1.5 Flash (most cost-effective model)
- Batched requests to minimize API calls
- Efficient prompt engineering
- Cached results in database

## 🚨 Troubleshooting

### Common Issues

1. **"GEMINI_API_KEY not set"**
   - Add your API key to `.env.local`
   - Restart your development server

2. **"API_KEY_INVALID"**
   - Verify your API key is correct
   - Check if the key is active in Google AI Studio

3. **"QUOTA_EXCEEDED"**
   - You've hit your API usage limit
   - Wait for quota reset or upgrade plan

4. **Drafts not generating**
   - Check browser console for errors
   - Verify API key permissions
   - Check network connectivity

### Debug Mode

Run the test script to diagnose issues:
```bash
node scripts/test-ai-draft.js
```

## 🎉 Success!

Your email tracker now has AI-powered draft generation! This will dramatically increase your outreach efficiency while maintaining personalization. The system is designed to be:

- **Fast** - Generate multiple drafts quickly
- **Smart** - Personalized for each contact
- **Reliable** - Robust error handling
- **Cost-effective** - Optimized API usage
- **User-friendly** - Intuitive interface

Happy job hunting! 🚀
