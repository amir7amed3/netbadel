/*
  # Optimize RLS Policies for Performance

  1. Performance Improvements
    - Replace direct auth.uid() calls with (select auth.uid())
    - This prevents re-evaluation of auth functions for each row
    - Significantly improves query performance at scale
  
  2. Changes
    - Drop and recreate RLS policies with optimized auth function calls
    - Applies to all tables using auth.uid() in policies
*/

-- Users table policies
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Listings table policies
DROP POLICY IF EXISTS "Users can insert own listings" ON listings;
CREATE POLICY "Users can insert own listings"
  ON listings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own listings" ON listings;
CREATE POLICY "Users can update own listings"
  ON listings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own listings" ON listings;
CREATE POLICY "Users can delete own listings"
  ON listings FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Netbadel requests policies
DROP POLICY IF EXISTS "Users can view requests they sent or received" ON netbadel_requests;
CREATE POLICY "Users can view requests they sent or received"
  ON netbadel_requests FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IN (from_user_id, to_user_id));

DROP POLICY IF EXISTS "Users can create requests" ON netbadel_requests;
CREATE POLICY "Users can create requests"
  ON netbadel_requests FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = from_user_id);

DROP POLICY IF EXISTS "Users can delete own requests" ON netbadel_requests;
CREATE POLICY "Users can delete own requests"
  ON netbadel_requests FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = from_user_id);

-- Matches policies
DROP POLICY IF EXISTS "Users can view their matches" ON matches;
CREATE POLICY "Users can view their matches"
  ON matches FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IN (user1_id, user2_id));

-- Messages policies
DROP POLICY IF EXISTS "Users can send messages in their matches" ON messages;
CREATE POLICY "Users can send messages in their matches"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = sender_id
    AND EXISTS (
      SELECT 1 FROM matches
      WHERE id = match_id
      AND (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()))
    )
  );

-- Notifications policies
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- App settings policies
DROP POLICY IF EXISTS "Only admins can update app settings" ON app_settings;
CREATE POLICY "Only admins can update app settings"
  ON app_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Categories policies
DROP POLICY IF EXISTS "Admins can manage categories" ON categories;
CREATE POLICY "Admins can manage categories"
  ON categories FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- FAQs policies
DROP POLICY IF EXISTS "Admins can manage FAQs" ON faqs;
CREATE POLICY "Admins can manage FAQs"
  ON faqs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- How it works policies
DROP POLICY IF EXISTS "Admins can insert steps" ON how_it_works;
CREATE POLICY "Admins can insert steps"
  ON how_it_works FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update steps" ON how_it_works;
CREATE POLICY "Admins can update steps"
  ON how_it_works FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete steps" ON how_it_works;
CREATE POLICY "Admins can delete steps"
  ON how_it_works FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Terms and conditions policies
DROP POLICY IF EXISTS "Admins can insert sections" ON terms_and_conditions;
CREATE POLICY "Admins can insert sections"
  ON terms_and_conditions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update sections" ON terms_and_conditions;
CREATE POLICY "Admins can update sections"
  ON terms_and_conditions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete sections" ON terms_and_conditions;
CREATE POLICY "Admins can delete sections"
  ON terms_and_conditions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Item reports policies
DROP POLICY IF EXISTS "Users can create item reports" ON item_reports;
CREATE POLICY "Users can create item reports"
  ON item_reports FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "Users can view own item reports" ON item_reports;
CREATE POLICY "Users can view own item reports"
  ON item_reports FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "Admins can view all item reports" ON item_reports;
CREATE POLICY "Admins can view all item reports"
  ON item_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update item reports" ON item_reports;
CREATE POLICY "Admins can update item reports"
  ON item_reports FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Account reports policies
DROP POLICY IF EXISTS "Users can create account reports" ON account_reports;
CREATE POLICY "Users can create account reports"
  ON account_reports FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "Users can view own account reports" ON account_reports;
CREATE POLICY "Users can view own account reports"
  ON account_reports FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "Admins can view all account reports" ON account_reports;
CREATE POLICY "Admins can view all account reports"
  ON account_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update account reports" ON account_reports;
CREATE POLICY "Admins can update account reports"
  ON account_reports FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Trust ratings policies
DROP POLICY IF EXISTS "Users can create trust ratings" ON trust_ratings;
CREATE POLICY "Users can create trust ratings"
  ON trust_ratings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = rater_id);

DROP POLICY IF EXISTS "Users can view ratings they gave" ON trust_ratings;
CREATE POLICY "Users can view ratings they gave"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = rater_id);

DROP POLICY IF EXISTS "Users can view ratings they received" ON trust_ratings;
CREATE POLICY "Users can view ratings they received"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = rated_user_id);

DROP POLICY IF EXISTS "Admins can view all trust ratings" ON trust_ratings;
CREATE POLICY "Admins can view all trust ratings"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Ads policies
DROP POLICY IF EXISTS "Admins can view all ads" ON ads;
CREATE POLICY "Admins can view all ads"
  ON ads FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can insert ads" ON ads;
CREATE POLICY "Admins can insert ads"
  ON ads FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update ads" ON ads;
CREATE POLICY "Admins can update ads"
  ON ads FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete ads" ON ads;
CREATE POLICY "Admins can delete ads"
  ON ads FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Blocked users policies
