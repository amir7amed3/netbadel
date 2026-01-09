# Authentication Configuration Guide

This guide explains how to enable Google OAuth and email password resets for your application.

## Issue 1: Google OAuth Login Not Working

Google OAuth requires configuration in both Supabase and Google Cloud Console.

### Steps to Enable Google OAuth:

1. **Set up Google Cloud Console**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one
   - Navigate to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: "Web application"
   - Add Authorized redirect URIs:
     ```
     https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback
     ```
   - Save and copy your Client ID and Client Secret

2. **Configure Supabase**:
   - Go to your [Supabase Dashboard](https://supabase.com/dashboard/project/moasihybyfcnfshfokfw)
   - Navigate to "Authentication" → "Providers"
   - Find "Google" in the list
   - Toggle "Enable Sign in with Google" to ON
   - Paste your Google Client ID
   - Paste your Google Client Secret
   - Click "Save"

3. **Add Site URL**:
   - In Supabase Dashboard, go to "Authentication" → "URL Configuration"
   - Set Site URL to your production domain (e.g., `https://yourdomain.com`)
   - For local development, also add: `http://localhost:3000`
   - Add Redirect URLs:
     ```
     https://yourdomain.com/auth/callback
     http://localhost:3000/auth/callback
     ```

## Issue 2: Password Reset Emails Not Sending

Password reset emails require SMTP configuration in Supabase.

### Option A: Use Supabase's Built-in Email Service (Recommended for Testing)

By default, Supabase provides a basic email service for development. However, it has rate limits and may not work reliably.

### Option B: Configure Custom SMTP (Recommended for Production)

1. **Get SMTP Credentials**:
   Choose an email service provider:
   - **SendGrid** (recommended): [sendgrid.com](https://sendgrid.com/)
   - **Mailgun**: [mailgun.com](https://mailgun.com/)
   - **Amazon SES**: [aws.amazon.com/ses](https://aws.amazon.com/ses/)
   - **Gmail**: Use your Google account (not recommended for production)

2. **Configure SMTP in Supabase**:
   - Go to your [Supabase Dashboard](https://supabase.com/dashboard/project/moasihybyfcnfshfokfw)
   - Navigate to "Project Settings" → "Auth"
   - Scroll down to "SMTP Settings"
   - Enable "Enable Custom SMTP"
   - Enter your SMTP details:
     - **Host**: Your SMTP server (e.g., `smtp.sendgrid.net`)
     - **Port**: Usually 587 or 465
     - **Username**: Your SMTP username
     - **Password**: Your SMTP password
     - **Sender email**: The "from" email address (e.g., `noreply@yourdomain.com`)
     - **Sender name**: Your app name (e.g., "NetBadel")
   - Click "Save"

### Example SMTP Settings (SendGrid):
```
Host: smtp.sendgrid.net
Port: 587
Username: apikey
Password: <your-sendgrid-api-key>
Sender Email: noreply@yourdomain.com
Sender Name: NetBadel
```

### Example SMTP Settings (Gmail - Testing Only):
```
Host: smtp.gmail.com
Port: 587
Username: your-email@gmail.com
Password: <app-specific-password>
Sender Email: your-email@gmail.com
Sender Name: NetBadel
```

**Note**: For Gmail, you need to:
1. Enable 2-factor authentication on your Google account
2. Generate an "App Password" at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Use the app password (not your regular password)

## Testing

### Test Google OAuth:
1. Complete the configuration above
2. Visit your login page
3. Click "Continue with Google"
4. Sign in with your Google account
5. You should be redirected to profile setup

### Test Password Reset:
1. Complete the SMTP configuration above
2. Visit the forgot password page
3. Enter your email address
4. Click "Send Reset Link"
5. Check your email for the reset link
6. Click the link to reset your password

## Troubleshooting

### Google OAuth Issues:
- Verify the redirect URI matches exactly in both Google Console and Supabase
- Check that Google Provider is enabled in Supabase
- Check browser console for error messages
- Ensure cookies are enabled in your browser

### Email Issues:
- Verify SMTP credentials are correct
- Check spam/junk folder for password reset emails
- Ensure the sender email is verified with your SMTP provider
- Check Supabase logs for email delivery errors
- Test SMTP connection using a tool like [smtp-test-tool](https://www.smtper.net/)

## Production Checklist

Before deploying to production:
- [ ] Google OAuth configured with production domain
- [ ] Custom SMTP configured (not using Supabase default)
- [ ] Site URL set to production domain
- [ ] Redirect URLs include production domain
- [ ] Sender email domain verified with SMTP provider
- [ ] Email templates customized (optional)
- [ ] Rate limiting configured (optional)

## Need Help?

If you're still having issues:
1. Check Supabase logs: Dashboard → Logs → Auth Logs
2. Check browser console for JavaScript errors
3. Verify all URLs match your configuration
4. Ensure you saved all changes in Supabase Dashboard
