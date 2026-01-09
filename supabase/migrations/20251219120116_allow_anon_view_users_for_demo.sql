/*
  # Allow Anonymous Viewing of Users (Demo Mode Support)

  This migration adds read-only access to users table for unauthenticated users.
  This enables demo mode to display user information in admin panels.
  
  ## Changes
  1. Add SELECT policy for users that allows anon role to view data
  2. This is read-only access - no modifications allowed
  
  ## Security Notes
  - Only SELECT (read) access is granted
  - User emails and names are non-sensitive public information in this marketplace app
  - This is necessary for demo mode functionality
  - Write operations still require proper authentication
*/

-- Add policy to allow anon users to view user profiles (read-only, for demo mode)
CREATE POLICY "Allow anon to view user profiles (demo mode)"
  ON users
  FOR SELECT
  TO anon
  USING (true);
