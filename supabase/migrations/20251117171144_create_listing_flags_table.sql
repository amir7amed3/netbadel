/*
  # Create Listing Flags Table for AI Fraud Detection

  1. New Tables
    - `listing_flags`
      - `id` (uuid, primary key)
      - `listing_id` (uuid, foreign key to listings)
      - `flag_type` (text) - Type of flag (suspicious_image, duplicate, etc.)
      - `flag_reason` (text) - Detailed reason for flagging
      - `auto_flagged` (boolean) - Whether this was auto-flagged by AI
      - `reviewed` (boolean) - Whether an admin has reviewed this
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `listing_flags` table
    - Only admins can view flags
    - System can insert flags
    - Only admins can update review status

  3. Indexes
    - Add index on listing_id for faster lookups
    - Add index on reviewed status for admin queries
*/

CREATE TABLE IF NOT EXISTS listing_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  flag_type text NOT NULL,
  flag_reason text NOT NULL,
  auto_flagged boolean DEFAULT false,
  reviewed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE listing_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all flags"
  ON listing_flags FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

CREATE POLICY "System can insert flags"
  ON listing_flags FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update flags"
  ON listing_flags FOR UPDATE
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

CREATE INDEX IF NOT EXISTS idx_listing_flags_listing ON listing_flags(listing_id);
CREATE INDEX IF NOT EXISTS idx_listing_flags_reviewed ON listing_flags(reviewed);