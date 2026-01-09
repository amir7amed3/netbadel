/*
  # Add Price Range System to Listings

  ## Overview
  This migration adds a price range system to improve matching and discovery in the Netbadel app.

  ## Changes
  
  1. New Columns
    - `price_range` (text): The price bracket for the offered item
      Options: 'less_than_10k', '10k_to_100k', '100k_to_500k', '500k_to_1m', '1m_to_5m', 'above_5m'
    - `flexible_exchange` (boolean): Whether the user is open to exchanges across different price ranges
      Default: false

  ## Notes
  - Price range field is nullable for backward compatibility with existing listings
  - New listings will require this field to be set
  - Flexible exchange defaults to false (strict matching)
*/

-- Add price_range column to listings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'price_range'
  ) THEN
    ALTER TABLE listings ADD COLUMN price_range text;
  END IF;
END $$;

-- Add flexible_exchange column to listings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'flexible_exchange'
  ) THEN
    ALTER TABLE listings ADD COLUMN flexible_exchange boolean DEFAULT false;
  END IF;
END $$;

-- Add check constraint for valid price ranges
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE constraint_name = 'valid_price_range'
  ) THEN
    ALTER TABLE listings ADD CONSTRAINT valid_price_range 
    CHECK (price_range IN ('less_than_10k', '10k_to_100k', '100k_to_500k', '500k_to_1m', '1m_to_5m', 'above_5m'));
  END IF;
END $$;