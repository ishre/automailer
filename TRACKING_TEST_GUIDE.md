# Email Tracking Test Guide

## How to Test Stage 3 Features

### 1. Send an Email with Tracking
1. Go to Dashboard
2. Click "Send Email" on any contact
3. In the dialog, you'll see the email body with a hidden tracking pixel
4. Send the email

### 2. Test Email Opening
1. Check your email client (Gmail, Outlook, etc.)
2. Open the received email
3. The tracking pixel will automatically load when the email is opened
4. This triggers the status update to "Opened"

### 3. Verify Dashboard Updates
1. Return to the Dashboard
2. Within 5 seconds, you should see:
   - Contact status changed to "Opened" with green badge
   - Toast notification: "Contact [Name] opened your email 🎉"
   - Row briefly highlights with green background animation

### 4. Test Tracking Pixel Directly
You can also test the tracking pixel directly by visiting:
```
http://localhost:3000/api/open/[CONTACT_ID].png
```
Replace `[CONTACT_ID]` with an actual contact ID from your database.

## Features Implemented

✅ **Tracking Pixel**
- Hidden 1x1 transparent PNG in email body
- Unique URL per contact: `/api/open/{contactId}.png`
- Automatically loads when email is opened

✅ **Status Updates**
- Contact status changes from "Sent" → "Opened"
- Idempotent updates (no spam on multiple opens)
- Real-time polling every 5 seconds

✅ **Visual Feedback**
- Green badge for "Opened" status
- Toast notification with celebration emoji
- Green background animation on row
- Button disabled for opened emails

✅ **UX Polish**
- Smooth animations with Framer Motion
- Auto-dismissing toasts (3 seconds)
- Proper color scheme for all statuses
- Responsive design maintained

## Troubleshooting

- **No status update?** Check browser console for errors
- **Pixel not loading?** Ensure email client allows images
- **Animation not working?** Check if Framer Motion is properly installed
- **Toast not showing?** Verify Sonner is configured in layout
