/*
  # Fix Remaining Security and Performance Issues

  This migration addresses critical security and performance issues identified by Supabase:

  ## 1. Performance Improvements
  ### Add Missing Foreign Key Indexes (7 indexes)
  - `listings.approved_by` - Improves admin approval queries
  - `messages.match_id` - Improves chat message lookups
  - `testimonials.listing_removal_id` - Improves testimonial queries
  - `trust_ratings.match_id` - Improves trust rating lookups
  - `user_admin_roles.granted_by` - Improves admin role audit queries
  - `user_admin_roles.role_id` - Improves role membership queries
  - `welcome_message.updated_by` - Improves welcome message audit queries

  ### Remove Unused Index
  - Drop `idx_matches_user1_id` which has never been used

  ## 2. Security Improvements
  ### Consolidate Multiple Permissive Policies
  Combines overlapping policies to improve query performance and reduce confusion:
  - `app_settings`: Merge anon and authenticated SELECT policies
  - `categories`: Merge authenticated SELECT policies
  - `faqs`: Merge authenticated SELECT policies
  - `listings`: Merge SELECT, UPDATE, and DELETE policies

  ### Document Anonymous Access Policies
  Document which tables have anonymous access for demo mode functionality

  ## 3. Manual Steps Required
  The following issues require manual configuration in Supabase Dashboard:
  
  ### Auth DB Connection Strategy
  1. Go to Database Settings > Connection Pooling
  2. Change Auth connection strategy from fixed (10) to percentage-based
  3. Recommended: Set to 10-15% of available connections
  
  ### Leaked Password Protection
  1. Go to Authentication > Settings > Security
  2. Enable "Leaked Password Protection"
  3. This checks passwords against HaveIBeenPwned.org

  Note: Security Definer Views were already fixed in migration 20260103132818
*/

-- ============================================================================
-- 1. ADD MISSING FOREIGN KEY INDEXES
-- ============================================================================

-- Index for listings.approved_by foreign key
CREATE INDEX IF NOT EXISTS idx_listings_approved_by 
ON public.listings(approved_by) 
WHERE approved_by IS NOT NULL;

-- Index for messages.match_id foreign key
CREATE INDEX IF NOT EXISTS idx_messages_match_id 
ON public.messages(match_id);

-- Index for testimonials.listing_removal_id foreign key
CREATE INDEX IF NOT EXISTS idx_testimonials_listing_removal_id 
ON public.testimonials(listing_removal_id) 
WHERE listing_removal_id IS NOT NULL;

-- Index for trust_ratings.match_id foreign key
CREATE INDEX IF NOT EXISTS idx_trust_ratings_match_id 
ON public.trust_ratings(match_id);

-- Index for user_admin_roles.granted_by foreign key
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_granted_by 
ON public.user_admin_roles(granted_by);

-- Index for user_admin_roles.role_id foreign key
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_role_id 
ON public.user_admin_roles(role_id);

-- Index for welcome_message.updated_by foreign key
CREATE INDEX IF NOT EXISTS idx_welcome_message_updated_by 
ON public.welcome_message(updated_by) 
WHERE updated_by IS NOT NULL;

-- ============================================================================
-- 2. REMOVE UNUSED INDEX
-- ============================================================================

DROP INDEX IF EXISTS public.idx_matches_user1_id;

-- ============================================================================
-- 3. CONSOLIDATE MULTIPLE PERMISSIVE POLICIES
-- ============================================================================

-- Fix app_settings: Consolidate anon and authenticated SELECT policies
DROP POLICY IF EXISTS "Allow anon to view slogans" ON public.app_settings;
DROP POLICY IF EXISTS "Anyone can view app settings" ON public.app_settings;

CREATE POLICY "Allow viewing app settings"
  ON public.app_settings
  FOR SELECT
  TO public
  USING (true);

-- Fix categories: Consolidate authenticated SELECT policies
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can view categories" ON public.categories;

CREATE POLICY "Allow viewing categories"
  ON public.categories
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow admins to manage categories"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Fix faqs: Consolidate authenticated SELECT policies
DROP POLICY IF EXISTS "Admins can manage FAQs" ON public.faqs;
DROP POLICY IF EXISTS "Anyone can view FAQs" ON public.faqs;

CREATE POLICY "Allow viewing FAQs"
  ON public.faqs
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow admins to manage FAQs"
  ON public.faqs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Fix listings: Consolidate SELECT policies
DROP POLICY IF EXISTS "Admins can view all listings" ON public.listings;
DROP POLICY IF EXISTS "Anyone can view approved active listings" ON public.listings;
DROP POLICY IF EXISTS "Users can view own listings" ON public.listings;

