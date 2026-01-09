/*
  # Create Success Tracking System

  1. New Tables
    - `listing_removals`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid) - References users table
      - `listing_id` (uuid) - References listings table (nullable, if listing deleted)
      - `listing_title` (text) - Store listing title for reference
      - `removal_reason` (text) - Enum: 'successful_swap', 'item_unavailable', 'no_match'
      - `no_match_details` (text) - Optional details if no match
      - `created_at` (timestamptz) - When listing was removed
    
    - `testimonials`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid) - References users table
      - `listing_removal_id` (uuid) - References listing_removals table
      - `testimonial_text` (text) - The testimonial content
      - `rating` (integer) - Rating from 1-5
      - `can_publish` (boolean) - Permission to display publicly
      - `is_published` (boolean) - Admin approval status
      - `category` (text) - Category of the swapped item
      - `created_at` (timestamptz) - When testimonial was created

    - `user_badges`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid) - References users table
      - `badge_type` (text) - Type of badge earned
      - `earned_at` (timestamptz) - When badge was earned
      - Unique constraint on (user_id, badge_type)

  2. Security
    - Enable RLS on all tables
    - Users can view own records
    - Users can create own records
    - Admins can view all records

  3. Indexes
    - Index on user_id for fast lookups
    - Index on removal_reason for analytics
    - Index on created_at for date filtering
*/

-- Create listing_removals table
CREATE TABLE IF NOT EXISTS listing_removals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES listings(id) ON DELETE SET NULL,
  listing_title text NOT NULL,
  listing_category text,
  removal_reason text NOT NULL CHECK (removal_reason IN ('successful_swap', 'item_unavailable', 'no_match')),
  no_match_details text,
  created_at timestamptz DEFAULT now()
);

-- Create testimonials table
CREATE TABLE IF NOT EXISTS testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_removal_id uuid REFERENCES listing_removals(id) ON DELETE CASCADE,
  testimonial_text text NOT NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  can_publish boolean DEFAULT false,
  is_published boolean DEFAULT false,
  category text,
  created_at timestamptz DEFAULT now()
);

-- Create user_badges table
CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type text NOT NULL,
  earned_at timestamptz DEFAULT now(),
  UNIQUE(user_id, badge_type)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_listing_removals_user_id ON listing_removals(user_id);
CREATE INDEX IF NOT EXISTS idx_listing_removals_reason ON listing_removals(removal_reason);
CREATE INDEX IF NOT EXISTS idx_listing_removals_created_at ON listing_removals(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_testimonials_user_id ON testimonials(user_id);
CREATE INDEX IF NOT EXISTS idx_testimonials_is_published ON testimonials(is_published);
CREATE INDEX IF NOT EXISTS idx_testimonials_created_at ON testimonials(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_type ON user_badges(badge_type);

-- Enable Row Level Security
ALTER TABLE listing_removals ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for listing_removals
CREATE POLICY "Users can view own removals"
  ON listing_removals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own removals"
  ON listing_removals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all removals"
  ON listing_removals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND is_admin = true
    )
  );

-- RLS Policies for testimonials
CREATE POLICY "Users can view own testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view published testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Users can create own testimonials"
  ON testimonials FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND is_admin = true
    )
  );

CREATE POLICY "Admins can update testimonials"
  ON testimonials FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND is_admin = true
    )
  );

-- RLS Policies for user_badges
CREATE POLICY "Users can view own badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view all badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can create badges"
  ON user_badges FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Function to award Verified Swapper badge
CREATE OR REPLACE FUNCTION award_verified_swapper_badge()
RETURNS TRIGGER AS $$
BEGIN
  -- Award badge if this is a successful swap and user doesn't have it yet
  IF NEW.removal_reason = 'successful_swap' THEN
    INSERT INTO user_badges (user_id, badge_type)
    VALUES (NEW.user_id, 'verified_swapper')
    ON CONFLICT (user_id, badge_type) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically award badge on successful swap
CREATE TRIGGER on_successful_swap_award_badge
  AFTER INSERT ON listing_removals
  FOR EACH ROW
  EXECUTE FUNCTION award_verified_swapper_badge();
