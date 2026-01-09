/*
  # Safety Features - Reports, Trust Ratings, and User Safety

  ## Overview
  This migration adds comprehensive safety features to Netbadel including item reports, 
  account reports, trust ratings system, and admin moderation capabilities.

  ## New Tables
  
  ### 1. item_reports
  Stores all reports made against listings
  - `id` (uuid, primary key)
  - `reporter_id` (uuid, references users) - Who reported
  - `listing_id` (uuid, references listings) - What was reported
  - `reason` (text) - Reason category
  - `comment` (text, optional) - Additional details
  - `status` (text) - pending, reviewed, dismissed
  - `created_at` (timestamptz)
  
  ### 2. account_reports
  Stores all reports made against user accounts
  - `id` (uuid, primary key)
  - `reporter_id` (uuid, references users) - Who reported
  - `reported_user_id` (uuid, references users) - Account being reported
  - `reason` (text) - Reason category
  - `comment` (text, optional) - Additional details
  - `status` (text) - pending, reviewed, dismissed
  - `created_at` (timestamptz)
  
  ### 3. trust_ratings
  Stores trust ratings between users after exchanges
  - `id` (uuid, primary key)
  - `rater_id` (uuid, references users) - Who gave the rating
  - `rated_user_id` (uuid, references users) - Who received the rating
  - `match_id` (uuid, references matches) - Related exchange
  - `rating` (text) - positive or negative
  - `created_at` (timestamptz)

  ## Modified Tables
  
  ### users
  - `trust_score` (integer, default 0) - Calculated trust score
  - `trust_level` (integer, default 1) - Star level 1-5
  - `account_status` (text, default 'active') - active, under_review, banned
  - `report_count` (integer, default 0) - Number of valid reports
  
  ### listings
  - `report_count` (integer, default 0) - Number of reports received
  - `is_hidden` (boolean, default false) - Auto-hidden if too many reports
  
  ## Security
  - RLS enabled on all new tables
  - Users can report items/accounts but not view others' reports
  - Only admins can view all reports and modify statuses
  - Users can only rate once per match

  ## Important Notes
  - Items auto-hide at 5 reports
  - Accounts auto-flagged at 3 reports
  - Trust score formula: (positive × 3) - (negative × 4) - (reports × 2)
  - Admins can restore items and unban accounts
*/

-- Add new columns to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'trust_score'
  ) THEN
    ALTER TABLE users ADD COLUMN trust_score integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'trust_level'
  ) THEN
    ALTER TABLE users ADD COLUMN trust_level integer DEFAULT 1;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'account_status'
  ) THEN
    ALTER TABLE users ADD COLUMN account_status text DEFAULT 'active';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'report_count'
  ) THEN
    ALTER TABLE users ADD COLUMN report_count integer DEFAULT 0;
  END IF;
END $$;

-- Add new columns to listings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'listings' AND column_name = 'report_count'
  ) THEN
    ALTER TABLE listings ADD COLUMN report_count integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'listings' AND column_name = 'is_hidden'
  ) THEN
    ALTER TABLE listings ADD COLUMN is_hidden boolean DEFAULT false;
  END IF;
END $$;

-- Create item_reports table
CREATE TABLE IF NOT EXISTS item_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  listing_id uuid REFERENCES listings(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  comment text,
  status text DEFAULT 'pending' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create account_reports table
CREATE TABLE IF NOT EXISTS account_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  reported_user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  comment text,
  status text DEFAULT 'pending' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create trust_ratings table
CREATE TABLE IF NOT EXISTS trust_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rater_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  rated_user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  match_id uuid REFERENCES matches(id) ON DELETE CASCADE,
  rating text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(rater_id, rated_user_id, match_id)
);

-- Enable RLS on all new tables
ALTER TABLE item_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for item_reports

-- Users can create reports
CREATE POLICY "Users can create item reports"
  ON item_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- Users can view their own reports
CREATE POLICY "Users can view own item reports"
  ON item_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

-- Admins can view all item reports
CREATE POLICY "Admins can view all item reports"
  ON item_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Admins can update item report status
CREATE POLICY "Admins can update item reports"
  ON item_reports FOR UPDATE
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

-- RLS Policies for account_reports

-- Users can create account reports
CREATE POLICY "Users can create account reports"
  ON account_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- Users can view their own account reports
CREATE POLICY "Users can view own account reports"
  ON account_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

-- Admins can view all account reports
CREATE POLICY "Admins can view all account reports"
  ON account_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Admins can update account report status
