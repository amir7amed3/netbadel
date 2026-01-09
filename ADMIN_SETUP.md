# Admin Setup Guide

## Creating Your First Admin User

To access the Admin Dashboard at `/admin`, you need at least one user with admin privileges.

### Step 1: Create a Regular Account

1. Navigate to `/auth/signup` in your app
2. Create an account with your email and password
3. Complete the profile setup

### Step 2: Promote User to Admin

You have two options to make a user an admin:

#### Option A: Using Supabase Dashboard

1. Go to your Supabase Dashboard
2. Navigate to **Table Editor** → **users**
3. Find your user by email
4. Edit the row and set `is_admin` to `true`
5. Save changes

#### Option B: Using SQL

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run this query (replace with your email):

```sql
UPDATE users
SET is_admin = true
WHERE email = 'your-email@example.com';
```

4. Verify with:

```sql
SELECT id, email, full_name, is_admin
FROM users
WHERE is_admin = true;
```

### Step 3: Access Admin Dashboard

1. Log out and log back in (to refresh your session)
2. Navigate to `/admin`
3. You should now have full admin access

## Admin Dashboard Features

Once you have admin access, you can:

- **View Statistics**: Users, listings, exchanges, and simulation status
- **Manage Users**: View all registered users and their information
- **Manage Listings**: Edit, activate/deactivate, or delete any listing
- **Manage Exchanges**: View all matched pairs
- **Customize Branding**: Change app name, logo, and colors
- **Generate Sample Data**: Create test users and listings
- **Simulate Live Traffic**: Preview fake user activity

## Security Notes

- Admin access is controlled by the `is_admin` boolean column
- Only admins can access `/admin` route
- Non-admin users are automatically redirected
- Admin privileges give full access to manage all platform data
- Be careful who you grant admin access to

## Troubleshooting

**Problem**: Still can't access `/admin` after setting `is_admin = true`

**Solution**:
1. Log out completely
2. Clear browser cache/cookies
3. Log back in
4. Try accessing `/admin` again

**Problem**: Changes to branding not saving

**Solution**:
1. Check that `app_settings` table exists
2. Verify RLS policies allow admin write access
3. Check browser console for errors
