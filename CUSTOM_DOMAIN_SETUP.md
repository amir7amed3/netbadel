# Custom Domain Setup for NetBadel

This guide will help you configure a custom domain (netbadel.net) for your Supabase project, so that Google OAuth shows your domain instead of the Supabase URL.

## Overview

Currently, when users sign in with Google, they see:
```
Choose an account to continue to moasihybyfcnfshfokfw.supabase.co
```

After setup, they will see:
```
Choose an account to continue to netbadel.net
```

## Prerequisites

- Access to your domain registrar (where you bought netbadel.net)
- Access to your Supabase Dashboard
- Access to your Google Cloud Console

## Step 1: Set Up Custom Domain in Supabase

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project **moasihybyfcnfshfokfw**
3. Navigate to **Settings** → **Custom Domains**
4. Click **"Add custom domain"**
5. Choose one of these options:
   - **Option A (Recommended)**: Use a subdomain like `api.netbadel.net`
   - **Option B**: Use the main domain `netbadel.net`

### Why use a subdomain?

Using `api.netbadel.net` is recommended because:
- You can use `netbadel.net` for your main website/landing page
- It clearly separates your API from your frontend
- It's a common industry practice

## Step 2: Configure DNS Records

After adding the custom domain in Supabase, you'll receive DNS configuration instructions. You need to add these records to your domain registrar:

### For Subdomain (api.netbadel.net)

Add a **CNAME record**:
```
Type: CNAME
Name: api (or api.netbadel.net depending on your registrar)
Value: [value provided by Supabase]
TTL: 3600 (or default)
```

### For Main Domain (netbadel.net)

Add an **A record** and/or **CNAME record**:
```
Type: A or CNAME
Name: @ (or netbadel.net depending on your registrar)
Value: [value provided by Supabase]
TTL: 3600 (or default)
```

### Common Domain Registrars

- **Namecheap**: Advanced DNS → Add New Record
- **GoDaddy**: DNS Management → Add Record
- **Cloudflare**: DNS → Add Record
- **Google Domains**: DNS → Custom Records

## Step 3: Wait for DNS Propagation

- DNS changes can take **15 minutes to 48 hours** to propagate globally
- You can check propagation status at [whatsmydns.net](https://www.whatsmydns.net/)
- Supabase will automatically provision an SSL certificate once DNS is verified

## Step 4: Update Google OAuth Configuration

Once your custom domain is verified and active in Supabase:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** → **Credentials**
3. Find your OAuth 2.0 Client ID for NetBadel
4. Click **Edit**
5. In **Authorized redirect URIs**, update/add:

   **If using subdomain (api.netbadel.net):**
   ```
   https://api.netbadel.net/auth/v1/callback
   ```

   **If using main domain (netbadel.net):**
   ```
   https://netbadel.net/auth/v1/callback
   ```

6. **Keep the old Supabase URL** temporarily during testing:
   ```
   https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback
   ```

7. Click **Save**

## Step 5: Update Your Application

Once your custom domain is verified and Google OAuth is updated:

### Update Environment Variables

Edit your `.env` file:

**If using subdomain:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://api.netbadel.net
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vYXNpaHlieWZjbmZzaGZva2Z3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4OTMzNTQsImV4cCI6MjA3NzQ2OTM1NH0.mCBmAdvRyorgCc_QLxcyQXEcKMqX03Sdpy7wx9CxFnQ
```

**If using main domain:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://netbadel.net
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vYXNpaHlieWZjbmZzaGZva2Z3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4OTMzNTQsImV4cCI6MjA3NzQ2OTM1NH0.mCBmAdvRyorgCc_QLxcyQXEcKMqX03Sdpy7wx9CxFnQ
```

### Restart Your Development Server

```bash
npm run dev
```

## Step 6: Test the Integration

1. Clear your browser cache and cookies
2. Go to your login page
3. Click "Continue with Google"
4. You should now see:
   ```
   Choose an account to continue to netbadel.net
   (or api.netbadel.net if using subdomain)
   ```
5. Complete the sign-in process
6. Verify you're redirected back and logged in successfully

## Troubleshooting

### DNS not propagating
- Wait up to 48 hours for full global propagation
- Check [whatsmydns.net](https://www.whatsmydns.net/) to see propagation status
- Try from different networks (mobile data vs WiFi)

### SSL certificate not issued
- Supabase automatically provisions SSL via Let's Encrypt
- This happens after DNS is verified
- Usually takes 5-15 minutes after DNS verification
- Check Supabase Dashboard for status

### Google OAuth showing old URL
- Make sure you've saved the new redirect URI in Google Console
- It can take a few minutes for Google's changes to take effect
- Try in an incognito/private window
- Clear browser cache

### redirect_uri_mismatch error
- Double-check the redirect URI in Google Console matches exactly:
  - `https://api.netbadel.net/auth/v1/callback` (if using subdomain)
  - `https://netbadel.net/auth/v1/callback` (if using main domain)
- No trailing slashes
- Must use HTTPS
- URI is case-sensitive

### Application not connecting to database
- Verify the NEXT_PUBLIC_SUPABASE_URL in your `.env` file
- Restart your development server
- Check Supabase Dashboard that the custom domain shows "Active"

### Rollback Plan

If you need to revert:

1. Change `.env` back to:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://moasihybyfcnfshfokfw.supabase.co
   ```
2. Keep both redirect URIs in Google Console during transition
3. Remove the old one only after everything works

## Important Notes

- **Don't remove the old Supabase redirect URI from Google Console** until you've confirmed the custom domain is working
- **Test thoroughly** before announcing the change to users
- **SSL is automatic** - Supabase handles certificate provisioning and renewal
- **Anon Key stays the same** - Only the URL changes
- **Mobile apps** - If you have mobile apps, you'll need to update their configurations too

## Production Deployment

When deploying to production (Netlify, Vercel, etc.):

1. Set the environment variables in your hosting platform
2. The custom domain will work automatically
3. Your frontend domain (e.g., www.netbadel.net) can be different from your API domain (api.netbadel.net)

## Support

If you encounter issues:
1. Check Supabase Dashboard → Custom Domains for status
2. Review DNS records in your registrar
3. Check Google Cloud Console OAuth configuration
4. Verify `.env` file is correctly updated
5. Contact Supabase support if the custom domain isn't activating

## Checklist

- [ ] Custom domain added in Supabase Dashboard
- [ ] DNS records configured in domain registrar
- [ ] DNS propagation verified (use whatsmydns.net)
- [ ] SSL certificate issued (check Supabase Dashboard)
- [ ] Google OAuth redirect URI updated
- [ ] `.env` file updated with new URL
- [ ] Development server restarted
- [ ] Google sign-in tested successfully
- [ ] Old Supabase redirect URI removed from Google Console (after testing)

---

**Need help?** Contact Supabase support or review their [Custom Domains documentation](https://supabase.com/docs/guides/platform/custom-domains).
