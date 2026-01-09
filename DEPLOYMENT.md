# Deployment Guide for Netlify

This guide explains how to deploy your application to Netlify.

## Prerequisites

1. A Netlify account
2. A Supabase project with the database configured
3. Git repository connected to Netlify

## Environment Variables

The application requires the following environment variables to be configured in Netlify:

### Required Variables

1. `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
2. `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous/public key

### Where to Find These Values

1. Log in to your Supabase dashboard
2. Go to Project Settings > API
3. Copy the "Project URL" and "anon public" key

## Netlify Configuration Steps

### Option 1: Configure via Netlify Dashboard (Recommended)

1. Log in to your Netlify dashboard
2. Go to your site
3. Navigate to: Site settings > Build & deploy > Environment variables
4. Click "Add a variable" or "Add environment variables"
5. Add each environment variable:
   - Key: `NEXT_PUBLIC_SUPABASE_URL`
   - Value: `https://your-project.supabase.co`
   - Click "Create variable"
6. Repeat for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
7. Trigger a new deploy

### Option 2: Configure via netlify.toml (Already Done)

The `netlify.toml` file in this project already includes the environment variables. However, for security best practices, you should still add them via the Netlify dashboard for production deployments.

## Build Configuration

The build is already configured in `netlify.toml`:

```toml
[build]
command = "npx next build"
publish = ".next"

[build.environment]
NEXT_PUBLIC_SUPABASE_URL = "your-url-here"
NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-key-here"

[[plugins]]
package = "@netlify/plugin-nextjs"
```

## Deployment Process

1. Push your code to your Git repository
2. Netlify will automatically detect the push and start a build
3. The build process will:
   - Install dependencies
   - Run Next.js build
   - Deploy to Netlify's CDN

## Troubleshooting

### Build Fails with "You cannot have two parallel pages"

This error occurs when there's a cached `route.ts` file conflicting with `page.tsx`:

1. Go to Netlify dashboard
2. Navigate to: Site settings > Build & deploy > Build settings
3. Click "Clear cache and retry deploy"
4. Or add this to your netlify.toml: `command = "rm -rf .next && npm run build"`

### Build Fails with "supabaseUrl is required"

This means the environment variables are not properly configured:

1. Check that variables are set in Netlify dashboard
2. Ensure variable names are exactly: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Trigger a new deploy after adding variables

### Build Succeeds but App Doesn't Work

1. Check browser console for errors
2. Verify environment variables are accessible at runtime
3. Ensure Supabase database migrations have been applied

## Security Notes

- Never commit sensitive credentials to Git
- Use Netlify's environment variable management for production
- The `netlify.toml` file in this project includes the variables for convenience, but consider using environment-specific configs for production
- Supabase Row Level Security (RLS) policies are enforced at the database level, providing an additional security layer

## Post-Deployment

After successful deployment:

1. Test authentication flows
2. Verify database connections
3. Check that all pages load correctly
4. Test user registration and login

## Additional Resources

- [Netlify Environment Variables Documentation](https://docs.netlify.com/environment-variables/overview/)
- [Next.js on Netlify Documentation](https://docs.netlify.com/frameworks/next-js/overview/)
- [Supabase Documentation](https://supabase.com/docs)
