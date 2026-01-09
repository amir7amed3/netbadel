/*
  # Create Advertising System

  1. New Tables
    - `ads`
      - `id` (uuid, primary key)
      - `ad_group` (integer, 1-3) - Identifies which ad bar the ad belongs to
      - `image_url` (text) - URL of the ad image
      - `link_url` (text) - Destination URL when ad is clicked
      - `active` (boolean) - Whether the ad is currently active
      - `display_order` (integer, 1-3) - Order in which ads display within their group
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `created_by` (uuid, foreign key to users) - Admin who created the ad

  2. Security
    - Enable RLS on `ads` table
    - Add policy for public read access to active ads
    - Add policy for admin-only write access

  3. Indexes
    - Add index on ad_group and active for faster queries
    - Add index on display_order for sorting
*/

CREATE TABLE IF NOT EXISTS ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_group integer NOT NULL CHECK (ad_group >= 1 AND ad_group <= 3),
  image_url text NOT NULL,
  link_url text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL CHECK (display_order >= 1 AND display_order <= 3),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL
);

ALTER TABLE ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active ads"
  ON ads FOR SELECT
  USING (active = true);

CREATE POLICY "Admins can view all ads"
  ON ads FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

CREATE POLICY "Admins can insert ads"
  ON ads FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

CREATE POLICY "Admins can update ads"
  ON ads FOR UPDATE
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

CREATE POLICY "Admins can delete ads"
  ON ads FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

CREATE INDEX IF NOT EXISTS idx_ads_group_active ON ads(ad_group, active);
CREATE INDEX IF NOT EXISTS idx_ads_display_order ON ads(display_order);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_ads_updated_at'
  ) THEN
    CREATE TRIGGER update_ads_updated_at
      BEFORE UPDATE ON ads
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
