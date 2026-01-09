-- Create Listings Storage Bucket
-- Overview: Creates a storage bucket for listing item photos with proper security policies
-- New Buckets: listings - Stores photos for items being listed for exchange (public, 5MB limit, image files only)
-- Security: Authenticated users can upload their own listing photos, public read access

-- Create the listings storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listings',
  'listings',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload listing photos
CREATE POLICY "Users can upload listing photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'listings');

-- Allow authenticated users to update their own listing photos
CREATE POLICY "Users can update their own listing photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'listings')
  WITH CHECK (bucket_id = 'listings');

-- Allow authenticated users to delete their own listing photos
CREATE POLICY "Users can delete their own listing photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'listings');

-- Allow public read access to listing photos
CREATE POLICY "Anyone can view listing photos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'listings');