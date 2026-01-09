/*
  # Add Price Range Preferences to Users

  ## Overview
  This migration adds price range preferences to user profiles so they can set their preferred exchange range.

  ## Changes
  
  1. New Columns
    - `price_range` (text): User's preferred price range for exchanges
      Options: 'less_than_10k', '10k_to_100k', '100k_to_500k', '500k_to_1m', '1m_to_5m', 'above_5m'
    - `flexible_exchange` (boolean): Whether the user is open to flexible exchanges
      Default: false

  ## Notes
  - These fields help with better matching recommendations
  - Fields are optional for backward compatibility
*/

-- Add price_range column to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'price_range'
  ) THEN
    ALTER TABLE users ADD COLUMN price_range text;
  END IF;
END $$;

-- Add flexible_exchange column to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'flexible_exchange'
  ) THEN
    ALTER TABLE users ADD COLUMN flexible_exchange boolean DEFAULT false;
  END IF;
END $$;

-- Add check constraint for valid price ranges
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE constraint_name = 'users_valid_price_range'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_valid_price_range 
    CHECK (price_range IN ('less_than_10k', '10k_to_100k', '100k_to_500k', '500k_to_1m', '1m_to_5m', 'above_5m'));
  END IF;
END $$;