DROP POLICY IF EXISTS "Users can view their own blocks" ON blocked_users;
CREATE POLICY "Users can view their own blocks"
  ON blocked_users FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = blocker_id);

DROP POLICY IF EXISTS "Users can create blocks" ON blocked_users;
CREATE POLICY "Users can create blocks"
  ON blocked_users FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = blocker_id);

DROP POLICY IF EXISTS "Users can delete their own blocks" ON blocked_users;
CREATE POLICY "Users can delete their own blocks"
  ON blocked_users FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = blocker_id);

-- Listing flags policies
DROP POLICY IF EXISTS "Admins can view all flags" ON listing_flags;
CREATE POLICY "Admins can view all flags"
  ON listing_flags FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update flags" ON listing_flags;
CREATE POLICY "Admins can update flags"
  ON listing_flags FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Favorites policies
DROP POLICY IF EXISTS "Users can view own favorites" ON favorites;
CREATE POLICY "Users can view own favorites"
  ON favorites FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create own favorites" ON favorites;
CREATE POLICY "Users can create own favorites"
  ON favorites FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own favorites" ON favorites;
CREATE POLICY "Users can delete own favorites"
  ON favorites FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Listing removals policies
DROP POLICY IF EXISTS "Users can view own removals" ON listing_removals;
CREATE POLICY "Users can view own removals"
  ON listing_removals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create own removals" ON listing_removals;
CREATE POLICY "Users can create own removals"
  ON listing_removals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can view all removals" ON listing_removals;
CREATE POLICY "Admins can view all removals"
  ON listing_removals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Testimonials policies
DROP POLICY IF EXISTS "Users can view own testimonials" ON testimonials;
CREATE POLICY "Users can view own testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create own testimonials" ON testimonials;
CREATE POLICY "Users can create own testimonials"
  ON testimonials FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can view all testimonials" ON testimonials;
CREATE POLICY "Admins can view all testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update testimonials" ON testimonials;
CREATE POLICY "Admins can update testimonials"
  ON testimonials FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- User badges policies
DROP POLICY IF EXISTS "Users can view own badges" ON user_badges;
CREATE POLICY "Users can view own badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- System account policies
DROP POLICY IF EXISTS "Admins can view system account" ON system_account;
CREATE POLICY "Admins can view system account"
  ON system_account FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- System messages policies
DROP POLICY IF EXISTS "Users can read own system messages" ON system_messages;
CREATE POLICY "Users can read own system messages"
  ON system_messages FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = recipient_user_id);

DROP POLICY IF EXISTS "Users can update own message read status" ON system_messages;
CREATE POLICY "Users can update own message read status"
  ON system_messages FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = recipient_user_id)
  WITH CHECK ((select auth.uid()) = recipient_user_id);

DROP POLICY IF EXISTS "Admins can insert system messages" ON system_messages;
CREATE POLICY "Admins can insert system messages"
  ON system_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can view all system messages" ON system_messages;
CREATE POLICY "Admins can view all system messages"
  ON system_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Support tickets policies
DROP POLICY IF EXISTS "Users can read own support tickets" ON support_tickets;
CREATE POLICY "Users can read own support tickets"
  ON support_tickets FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create support tickets" ON support_tickets;
CREATE POLICY "Users can create support tickets"
  ON support_tickets FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can view all support tickets" ON support_tickets;
CREATE POLICY "Admins can view all support tickets"
  ON support_tickets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update support tickets" ON support_tickets;
CREATE POLICY "Admins can update support tickets"
  ON support_tickets FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Welcome message policies
DROP POLICY IF EXISTS "Only admins can update welcome message" ON welcome_message;
CREATE POLICY "Only admins can update welcome message"
  ON welcome_message FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Admin roles policies
DROP POLICY IF EXISTS "Admins with manage_admins can insert roles" ON admin_roles;
CREATE POLICY "Admins with manage_admins can insert roles"
  ON admin_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );

DROP POLICY IF EXISTS "Admins with manage_admins can update roles" ON admin_roles;
CREATE POLICY "Admins with manage_admins can update roles"
  ON admin_roles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );

DROP POLICY IF EXISTS "Admins with manage_admins can delete non-system roles" ON admin_roles;
CREATE POLICY "Admins with manage_admins can delete non-system roles"
  ON admin_roles FOR DELETE
  TO authenticated
  USING (
    is_system_role = false
    AND EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );

-- User admin roles policies
DROP POLICY IF EXISTS "Admins can view admin role assignments" ON user_admin_roles;
CREATE POLICY "Admins can view admin role assignments"
  ON user_admin_roles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = (select auth.uid())
      AND u.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins with manage_admins can assign roles" ON user_admin_roles;
CREATE POLICY "Admins with manage_admins can assign roles"
  ON user_admin_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );

DROP POLICY IF EXISTS "Admins with manage_admins can update role assignments" ON user_admin_roles;
CREATE POLICY "Admins with manage_admins can update role assignments"
  ON user_admin_roles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );

DROP POLICY IF EXISTS "Admins with manage_admins can delete role assignments" ON user_admin_roles;
CREATE POLICY "Admins with manage_admins can delete role assignments"
  ON user_admin_roles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      INNER JOIN user_admin_roles uar ON uar.user_id = u.id
      INNER JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE u.id = (select auth.uid())
      AND uar.is_active = true
      AND (
        ar.permissions->>'manage_admins' = 'true'
        OR ar.name = 'super_admin'
      )
    )
  );
