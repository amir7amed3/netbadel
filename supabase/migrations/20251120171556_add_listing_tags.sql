/*
  # Add Listing Tags System

  1. New Columns
    - `condition` (text) - General condition tag for all categories
    - `usage_level` (text) - Usage level for all categories (optional)
    - `swap_preference` (text) - Swap preference for all categories
    - `finishing_level` (text) - Finishing level for real estate only

  2. Changes
    - Add four new nullable text columns to the listings table
    - These fields are optional and will be used for filtering and display
    
  3. Notes
    - No existing data is modified
    - All new fields are nullable to maintain compatibility
    - Values will be stored in English, translation handled in the UI
*/

-- Add condition field (for all categories)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'condition'
  ) THEN
    ALTER TABLE listings ADD COLUMN condition text;
  END IF;
END $$;

-- Add usage_level field (for all categories, optional)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'usage_level'
  ) THEN
    ALTER TABLE listings ADD COLUMN usage_level text;
  END IF;
END $$;

-- Add swap_preference field (for all categories)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'swap_preference'
  ) THEN
    ALTER TABLE listings ADD COLUMN swap_preference text;
  END IF;
END $$;

-- Add finishing_level field (for real estate only)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'finishing_level'
  ) THEN
    ALTER TABLE listings ADD COLUMN finishing_level text;
  END IF;
END $$;

-- Create indexes for better filtering performance
CREATE INDEX IF NOT EXISTS idx_listings_condition ON listings(condition);
CREATE INDEX IF NOT EXISTS idx_listings_usage_level ON listings(usage_level);
CREATE INDEX IF NOT EXISTS idx_listings_swap_preference ON listings(swap_preference);
CREATE INDEX IF NOT EXISTS idx_listings_finishing_level ON listings(finishing_level);