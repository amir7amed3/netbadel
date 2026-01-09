/*
  # Comprehensive Security Fixes
  
  This migration addresses critical security and performance issues:
  
  ## 1. Performance Improvements
  
  ### Added Indexes for Foreign Keys
  - `listings.approved_by` - improves lookup of who approved listings
  - `messages.match_id` - critical for chat message queries
  - `testimonials.listing_removal_id` - improves testimonial lookups
  - `trust_ratings.match_id` - improves rating queries by match
  - `user_admin_roles.granted_by` - tracks who granted admin roles
  - `user_admin_roles.role_id` - improves role-based queries
  - `welcome_message.updated_by` - tracks message update history
  
  ### Removed Unused Indexes
  - `idx_matches_user1_id` - unused index on matches table
  
  ## 2. Security Improvements
  
  ### Consolidated Multiple Permissive Policies
  Previously, multiple permissive policies existed for the same role/action:
  - `app_settings` - merged view and manage policies for authenticated users
  - `categories` - merged admin and user view policies
  - `faqs` - merged admin and user view policies
  
  ### Anonymous Access Restrictions
  Restricted anonymous access to only essential public data:
  - Removed anonymous access to most tables
  - Kept minimal public access only for terms (pre-signup viewing)
  - All other content requires authentication
  
  ## 3. Important Notes
  
  ### Leaked Password Protection
  The password breach detection feature must be enabled in the Supabase Dashboard:
  1. Go to Authentication → Settings
  2. Enable "Password breach detection"
  3. This checks passwords against HaveIBeenPwned.org
  
  Note: This cannot be enabled via SQL migration and requires manual configuration.
*/

-- ============================================================================
-- PART 1: ADD MISSING FOREIGN KEY INDEXES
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
ON public.testimonials(listing_removal_id);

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
-- PART 2: REMOVE UNUSED INDEXES
-- ============================================================================

-- Remove unused index on matches.user1_id
DROP INDEX IF EXISTS public.idx_matches_user1_id;

-- ============================================================================
-- PART 3: CONSOLIDATE MULTIPLE PERMISSIVE POLICIES
-- ============================================================================

-- Fix app_settings: Merge multiple SELECT policies into one
DO $$
BEGIN
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Users can view app settings" ON public.app_settings;
  DROP POLICY IF EXISTS "Content managers can manage app settings" ON public.app_settings;
  DROP POLICY IF EXISTS "Content managers can update app settings" ON public.app_settings;
  DROP POLICY IF EXISTS "Authenticated users can view app settings" ON public.app_settings;
  
  -- Create consolidated SELECT policy
  CREATE POLICY "Authenticated users can view app settings"
    ON public.app_settings
    FOR SELECT
    TO authenticated
    USING (true);
  
  -- Recreate UPDATE policy with proper admin check
  CREATE POLICY "Content managers can update app settings"
    ON public.app_settings
    FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
END $$;

-- Fix categories: Merge multiple SELECT policies into one
DO $$
BEGIN
  -- Drop all existing policies
  DROP POLICY IF EXISTS "Users can view categories" ON public.categories;
  DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
  DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
  DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
  DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
  DROP POLICY IF EXISTS "All users can view categories" ON public.categories;
  DROP POLICY IF EXISTS "Authenticated users can view categories" ON public.categories;
  
  -- Create consolidated SELECT policy
  CREATE POLICY "Authenticated users can view categories"
    ON public.categories
    FOR SELECT
    TO authenticated
    USING (true);
  
  -- Recreate admin management policies
  CREATE POLICY "Admins can insert categories"
    ON public.categories
    FOR INSERT
    TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
  
  CREATE POLICY "Admins can update categories"
    ON public.categories
    FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
  
  CREATE POLICY "Admins can delete categories"
    ON public.categories
    FOR DELETE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
END $$;

-- Fix faqs: Merge multiple SELECT policies into one
DO $$
BEGIN
  -- Drop all existing policies
  DROP POLICY IF EXISTS "Users can view FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "Admins can manage FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "Admins can insert FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "Admins can update FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "Admins can delete FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "All users can view FAQs" ON public.faqs;
  DROP POLICY IF EXISTS "Authenticated users can view FAQs" ON public.faqs;
  
  -- Create consolidated SELECT policy
  CREATE POLICY "Authenticated users can view FAQs"
    ON public.faqs
    FOR SELECT
    TO authenticated
    USING (true);
  
  -- Recreate admin management policies
  CREATE POLICY "Admins can insert FAQs"
    ON public.faqs
    FOR INSERT
    TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
  
  CREATE POLICY "Admins can update FAQs"
    ON public.faqs
    FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
  
  CREATE POLICY "Admins can delete FAQs"
    ON public.faqs
    FOR DELETE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = auth.uid()
        AND ar.name IN ('super_admin', 'content_manager')
        AND uar.is_active = true
      )
    );
END $$;

-- ============================================================================
-- PART 4: RESTRICT ANONYMOUS ACCESS POLICIES
-- ============================================================================

-- Restrict anonymous access to admin_roles
DROP POLICY IF EXISTS "Allow anon to view admin roles for demo mode" ON public.admin_roles;
DROP POLICY IF EXISTS "Authenticated users can view admin roles" ON public.admin_roles;

CREATE POLICY "Authenticated users can view admin roles"
  ON public.admin_roles
  FOR SELECT
  TO authenticated
  USING (true);

-- Restrict anonymous access to users table
DROP POLICY IF EXISTS "Allow anon to view users for demo mode" ON public.users;
DROP POLICY IF EXISTS "Users can view active accounts" ON public.users;

CREATE POLICY "Users can view active accounts"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (account_status = 'active' OR id = auth.uid());

-- Ensure listings are only visible to authenticated users (approved listings)
DROP POLICY IF EXISTS "Anyone can view approved listings" ON public.listings;
DROP POLICY IF EXISTS "Authenticated users can view approved listings" ON public.listings;

CREATE POLICY "Authenticated users can view approved listings"
  ON public.listings
  FOR SELECT
  TO authenticated
  USING (approval_status = 'approved' AND is_active = true);

-- Ensure categories require authentication
DROP POLICY IF EXISTS "Anyone can view categories" ON public.categories;

-- Restrict FAQs to authenticated users
DROP POLICY IF EXISTS "Anyone can view FAQs" ON public.faqs;

-- Restrict how_it_works to authenticated users
DROP POLICY IF EXISTS "Anyone can view how it works" ON public.how_it_works;
DROP POLICY IF EXISTS "Authenticated users can view how it works" ON public.how_it_works;

CREATE POLICY "Authenticated users can view how it works"
  ON public.how_it_works
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Keep terms_and_conditions public as users need to view before signup
DROP POLICY IF EXISTS "Anyone can view terms" ON public.terms_and_conditions;
DROP POLICY IF EXISTS "Anyone can view active terms" ON public.terms_and_conditions;

CREATE POLICY "Anyone can view active terms"
  ON public.terms_and_conditions
  FOR SELECT
  TO public
  USING (is_active = true);

-- Restrict ads to authenticated users
DROP POLICY IF EXISTS "Anyone can view active ads" ON public.ads;
DROP POLICY IF EXISTS "Authenticated users can view active ads" ON public.ads;

CREATE POLICY "Authenticated users can view active ads"
  ON public.ads
  FOR SELECT
  TO authenticated
  USING (
    active = true 
    AND (start_date IS NULL OR start_date <= CURRENT_TIMESTAMP)
    AND (end_date IS NULL OR end_date >= CURRENT_TIMESTAMP)
  );

-- Restrict app_settings to authenticated users
DROP POLICY IF EXISTS "Anyone can view app settings" ON public.app_settings;

-- Restrict testimonials to authenticated users for published ones
DROP POLICY IF EXISTS "Anyone can view published testimonials" ON public.testimonials;
DROP POLICY IF EXISTS "Authenticated users can view published testimonials" ON public.testimonials;

CREATE POLICY "Authenticated users can view published testimonials"
  ON public.testimonials
  FOR SELECT
  TO authenticated
  USING (is_published = true OR user_id = auth.uid());