CREATE POLICY "Admins can update account reports"
  ON account_reports FOR UPDATE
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

-- RLS Policies for trust_ratings

-- Users can create trust ratings
CREATE POLICY "Users can create trust ratings"
  ON trust_ratings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = rater_id);

-- Users can view ratings they gave
CREATE POLICY "Users can view ratings they gave"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING (auth.uid() = rater_id);

-- Users can view ratings they received
CREATE POLICY "Users can view ratings they received"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING (auth.uid() = rated_user_id);

-- Admins can view all trust ratings
CREATE POLICY "Admins can view all trust ratings"
  ON trust_ratings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_item_reports_listing ON item_reports(listing_id);
CREATE INDEX IF NOT EXISTS idx_item_reports_status ON item_reports(status);
CREATE INDEX IF NOT EXISTS idx_account_reports_user ON account_reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_account_reports_status ON account_reports(status);
CREATE INDEX IF NOT EXISTS idx_trust_ratings_rated_user ON trust_ratings(rated_user_id);
CREATE INDEX IF NOT EXISTS idx_users_account_status ON users(account_status);
CREATE INDEX IF NOT EXISTS idx_listings_is_hidden ON listings(is_hidden);

-- Function to auto-hide listings with 5+ reports
CREATE OR REPLACE FUNCTION check_listing_reports()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE listings
  SET is_hidden = true,
      report_count = (
        SELECT COUNT(*) FROM item_reports
        WHERE listing_id = NEW.listing_id
        AND status = 'pending'
      )
  WHERE id = NEW.listing_id
  AND (
    SELECT COUNT(*) FROM item_reports
    WHERE listing_id = NEW.listing_id
    AND status = 'pending'
  ) >= 5;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-hiding listings
DROP TRIGGER IF EXISTS trigger_check_listing_reports ON item_reports;
CREATE TRIGGER trigger_check_listing_reports
  AFTER INSERT ON item_reports
  FOR EACH ROW
  EXECUTE FUNCTION check_listing_reports();

-- Function to auto-flag accounts with 3+ reports
CREATE OR REPLACE FUNCTION check_account_reports()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE users
  SET account_status = 'under_review',
      report_count = (
        SELECT COUNT(*) FROM account_reports
        WHERE reported_user_id = NEW.reported_user_id
        AND status = 'pending'
      )
  WHERE id = NEW.reported_user_id
  AND account_status = 'active'
  AND (
    SELECT COUNT(*) FROM account_reports
    WHERE reported_user_id = NEW.reported_user_id
    AND status = 'pending'
  ) >= 3;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-flagging accounts
DROP TRIGGER IF EXISTS trigger_check_account_reports ON account_reports;
CREATE TRIGGER trigger_check_account_reports
  AFTER INSERT ON account_reports
  FOR EACH ROW
  EXECUTE FUNCTION check_account_reports();

-- Function to update trust score
CREATE OR REPLACE FUNCTION update_trust_score()
RETURNS TRIGGER AS $$
DECLARE
  positive_count integer;
  negative_count integer;
  report_count integer;
  new_score integer;
  new_level integer;
BEGIN
  -- Count positive ratings
  SELECT COUNT(*) INTO positive_count
  FROM trust_ratings
  WHERE rated_user_id = NEW.rated_user_id
  AND rating = 'positive';
  
  -- Count negative ratings
  SELECT COUNT(*) INTO negative_count
  FROM trust_ratings
  WHERE rated_user_id = NEW.rated_user_id
  AND rating = 'negative';
  
  -- Count valid reports
  SELECT COUNT(*) INTO report_count
  FROM account_reports
  WHERE reported_user_id = NEW.rated_user_id
  AND status = 'reviewed';
  
  -- Calculate trust score
  new_score := (positive_count * 3) - (negative_count * 4) - (report_count * 2);
  
  -- Calculate trust level (1-5 stars)
  IF new_score >= 50 THEN
    new_level := 5;
  ELSIF new_score >= 30 THEN
    new_level := 4;
  ELSIF new_score >= 15 THEN
    new_level := 3;
  ELSIF new_score >= 5 THEN
    new_level := 2;
  ELSE
    new_level := 1;
  END IF;
  
  -- Update user trust score and level
  UPDATE users
  SET trust_score = new_score,
      trust_level = new_level
  WHERE id = NEW.rated_user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updating trust score
DROP TRIGGER IF EXISTS trigger_update_trust_score ON trust_ratings;
CREATE TRIGGER trigger_update_trust_score
  AFTER INSERT ON trust_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_trust_score();