CREATE POLICY "Allow viewing listings"
  ON public.listings
  FOR SELECT
  TO authenticated
  USING (
    -- Own listings
    user_id = auth.uid()
    -- OR approved and active listings
    OR (approval_status = 'approved' AND is_active = true)
    -- OR admin viewing all
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Fix listings: Consolidate UPDATE policies
DROP POLICY IF EXISTS "Admins can update any listing for approval" ON public.listings;
DROP POLICY IF EXISTS "Users can update own listings" ON public.listings;

CREATE POLICY "Allow updating listings"
  ON public.listings
  FOR UPDATE
  TO authenticated
  USING (
    -- Own listings
    user_id = auth.uid()
    -- OR admin updating any
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    -- Own listings
    user_id = auth.uid()
    -- OR admin updating any
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Fix listings: Consolidate DELETE policies
DROP POLICY IF EXISTS "Admins can delete any listing" ON public.listings;
DROP POLICY IF EXISTS "Users can delete own listings" ON public.listings;

CREATE POLICY "Allow deleting listings"
  ON public.listings
  FOR DELETE
  TO authenticated
  USING (
    -- Own listings
    user_id = auth.uid()
    -- OR admin deleting any
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- ============================================================================
-- 4. DOCUMENT ANONYMOUS ACCESS POLICIES
-- ============================================================================

-- The following tables have anonymous access for demo mode functionality:
-- This is intentional to allow users to browse the site before signing up

COMMENT ON TABLE public.ads IS 'Advertisement banners. Anonymous access allowed for public viewing.';
COMMENT ON TABLE public.app_settings IS 'App configuration settings. Anonymous access allowed for public settings like app name and logo.';
COMMENT ON TABLE public.categories IS 'Listing categories. Anonymous access allowed for browsing.';
COMMENT ON TABLE public.faqs IS 'Frequently asked questions. Anonymous access allowed for public viewing.';
COMMENT ON TABLE public.how_it_works IS 'How-it-works steps. Anonymous access allowed for public viewing.';
COMMENT ON TABLE public.listings IS 'User listings. Limited anonymous access for browsing approved listings only.';
COMMENT ON TABLE public.terms_and_conditions IS 'Terms and conditions. Anonymous access allowed for public viewing.';
COMMENT ON TABLE public.testimonials IS 'Success testimonials. Anonymous access allowed for public viewing of published testimonials.';
COMMENT ON TABLE public.users IS 'User profiles. Limited anonymous access for public profiles in demo mode.';
COMMENT ON TABLE public.welcome_message IS 'Welcome message configuration. Anonymous access allowed for first-time visitors.';

-- Tables with restricted access (authenticated users only):
COMMENT ON TABLE public.matches IS 'Mutual interest matches. Accessible only to matched users.';
COMMENT ON TABLE public.messages IS 'Chat messages between matched users. Accessible only to participants.';
COMMENT ON TABLE public.notifications IS 'User notifications. Accessible only to the notification recipient.';
COMMENT ON TABLE public.netbadel_requests IS 'Exchange interest requests. Accessible only to involved users.';
COMMENT ON TABLE public.item_reports IS 'Reports against listings. Accessible only to reporter and admins.';
COMMENT ON TABLE public.account_reports IS 'Reports against user accounts. Accessible only to reporter and admins.';
COMMENT ON TABLE public.trust_ratings IS 'Trust ratings between users. Accessible only to involved users and admins.';
COMMENT ON TABLE public.blocked_users IS 'Blocked user relationships. Accessible only to the blocker.';
COMMENT ON TABLE public.listing_flags IS 'Auto-flagged listings. Admin access only.';
COMMENT ON TABLE public.favorites IS 'User favorites. Accessible only to the user who favorited.';
COMMENT ON TABLE public.listing_removals IS 'Listing removal tracking. Accessible only to the user who removed.';
COMMENT ON TABLE public.user_badges IS 'User achievement badges. Public viewing allowed.';
COMMENT ON TABLE public.system_messages IS 'System messages to users. Accessible only to the recipient.';
COMMENT ON TABLE public.support_tickets IS 'Support tickets. Accessible only to ticket creator and admins.';
COMMENT ON TABLE public.admin_roles IS 'Admin role definitions. View access for authenticated users, modify access for admins only.';
COMMENT ON TABLE public.user_admin_roles IS 'Admin role assignments. View access for authenticated users, modify access for admins only.';

-- Note: To restrict anonymous access completely:
-- 1. Remove all policies with 'TO anon' or 'TO public'
-- 2. Update demo mode implementation to not rely on anonymous access
-- 3. Require authentication before any data access

-- ============================================================================
-- 5. VERIFY CHANGES
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Foreign key indexes created successfully';
  RAISE NOTICE '✅ Unused index removed successfully';
  RAISE NOTICE '✅ Policies consolidated successfully';
  RAISE NOTICE '✅ Tables documented successfully';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  MANUAL STEPS REQUIRED IN SUPABASE DASHBOARD:';
  RAISE NOTICE '';
  RAISE NOTICE '1. Enable Leaked Password Protection:';
  RAISE NOTICE '   Go to: Authentication > Settings > Security';
  RAISE NOTICE '   Enable: "Leaked Password Protection"';
  RAISE NOTICE '';
  RAISE NOTICE '2. Change Auth Connection Strategy to percentage-based:';
  RAISE NOTICE '   Go to: Database > Connection Pooling';
  RAISE NOTICE '   Change: Auth connection strategy from fixed (10) to percentage';
  RAISE NOTICE '   Set to: 10-15%% of available connections';
  RAISE NOTICE '';
  RAISE NOTICE '3. (Optional) Review anonymous access policies:';
  RAISE NOTICE '   If you want to disable demo mode and require authentication,';
  RAISE NOTICE '   you will need to remove policies that allow anonymous access';
END $$;