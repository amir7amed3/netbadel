/*
  # Add Storage Bucket RLS Policies

  ## Security Enhancement

  Add comprehensive RLS policies for all storage buckets to ensure:
  - Users can only upload/modify their own files
  - Admins can manage ad and logo content
  - Public read access for all buckets (since content is public)

  ## Buckets Covered
  1. avatars - User profile pictures
  2. listings - Listing images
  3. ads - Advertisement content (admin only)
  4. logos - Application logos (admin only)
*/

-- =====================================================
-- AVATARS BUCKET POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;

CREATE POLICY "Users can upload own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can view avatars"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

-- =====================================================
-- LISTINGS BUCKET POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Users can upload listing images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own listing images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own listing images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view listing images" ON storage.objects;

CREATE POLICY "Users can upload listing images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'listings' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own listing images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'listings' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'listings' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own listing images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'listings' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can view listing images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'listings');

-- =====================================================
-- ADS BUCKET POLICIES (Admin Only)
-- =====================================================

DROP POLICY IF EXISTS "Admins can upload ads" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update ads" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete ads" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view ads" ON storage.objects;

CREATE POLICY "Admins can upload ads"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'ads'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can update ads"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'ads'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can delete ads"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'ads'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Anyone can view ads"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'ads');

-- =====================================================
-- LOGOS BUCKET POLICIES (Admin Only)
-- =====================================================

DROP POLICY IF EXISTS "Admins can upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update logos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete logos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view logos" ON storage.objects;

CREATE POLICY "Admins can upload logos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'logos'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can update logos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'logos'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Admins can delete logos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'logos'
    AND EXISTS (
      SELECT 1 FROM user_admin_roles uar
      JOIN admin_roles ar ON uar.role_id = ar.id
      WHERE uar.user_id = auth.uid()
      AND ar.name IN ('super_admin', 'content_manager')
      AND uar.is_active = true
    )
  );

CREATE POLICY "Anyone can view logos"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'logos');
