/*
  # Add Admin Listing Approval Policy

  1. Changes
    - Add policy allowing admins to update any listing for approval/rejection
    - Admins can update approval_status, approved_at, approved_by, rejection_reason fields

  2. Security
    - Policy restricted to users with is_admin = true
    - Allows admins to manage listing approvals
*/

CREATE POLICY "Admins can update any listing for approval"
  ON listings
  FOR UPDATE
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
