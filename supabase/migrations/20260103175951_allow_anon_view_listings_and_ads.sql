/*
  # Allow Anonymous Users to View Listings and Ads

  1. Problem
    - Anonymous users (not logged in) cannot view listings on explore page
    - Only authenticated users can view approved listings
    - This prevents public browsing of the platform

  2. Solution
    - Add RLS policy to allow anonymous users to view approved, active listings
    - Add RLS policy to allow anonymous users to view active ads

  3. Changes
    - Create policy for anon role on listings table
    - Create policy for anon role on ads table
*/

-- Drop existing policy if exists
DROP POLICY IF EXISTS "Anonymous users can view approved listings" ON listings;
DROP POLICY IF EXISTS "Anonymous users can view active ads" ON ads;

-- Allow anonymous users to view approved, active listings
CREATE POLICY "Anonymous users can view approved listings"
  ON listings
  FOR SELECT
  TO anon
  USING (
    approval_status = 'approved'
    AND is_active = true
  );

-- Allow anonymous users to view active ads
CREATE POLICY "Anonymous users can view active ads"
  ON ads
  FOR SELECT
  TO anon
  USING (active = true);
