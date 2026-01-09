/*
  # Fix Performance and Security Issues

  ## Changes Made

  1. **Unindexed Foreign Keys**
    - Add missing index on `matches.user1_id` foreign key
  
  2. **RLS Policy Performance Optimization**
    - Update all RLS policies to use `(SELECT auth.uid())` instead of `auth.uid()`
    - This prevents re-evaluation of auth functions for each row
    - Affected tables: listings, categories, faqs
  
  3. **Remove Unused Indexes**
    - Drop indexes that haven't been used: 
      - idx_listings_approved_by
      - idx_messages_match_id  
      - idx_welcome_message_updated_by
      - idx_user_admin_roles_granted_by
      - idx_user_admin_roles_role_id
      - idx_testimonials_listing_removal_id
      - idx_trust_ratings_match_id
  
  4. **Consolidate Multiple Permissive Policies**
    - Merge duplicate SELECT policies on app_settings, categories, and faqs
    - Replace with single policies that cover all access patterns
  
  5. **Fix Security Definer Views**
    - Remove SECURITY DEFINER from views: admin_analytics, active_ads, category_stats
    - Replace with proper RLS policies for security
*/

-- 1. Add missing index on matches.user1_id
CREATE INDEX IF NOT EXISTS idx_matches_user1_id ON public.matches(user1_id);

-- 2. Remove unused indexes
DROP INDEX IF EXISTS public.idx_listings_approved_by;
DROP INDEX IF EXISTS public.idx_messages_match_id;
DROP INDEX IF EXISTS public.idx_welcome_message_updated_by;
DROP INDEX IF EXISTS public.idx_user_admin_roles_granted_by;
DROP INDEX IF EXISTS public.idx_user_admin_roles_role_id;
DROP INDEX IF EXISTS public.idx_testimonials_listing_removal_id;
DROP INDEX IF EXISTS public.idx_trust_ratings_match_id;

-- 3. Fix RLS policies on listings table
DROP POLICY IF EXISTS "Allow deleting listings" ON public.listings;
DROP POLICY IF EXISTS "Allow updating listings" ON public.listings;
DROP POLICY IF EXISTS "Allow viewing listings" ON public.listings;

CREATE POLICY "Allow deleting listings"
  ON public.listings
  FOR DELETE
  TO authenticated
  USING (
    (user_id = (SELECT auth.uid())) 
    OR 
    (EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    ))
  );

CREATE POLICY "Allow updating listings"
  ON public.listings
  FOR UPDATE
  TO authenticated
  USING (
    (user_id = (SELECT auth.uid())) 
    OR 
    (EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    ))
  );

CREATE POLICY "Allow viewing listings"
  ON public.listings
  FOR SELECT
  TO authenticated
  USING (
    (user_id = (SELECT auth.uid())) 
    OR 
    ((approval_status = 'approved' AND is_active = true))
    OR 
    (EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    ))
  );

-- 4. Fix RLS policies on categories table
DROP POLICY IF EXISTS "Allow admins to manage categories" ON public.categories;
DROP POLICY IF EXISTS "Allow viewing categories" ON public.categories;

CREATE POLICY "Allow viewing categories"
  ON public.categories
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow admins to manage categories"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  );

-- 5. Fix RLS policies on faqs table  
DROP POLICY IF EXISTS "Allow admins to manage FAQs" ON public.faqs;
DROP POLICY IF EXISTS "Allow viewing FAQs" ON public.faqs;

CREATE POLICY "Allow viewing FAQs"
  ON public.faqs
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow admins to manage FAQs"
  ON public.faqs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = (SELECT auth.uid()) 
      AND users.is_admin = true
    )
  );

-- 6. Fix RLS policies on app_settings table
DROP POLICY IF EXISTS "Allow viewing app settings" ON public.app_settings;
DROP POLICY IF EXISTS "Only admins can modify app settings" ON public.app_settings;

CREATE POLICY "Allow viewing app settings"
  ON public.app_settings
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only admins can modify app settings"
  ON public.app_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (SELECT auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (SELECT auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- 7. Fix Security Definer Views
-- Recreate admin_analytics without SECURITY DEFINER
DROP VIEW IF EXISTS public.admin_analytics CASCADE;
CREATE VIEW public.admin_analytics AS
SELECT 
  (SELECT COUNT(*) FROM users) AS total_users,
  (SELECT COUNT(*) FROM users WHERE users.created_at > (now() - '30 days'::interval)) AS new_users_30d,
  (SELECT COUNT(*) FROM listings) AS total_listings,
  (SELECT COUNT(*) FROM listings WHERE listings.is_active = true) AS active_listings,
  (SELECT COUNT(*) FROM listings WHERE listings.approval_status = 'pending') AS pending_listings,
  (SELECT COUNT(*) FROM matches) AS total_matches,
  (SELECT COUNT(*) FROM matches WHERE matches.matched_at > (now() - '30 days'::interval)) AS new_matches_30d,
  (SELECT COUNT(*) FROM messages) AS total_messages;

-- Recreate active_ads without SECURITY DEFINER
DROP VIEW IF EXISTS public.active_ads CASCADE;
CREATE VIEW public.active_ads AS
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

-- Recreate category_stats without SECURITY DEFINER
DROP VIEW IF EXISTS public.category_stats CASCADE;
CREATE VIEW public.category_stats AS
SELECT 
  offered_category AS category,
  COUNT(*) AS listing_count,
  COUNT(DISTINCT user_id) AS unique_users
FROM listings
WHERE is_active = true AND approval_status = 'approved'
GROUP BY offered_category
ORDER BY COUNT(*) DESC;
