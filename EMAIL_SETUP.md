# Email Setup Guide

## Gmail Configuration

To enable email sending functionality, you need to configure Gmail with an App Password:

### 1. Enable 2-Factor Authentication
- Go to your Google Account settings
- Navigate to Security → 2-Step Verification
- Enable 2-Step Verification if not already enabled

### 2. Generate App Password
- Go to Security → App passwords
- Select "Mail" as the app
- Select "Other" as the device and enter "Email Tracker"
- Copy the generated 16-character password

### 3. Environment Variables
Create a `.env.local` file in your project root with:

```env
# Database
DATABASE_URL="file:./dev.db"

# Email Configuration
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"
```

### 4. Test Email Sending
- Start the development server: `npm run dev`
- Go to Dashboard
- Click "Send Email" on any contact
- Preview and send the email

## Features Implemented

✅ **Send Email Dialog**
- Subject line with company interpolation
- Email body template with {Name} and {Company} placeholders
- Resume.pdf attachment automatically included
- Loading states and proper validation

✅ **Dashboard Integration**
- "Send Email" button in Actions column
- Button disabled for already sent emails
- Real-time status updates after sending

✅ **Email API**
- Nodemailer with Gmail SMTP
- PDF attachment support
- Contact status update to "Sent"
- Error handling and validation

✅ **UX Polish**
- Toast notifications for success/error
- Loading spinners during email sending
- Proper button states and transitions
- Responsive dialog design
