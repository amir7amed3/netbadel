# Google OAuth Configuration Guide

Follow these steps to enable Google sign-in for your application.

## Step 1: Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client ID**
5. If prompted, configure the OAuth consent screen first:
   - User Type: External (or Internal for workspace)
   - Add your app name, support email, and developer contact
   - Add scopes if needed (email, profile are typically sufficient)
   - Add test users if in testing mode
6. Select **Web application** as the application type
7. Give it a name (e.g., "NetBadel Web App")
8. Add **Authorized redirect URIs**:
   ```
   https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback
   ```
9. Click **Create**
10. Copy the **Client ID** and **Client Secret** that appear

## Step 2: Enable Google Provider in Supabase

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (moasihybyfcnfshfokfw)
3. Navigate to **Authentication** → **Providers**
4. Scroll down and find **Google** in the list
5. Toggle it to **Enabled**
6. Paste your **Client ID** from Google Console
7. Paste your **Client Secret** from Google Console
8. Click **Save**

## Step 3: Test the Integration

1. Clear your browser cache and cookies (optional but recommended)
2. Navigate to your login page
3. Click the "Continue with Google" button
4. You should be redirected to Google's sign-in page
5. Select your Google account
6. Grant permissions
7. You should be redirected back to your app and logged in

## Troubleshooting

### Error: "Unsupported provider: provider is not enabled"
- Make sure you've enabled the Google provider in Supabase Dashboard
- Verify you've clicked "Save" after entering credentials

### Error: "redirect_uri_mismatch"
- Make sure the redirect URI in Google Console exactly matches:
  ```
  https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback
  ```
- No trailing slashes
- Must use HTTPS
- Must match your Supabase project URL

### Error: "refused to connect"
- This usually means Google OAuth is not configured in Supabase
- Follow Step 2 above to enable and configure the provider

### Users redirected to profile-setup
- This is expected behavior for new Google sign-ins
- Users need to complete their profile before accessing the app

## Important Notes

- Google OAuth credentials are project-specific
- Keep your Client Secret secure and never commit it to version control
- If you change your Supabase project, you'll need to update the redirect URI
- Test with multiple Google accounts to ensure it works consistently
- Consider adding your production domain to authorized redirect URIs when deploying

## Custom Domain Setup (Optional but Recommended)

To make Google show "netbadel.net" instead of "moasihybyfcnfshfokfw.supabase.co" in the sign-in screen:

See **[CUSTOM_DOMAIN_SETUP.md](./CUSTOM_DOMAIN_SETUP.md)** for detailed instructions on:
- Setting up a custom domain in Supabase
- Configuring DNS records
- Updating Google OAuth to use your custom domain
- Testing the integration

## Production Deployment

When deploying to production (e.g., Netlify, Vercel):

1. If using a custom domain (see CUSTOM_DOMAIN_SETUP.md):
   - Your redirect URI will be: `https://api.netbadel.net/auth/v1/callback` (or your chosen domain)
2. If not using custom domain:
   - Your redirect URI will be: `https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback`
3. Make sure your NEXT_PUBLIC_SUPABASE_URL environment variable is set correctly
4. The callback will use the same Supabase URL regardless of your deployment domain
