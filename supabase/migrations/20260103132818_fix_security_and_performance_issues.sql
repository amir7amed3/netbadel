/*
  # Fix Security and Performance Issues

  This migration addresses critical security and performance issues identified by Supabase database advisor:

  ## 1. Performance Improvements
  
  ### Add Missing Foreign Key Indexes
  - Add index on `matches.user1_id` foreign key for optimal query performance
  
  ### Remove Unused Indexes
  The following indexes are not being used and will be removed to improve write performance:
  - `idx_listings_approved_by`, `idx_listings_category`, `idx_listings_approval_status`
  - `idx_users_admin`, `idx_users_account_status`
  - `idx_messages_match`, `idx_welcome_message_updated_by`
  - `idx_support_tickets_status`, `idx_user_admin_roles_granted_by`
  - `idx_user_admin_roles_user`, `idx_user_admin_roles_role`
  - `idx_testimonials_listing_removal_id`, `idx_item_reports_status`
  - `idx_ads_schedule`, `idx_account_reports_status`
  - `idx_trust_ratings_match_id`

  ## 2. RLS Policy Optimizations
  
  ### Fix Auth Function Call Performance
  Replace `auth.<function>()` with `(select auth.<function>())` to prevent re-evaluation per row
  
  ### Consolidate Multiple Permissive Policies
  Combine overlapping policies for better performance
  
  ## 3. Security Improvements
  
  ### Remove SECURITY DEFINER from Views
  Views with SECURITY DEFINER bypass RLS - recreating without this property

  ## 4. Manual Actions Required (Not in Migration)
  - Enable Leaked Password Protection in Supabase Auth dashboard
  - Change Auth DB Connection Strategy to percentage-based in dashboard
  - Review anonymous access policies if demo mode is not needed
*/

-- =====================================================
-- 1. ADD MISSING FOREIGN KEY INDEXES
-- =====================================================

-- Add index for matches.user1_id foreign key
CREATE INDEX IF NOT EXISTS idx_matches_user1_id ON public.matches(user1_id);

-- =====================================================
-- 2. REMOVE UNUSED INDEXES
-- =====================================================

DROP INDEX IF EXISTS public.idx_listings_approved_by;
DROP INDEX IF EXISTS public.idx_listings_category;
DROP INDEX IF EXISTS public.idx_listings_approval_status;
DROP INDEX IF EXISTS public.idx_users_admin;
DROP INDEX IF EXISTS public.idx_users_account_status;
DROP INDEX IF EXISTS public.idx_messages_match;
DROP INDEX IF EXISTS public.idx_welcome_message_updated_by;
DROP INDEX IF EXISTS public.idx_support_tickets_status;
DROP INDEX IF EXISTS public.idx_user_admin_roles_granted_by;
DROP INDEX IF EXISTS public.idx_user_admin_roles_user;
DROP INDEX IF EXISTS public.idx_user_admin_roles_role;
DROP INDEX IF EXISTS public.idx_testimonials_listing_removal_id;
DROP INDEX IF EXISTS public.idx_item_reports_status;
DROP INDEX IF EXISTS public.idx_ads_schedule;
DROP INDEX IF EXISTS public.idx_account_reports_status;
DROP INDEX IF EXISTS public.idx_trust_ratings_match_id;

-- =====================================================
-- 3. FIX RLS POLICIES - OPTIMIZE AUTH FUNCTION CALLS
-- =====================================================

-- Fix listings policies
DROP POLICY IF EXISTS "Users can view own listings" ON public.listings;
CREATE POLICY "Users can view own listings"
  ON public.listings
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Admins can update any listing for approval" ON public.listings;
CREATE POLICY "Admins can update any listing for approval"
  ON public.listings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'moderator')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'moderator')
      AND uar.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admins can view all listings" ON public.listings;
CREATE POLICY "Admins can view all listings"
  ON public.listings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'moderator')
      AND uar.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete any listing" ON public.listings;
CREATE POLICY "Admins can delete any listing"
  ON public.listings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name = 'super_admin'
      AND uar.is_active = true
    )
  );

-- Fix users policy
DROP POLICY IF EXISTS "Admins can delete users" ON public.users;
CREATE POLICY "Admins can delete users"
  ON public.users
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name = 'super_admin'
      AND uar.is_active = true
    )
  );

-- =====================================================
-- 4. CONSOLIDATE MULTIPLE PERMISSIVE POLICIES
-- =====================================================

-- Consolidate app_settings SELECT policies
DROP POLICY IF EXISTS "Anyone can view app settings" ON public.app_settings;
DROP POLICY IF EXISTS "Only admins can modify app settings" ON public.app_settings;

CREATE POLICY "Anyone can view app settings"
  ON public.app_settings
  FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Only admins can modify app settings"
  ON public.app_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- Consolidate categories SELECT policies
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can view active categories or admins can view all" ON public.categories;

CREATE POLICY "Anyone can view categories"
  ON public.categories
  FOR SELECT
  TO authenticated, anon
  USING (
    is_active = true 
    OR EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can manage categories"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- Consolidate faqs SELECT policies
DROP POLICY IF EXISTS "Admins can manage FAQs" ON public.faqs;
DROP POLICY IF EXISTS "Anyone can view active FAQs or admins can view all" ON public.faqs;

CREATE POLICY "Anyone can view FAQs"
  ON public.faqs
  FOR SELECT
  TO authenticated, anon
  USING (
    is_active = true 
    OR EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can manage FAQs"
  ON public.faqs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_admin_roles uar
      JOIN public.admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (select auth.uid())
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- =====================================================
-- 5. RECREATE VIEWS WITHOUT SECURITY DEFINER
-- =====================================================

-- Drop and recreate active_ads view without SECURITY DEFINER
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
FROM public.ads
WHERE 
  active = true 
  AND (start_date IS NULL OR start_date <= NOW())
  AND (end_date IS NULL OR end_date >= NOW());

-- Grant access to the view
GRANT SELECT ON public.active_ads TO authenticated, anon;

-- Drop and recreate admin_analytics view without SECURITY DEFINER
DROP VIEW IF EXISTS public.admin_analytics CASCADE;
CREATE VIEW public.admin_analytics AS
SELECT 
  (SELECT COUNT(*) FROM public.users) AS total_users,
  (SELECT COUNT(*) FROM public.users WHERE created_at > (NOW() - INTERVAL '30 days')) AS new_users_30d,
  (SELECT COUNT(*) FROM public.listings) AS total_listings,
  (SELECT COUNT(*) FROM public.listings WHERE is_active = true) AS active_listings,
  (SELECT COUNT(*) FROM public.listings WHERE approval_status = 'pending') AS pending_listings,
  (SELECT COUNT(*) FROM public.matches) AS total_matches,
  (SELECT COUNT(*) FROM public.matches WHERE matched_at > (NOW() - INTERVAL '30 days')) AS new_matches_30d,
  (SELECT COUNT(*) FROM public.messages) AS total_messages;

-- Grant access to the view
GRANT SELECT ON public.admin_analytics TO authenticated;

-- Drop and recreate category_stats view without SECURITY DEFINER
DROP VIEW IF EXISTS public.category_stats CASCADE;
CREATE VIEW public.category_stats AS
SELECT 
  offered_category AS category,
  COUNT(*) AS listing_count,
  COUNT(DISTINCT user_id) AS unique_users
FROM public.listings
WHERE is_active = true AND approval_status = 'approved'
GROUP BY offered_category
ORDER BY COUNT(*) DESC;

-- Grant access to the view
GRANT SELECT ON public.category_stats TO authenticated, anon;