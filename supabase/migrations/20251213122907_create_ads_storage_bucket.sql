/*
  # Create Ads Storage Bucket

  ## Overview
  Creates a storage bucket for advertisement images with public access.

  ## Changes
  1. Create 'ads' storage bucket
  2. Set up RLS policies for public read access
  3. Allow admins to upload, update, and delete ad images

  ## Security
  - Public read access for all ad images
  - Only admins can upload, update, or delete images
*/

-- Create the ads storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('ads', 'ads', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to all ad images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Public read access to ad images'
  ) THEN
    CREATE POLICY "Public read access to ad images"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'ads');
  END IF;
END $$;

-- Allow admins to upload ad images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Admins can upload ad images'
  ) THEN
    CREATE POLICY "Admins can upload ad images"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'ads' AND
        EXISTS (
          SELECT 1 FROM users
          WHERE users.id = auth.uid()
          AND users.is_admin = true
        )
      );
  END IF;
END $$;

-- Allow admins to update ad images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Admins can update ad images'
  ) THEN
    CREATE POLICY "Admins can update ad images"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'ads' AND
        EXISTS (
          SELECT 1 FROM users
          WHERE users.id = auth.uid()
          AND users.is_admin = true
        )
      );
  END IF;
END $$;

-- Allow admins to delete ad images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Admins can delete ad images'
  ) THEN
    CREATE POLICY "Admins can delete ad images"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'ads' AND
        EXISTS (
          SELECT 1 FROM users
          WHERE users.id = auth.uid()
          AND users.is_admin = true
        )
      );
  END IF;
END $$;
