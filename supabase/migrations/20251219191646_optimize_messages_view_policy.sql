/*
  # Optimize Messages View Policy

  1. Performance Improvements
    - Replace auth.uid() with (select auth.uid()) in messages view policy
    - This was missed in the previous optimization migration
  
  2. Changes
    - Drop and recreate the messages view policy with optimized auth function
*/

-- Messages view policy optimization
DROP POLICY IF EXISTS "Users can view messages in their matches" ON messages;
CREATE POLICY "Users can view messages in their matches"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM matches
      WHERE id = match_id
      AND (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()))
    )
  );

-- Optimize listings view policy that was missed
DROP POLICY IF EXISTS "Anyone can view approved active listings" ON listings;
CREATE POLICY "Anyone can view approved active listings"
  ON listings FOR SELECT
  TO authenticated, anon
  USING (
    is_active = true
    AND approval_status = 'approved'
    AND is_hidden = false
    AND NOT EXISTS (
      SELECT 1 FROM blocked_users
      WHERE blocker_id = (select auth.uid())
      AND blocked_id = listings.user_id
    )
  );

-- Optimize matches system create policy
DROP POLICY IF EXISTS "System can create matches" ON matches;
CREATE POLICY "System can create matches"
  ON matches FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = (select auth.uid())
      AND (is_admin = true OR is_system_account = true)
    )
  );

-- Optimize user badges system create policy
DROP POLICY IF EXISTS "System can create badges" ON user_badges;
CREATE POLICY "System can create badges"
  ON user_badges FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = (select auth.uid())
      AND (is_admin = true OR is_system_account = true)
    )
  );
