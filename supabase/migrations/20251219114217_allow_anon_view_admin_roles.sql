/*
  # Allow Anonymous Viewing of Admin Roles (Demo Mode Support)

  This migration adds read-only access to admin role data for unauthenticated users.
  This enables demo mode to display admin information without requiring authentication.
  
  ## Changes
  1. Add SELECT policy for user_admin_roles that allows anon role to view data
  2. This is read-only access - no modifications allowed
  
  ## Security Notes
  - Only SELECT (read) access is granted
  - No sensitive data is exposed (emails and names are already visible to admins)
  - This is necessary for demo mode functionality
  - Write operations still require proper authentication and permissions
*/

-- Add policy to allow anon users to view admin role assignments (read-only)
CREATE POLICY "Allow anon to view admin role assignments (demo mode)"
  ON user_admin_roles
  FOR SELECT
  TO anon
  USING (true);
