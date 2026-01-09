/*
  # Add Admin Delete User Policy

  1. Changes
    - Add DELETE policy for users table allowing admins to delete any user
    
  2. Security
    - Only users with is_admin = true can delete users
    - This enables the admin dashboard user management feature
*/

-- Add policy to allow admins to delete users
CREATE POLICY "Admins can delete users"
  ON users
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );
