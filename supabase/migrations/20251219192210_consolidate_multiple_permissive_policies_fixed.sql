/*
  # Consolidate Multiple Permissive Policies

  1. Security Improvements
    - Combine multiple permissive policies into single policies
    - Makes security model clearer and easier to audit
    - Reduces policy evaluation overhead
  
  2. Changes
    - Replace multiple SELECT policies with single consolidated policies
    - Use OR logic to combine conditions
    - Maintains same access control while simplifying policy structure
*/

-- Account reports: Consolidate admin and user view policies
DROP POLICY IF EXISTS "Users can view own account reports" ON account_reports;
DROP POLICY IF EXISTS "Admins can view all account reports" ON account_reports;
CREATE POLICY "Users can view own account reports or admins can view all"
  ON account_reports FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = reporter_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Ads: Consolidate admin and public view policies
DROP POLICY IF EXISTS "Anyone can view active ads" ON ads;
DROP POLICY IF EXISTS "Admins can view all ads" ON ads;
CREATE POLICY "Anyone can view active ads or admins can view all"
  ON ads FOR SELECT
  TO authenticated
  USING (
    active = true
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- App settings: Consolidate view and admin policies
DROP POLICY IF EXISTS "Anyone can view app settings" ON app_settings;
DROP POLICY IF EXISTS "Only admins can update app settings" ON app_settings;
CREATE POLICY "Anyone can view app settings"
  ON app_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify app settings"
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

-- Categories: Consolidate admin and public view policies
DROP POLICY IF EXISTS "Anyone can view active categories" ON categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON categories;
CREATE POLICY "Anyone can view active categories or admins can view all"
  ON categories FOR SELECT
  TO authenticated
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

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

-- FAQs: Consolidate admin and public view policies
DROP POLICY IF EXISTS "Anyone can view active FAQs" ON faqs;
DROP POLICY IF EXISTS "Admins can manage FAQs" ON faqs;
CREATE POLICY "Anyone can view active FAQs or admins can view all"
  ON faqs FOR SELECT
  TO authenticated
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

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

-- Item reports: Consolidate admin and user view policies
DROP POLICY IF EXISTS "Users can view own item reports" ON item_reports;
DROP POLICY IF EXISTS "Admins can view all item reports" ON item_reports;
CREATE POLICY "Users can view own item reports or admins can view all"
  ON item_reports FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = reporter_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Listing removals: Consolidate admin and user view policies
DROP POLICY IF EXISTS "Users can view own removals" ON listing_removals;
DROP POLICY IF EXISTS "Admins can view all removals" ON listing_removals;
CREATE POLICY "Users can view own removals or admins can view all"
  ON listing_removals FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Support tickets: Consolidate admin and user view policies
DROP POLICY IF EXISTS "Users can read own support tickets" ON support_tickets;
DROP POLICY IF EXISTS "Admins can view all support tickets" ON support_tickets;
CREATE POLICY "Users can view own support tickets or admins can view all"
  ON support_tickets FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- System account: Consolidate policies (admin only should win)
DROP POLICY IF EXISTS "System account not visible to users" ON system_account;
DROP POLICY IF EXISTS "Admins can view system account" ON system_account;
CREATE POLICY "Only admins can view system account"
  ON system_account FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- System messages: Consolidate admin and user view policies
DROP POLICY IF EXISTS "Users can read own system messages" ON system_messages;
DROP POLICY IF EXISTS "Admins can view all system messages" ON system_messages;
CREATE POLICY "Users can view own system messages or admins can view all"
  ON system_messages FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = recipient_user_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Testimonials: Consolidate three policies into one
DROP POLICY IF EXISTS "Users can view own testimonials" ON testimonials;
DROP POLICY IF EXISTS "Admins can view all testimonials" ON testimonials;
DROP POLICY IF EXISTS "Users can view published testimonials" ON testimonials;
CREATE POLICY "Users can view published or own testimonials or admins can view all"
  ON testimonials FOR SELECT
  TO authenticated
  USING (
    is_published = true
    OR (select auth.uid()) = user_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- Trust ratings: Consolidate three policies into one
DROP POLICY IF EXISTS "Users can view ratings they gave" ON trust_ratings;
DROP POLICY IF EXISTS "Users can view ratings they received" ON trust_ratings;
DROP POLICY IF EXISTS "Admins can view all trust ratings" ON trust_ratings;
CREATE POLICY "Users can view ratings they gave or received or admins can view all"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = rater_id
    OR (select auth.uid()) = rated_user_id
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (select auth.uid())
      AND users.is_admin = true
    )
  );

-- User badges: Consolidate two policies
DROP POLICY IF EXISTS "Users can view own badges" ON user_badges;
DROP POLICY IF EXISTS "Users can view all badges" ON user_badges;
CREATE POLICY "Users can view all badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING (true);
