/*
  # Add Policy for Users to View Their Own Listings

  1. Changes
    - Adds a SELECT policy that allows users to view all their own listings
    - This includes pending, approved, and rejected listings
    - Users need to see their own listings on their profile page regardless of approval status

  2. Security
    - Policy is restrictive: only allows viewing own listings (auth.uid() = user_id)
    - Does not affect the existing policy for viewing other users' approved listings
*/

-- Allow users to view their own listings regardless of approval status
CREATE POLICY "Users can view own listings"
  ON listings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);