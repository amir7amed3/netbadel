/*
  # Fix Overly Permissive RLS Policies

  ## Security Fixes

  1. Users Table
     - Drop "Users can view all profiles" (overly permissive)
     - Add restrictive policy for authenticated users

  2. App Settings
     - Drop "Authenticated users access to app settings" (overly permissive)
     - Add policy restricting modifications to content managers

  3. Categories
     - Drop "Authenticated users access to categories" (overly permissive)
     - Add policy restricting modifications to admins

  4. FAQs
     - Drop "Authenticated users access to FAQs" (overly permissive)
     - Add policy restricting modifications to admins

  5. Notifications
     - Drop "System can create notifications" (WITH CHECK true)
     - Add policy with proper validation

  6. Listing Flags
     - Drop "System can insert flags" (WITH CHECK true)
     - Add policy with proper authentication check

  7. Storage Buckets
     - Update ads bucket with file size limits
*/

-- =====================================================
-- 1. FIX USERS POLICIES
-- =====================================================

-- Drop the overly permissive policy for authenticated users
DROP POLICY IF EXISTS "Users can view all profiles" ON users;

-- Add restrictive policy: users can only view own profile
CREATE POLICY "Authenticated users can view own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Add admin override
CREATE POLICY "Admins can view all user profiles"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND uar.is_active = true
    )
  );

-- =====================================================
-- 2. FIX APP SETTINGS POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Authenticated users access to app settings" ON app_settings;

-- View policy for authenticated users
CREATE POLICY "Authenticated users can view app settings"
  ON app_settings
  FOR SELECT
  TO authenticated
  USING (true);

-- Modification policy - only content managers
CREATE POLICY "Content managers can modify app settings"
  ON app_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

-- =====================================================
-- 3. FIX CATEGORIES POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Authenticated users access to categories" ON categories;

-- View policy for authenticated users
CREATE POLICY "Authenticated users can view categories"
  ON categories
  FOR SELECT
  TO authenticated
  USING (true);

-- Modification policy - only admins
CREATE POLICY "Admins can modify categories"
  ON categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- =====================================================
-- 4. FIX FAQS POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Authenticated users access to FAQs" ON faqs;

-- View policy for authenticated users
CREATE POLICY "Authenticated users can view FAQs"
  ON faqs
  FOR SELECT
  TO authenticated
  USING (true);

-- Modification policy - only admins
CREATE POLICY "Admins can modify FAQs"
  ON faqs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- =====================================================
-- 5. FIX NOTIFICATIONS POLICY
-- =====================================================

DROP POLICY IF EXISTS "System can create notifications" ON notifications;

-- Only allow creating notifications for own user or if admin
CREATE POLICY "Users and admins can create notifications"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND uar.is_active = true
    )
  );

-- =====================================================
-- 6. FIX LISTING FLAGS POLICY
-- =====================================================

DROP POLICY IF EXISTS "System can insert flags" ON listing_flags;

-- Only authenticated users can flag
CREATE POLICY "Authenticated users can flag listings"
  ON listing_flags
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 7. FIX STORAGE BUCKET SECURITY
-- =====================================================

-- Update ads bucket with proper limits
UPDATE storage.buckets
SET 
  file_size_limit = 10485760, -- 10MB
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
WHERE name = 'ads';
