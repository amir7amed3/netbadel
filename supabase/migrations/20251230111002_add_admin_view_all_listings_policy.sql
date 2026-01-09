/*
  # Add Admin View All Listings Policy

  1. Changes
    - Add policy allowing admins to view all listings regardless of approval status
    - This enables admins to see pending, rejected, and approved listings in the admin panel

  2. Security
    - Policy checks that the user is authenticated and has is_admin = true
    - Only users with admin privileges can view all listings
*/

CREATE POLICY "Admins can view all listings"
  ON listings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );
