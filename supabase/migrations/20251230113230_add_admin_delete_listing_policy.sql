/*
  # Add Admin Delete Listing Policy

  1. Changes
    - Add a policy allowing admins to delete any listing
  
  2. Security
    - Only users with `is_admin = true` can delete listings
*/

-- Drop policy if it exists
DROP POLICY IF EXISTS "Admins can delete any listing" ON listings;

-- Allow admins to delete any listing
CREATE POLICY "Admins can delete any listing"
  ON listings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );
