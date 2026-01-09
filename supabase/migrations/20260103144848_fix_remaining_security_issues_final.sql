/*
  # Fix Remaining Security and Performance Issues

  ## Changes Made

  1. **Add Missing Foreign Key Indexes**
    - Add index on listings.approved_by
    - Add index on messages.match_id
    - Add index on testimonials.listing_removal_id
    - Add index on trust_ratings.match_id
    - Add index on user_admin_roles.granted_by
    - Add index on user_admin_roles.role_id
    - Add index on welcome_message.updated_by
  
  2. **Remove Unused Indexes**
    - Drop idx_matches_user1_id (not being used)
  
  3. **Fix Multiple Permissive Policies**
    - Consolidate policies on app_settings, categories, and faqs
    - Use role-specific policies to avoid overlap
  
  4. **Fix Security Definer Views**
    - Explicitly recreate views with SECURITY INVOKER
    - Add proper grants for access control
*/

-- 1. Add missing foreign key indexes
CREATE INDEX IF NOT EXISTS idx_listings_approved_by ON public.listings(approved_by);
CREATE INDEX IF NOT EXISTS idx_messages_match_id ON public.messages(match_id);
CREATE INDEX IF NOT EXISTS idx_testimonials_listing_removal_id ON public.testimonials(listing_removal_id);
CREATE INDEX IF NOT EXISTS idx_trust_ratings_match_id ON public.trust_ratings(match_id);
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_granted_by ON public.user_admin_roles(granted_by);
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_role_id ON public.user_admin_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_welcome_message_updated_by ON public.welcome_message(updated_by);

-- 2. Remove unused index
DROP INDEX IF EXISTS public.idx_matches_user1_id;

-- 3. Fix multiple permissive policies
-- For app_settings: Create separate policies for anon and authenticated
DROP POLICY IF EXISTS "Allow viewing app settings" ON public.app_settings;
DROP POLICY IF EXISTS "Only admins can modify app settings" ON public.app_settings;

-- Anon users can view settings
CREATE POLICY "Anon can view app settings"
  ON public.app_settings
  FOR SELECT
  TO anon
  USING (true);

-- Authenticated users can view and admins can modify
CREATE POLICY "Authenticated users access to app settings"
  ON public.app_settings
  FOR ALL
  TO authenticated
  USING (
    -- Everyone can read
    true
  )
  WITH CHECK (
    -- Only admins can modify
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (SELECT auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- For categories: Create separate policies for anon and authenticated
DROP POLICY IF EXISTS "Allow viewing categories" ON public.categories;
DROP POLICY IF EXISTS "Allow admins to manage categories" ON public.categories;

-- Anon users can view categories
CREATE POLICY "Anon can view categories"
  ON public.categories
  FOR SELECT
  TO anon
  USING (true);

-- Authenticated users can view, admins can modify
CREATE POLICY "Authenticated users access to categories"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (
    -- Everyone can read, or admin for all operations
    true
  )
  WITH CHECK (
    -- Only admins can modify
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  );

-- For faqs: Create separate policies for anon and authenticated
DROP POLICY IF EXISTS "Allow viewing FAQs" ON public.faqs;
DROP POLICY IF EXISTS "Allow admins to manage FAQs" ON public.faqs;

-- Anon users can view FAQs
CREATE POLICY "Anon can view FAQs"
  ON public.faqs
  FOR SELECT
  TO anon
  USING (true);

-- Authenticated users can view, admins can modify
CREATE POLICY "Authenticated users access to FAQs"
  ON public.faqs
  FOR ALL
  TO authenticated
  USING (
    -- Everyone can read, or admin for all operations
    true
  )
  WITH CHECK (
    -- Only admins can modify
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  );

-- 4. Explicitly recreate views without security definer
-- Drop and recreate each view with explicit SECURITY INVOKER
DROP VIEW IF EXISTS public.admin_analytics CASCADE;
CREATE VIEW public.admin_analytics 
WITH (security_invoker = true)
AS
SELECT 
  (SELECT COUNT(*) FROM users) AS total_users,
  (SELECT COUNT(*) FROM users WHERE users.created_at > (now() - '30 days'::interval)) AS new_users_30d,
  (SELECT COUNT(*) FROM listings) AS total_listings,
  (SELECT COUNT(*) FROM listings WHERE listings.is_active = true) AS active_listings,
  (SELECT COUNT(*) FROM listings WHERE listings.approval_status = 'pending') AS pending_listings,
  (SELECT COUNT(*) FROM matches) AS total_matches,
  (SELECT COUNT(*) FROM matches WHERE matches.matched_at > (now() - '30 days'::interval)) AS new_matches_30d,
  (SELECT COUNT(*) FROM messages) AS total_messages;

DROP VIEW IF EXISTS public.active_ads CASCADE;
CREATE VIEW public.active_ads
WITH (security_invoker = true)
AS
SELECT 
  id,
  ad_group,
  image_url,
  link_url,
  active,
  display_order,
  created_at,
  updated_at,
  created_by,
  image_mobile,
  image_small,
  image_medium,
  image_large,
  start_date,
  end_date
FROM ads
WHERE active = true
AND (start_date IS NULL OR start_date <= NOW())
AND (end_date IS NULL OR end_date >= NOW());

DROP VIEW IF EXISTS public.category_stats CASCADE;
CREATE VIEW public.category_stats
WITH (security_invoker = true)
AS
SELECT 
  offered_category AS category,
  COUNT(*) AS listing_count,
  COUNT(DISTINCT user_id) AS unique_users
FROM listings
WHERE is_active = true AND approval_status = 'approved'
GROUP BY offered_category
ORDER BY COUNT(*) DESC;

-- Grant appropriate access to views
GRANT SELECT ON public.admin_analytics TO authenticated;
GRANT SELECT ON public.active_ads TO anon, authenticated;
GRANT SELECT ON public.category_stats TO anon, authenticated;
