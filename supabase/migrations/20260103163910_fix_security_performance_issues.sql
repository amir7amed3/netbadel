/*
  # Fix Security and Performance Issues

  This migration addresses multiple security and performance issues identified by Supabase advisors:

  ## 1. Performance Improvements
  - Add missing index on `matches.user1_id` foreign key
  - Remove unused indexes that waste storage and slow down writes

  ## 2. RLS Policy Optimizations
  - Update policies to use `(select auth.uid())` instead of `auth.uid()` to prevent re-evaluation per row
  - Consolidate multiple permissive policies into single policies where appropriate

  ## 3. Tables Affected
  - matches: Add missing foreign key index
  - users: Optimize RLS policies, consolidate permissive SELECT policies
  - app_settings: Optimize RLS policies, consolidate permissive SELECT policies
  - categories: Optimize RLS policies, consolidate permissive SELECT policies  
  - faqs: Optimize RLS policies, consolidate permissive SELECT policies
  - notifications: Optimize RLS policy
  - listing_flags: Optimize RLS policy
  - Various tables: Remove unused indexes
*/

-- =====================================================
-- 1. ADD MISSING INDEX FOR MATCHES.USER1_ID
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_matches_user1_id ON matches(user1_id);

-- =====================================================
-- 2. REMOVE UNUSED INDEXES
-- =====================================================

DROP INDEX IF EXISTS idx_listings_approved_by;
DROP INDEX IF EXISTS idx_messages_match_id;
DROP INDEX IF EXISTS idx_welcome_message_updated_by;
DROP INDEX IF EXISTS idx_user_admin_roles_granted_by;
DROP INDEX IF EXISTS idx_user_admin_roles_role_id;
DROP INDEX IF EXISTS idx_testimonials_listing_removal_id;
DROP INDEX IF EXISTS idx_trust_ratings_match_id;

-- =====================================================
-- 3. FIX RLS POLICIES - USERS TABLE
-- =====================================================

-- Drop existing policies that need optimization
DROP POLICY IF EXISTS "Authenticated users can view own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all user profiles" ON users;

-- Create consolidated and optimized SELECT policy for users
CREATE POLICY "Users can view profiles"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    -- User can view their own profile OR user is an admin
    ((SELECT auth.uid()) = id)
    OR
    (EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (SELECT auth.uid())
        AND uar.is_active = true
    ))
  );

-- =====================================================
-- 4. FIX RLS POLICIES - APP_SETTINGS TABLE
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view app settings" ON app_settings;
DROP POLICY IF EXISTS "Content managers can modify app settings" ON app_settings;

-- Create consolidated SELECT policy
CREATE POLICY "Users can view app settings"
  ON app_settings
  FOR SELECT
  TO authenticated
  USING (true);

-- Create optimized policy for content managers
CREATE POLICY "Content managers can manage app settings"
  ON app_settings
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

-- =====================================================
-- 5. FIX RLS POLICIES - CATEGORIES TABLE
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view categories" ON categories;
DROP POLICY IF EXISTS "Admins can modify categories" ON categories;

-- Create consolidated SELECT policy
CREATE POLICY "Users can view categories"
  ON categories
  FOR SELECT
  TO authenticated
  USING (true);

-- Create optimized policy for admins
CREATE POLICY "Admins can manage categories"
  ON categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (SELECT auth.uid())
        AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (SELECT auth.uid())
        AND users.is_admin = true
    )
  );

-- =====================================================
-- 6. FIX RLS POLICIES - FAQS TABLE
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view FAQs" ON faqs;
DROP POLICY IF EXISTS "Admins can modify FAQs" ON faqs;

-- Create consolidated SELECT policy
CREATE POLICY "Users can view FAQs"
  ON faqs
  FOR SELECT
  TO authenticated
  USING (true);

-- Create optimized policy for admins
CREATE POLICY "Admins can manage FAQs"
  ON faqs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (SELECT auth.uid())
        AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (SELECT auth.uid())
        AND users.is_admin = true
    )
  );

-- =====================================================
-- 7. FIX RLS POLICIES - NOTIFICATIONS TABLE
-- =====================================================

-- Drop and recreate optimized policy
DROP POLICY IF EXISTS "Users and admins can create notifications" ON notifications;

CREATE POLICY "Users and admins can create notifications"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id = (SELECT auth.uid()))
    OR
    (EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = (SELECT auth.uid())
        AND uar.is_active = true
    ))
  );

-- =====================================================
-- 8. FIX RLS POLICIES - LISTING_FLAGS TABLE
-- =====================================================

-- Drop and recreate optimized policy
DROP POLICY IF EXISTS "Authenticated users can flag listings" ON listing_flags;

CREATE POLICY "Authenticated users can flag listings"
  ON listing_flags
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);
