/*
  # Update Price Range Constraint to Match Application

  1. Changes
    - Updates the price_range constraint on listings table to accept all values from the application
    - Updates the price_range constraint on users table to match
    - Adds support for: less_than_5k, 5k_to_10k (in addition to existing values)

  2. Security
    - Maintains existing RLS policies
*/

-- Update listings table constraint
ALTER TABLE listings 
DROP CONSTRAINT IF EXISTS valid_price_range;

ALTER TABLE listings
ADD CONSTRAINT valid_price_range CHECK (
  price_range = ANY (ARRAY[
    'less_than_5k'::text,
    '5k_to_10k'::text,
    'less_than_10k'::text,
    '10k_to_100k'::text,
    '100k_to_500k'::text,
    '500k_to_1m'::text,
    '1m_to_5m'::text,
    'above_5m'::text
  ])
);

-- Update users table constraint
ALTER TABLE users 
DROP CONSTRAINT IF EXISTS users_valid_price_range;

ALTER TABLE users
ADD CONSTRAINT users_valid_price_range CHECK (
  price_range = ANY (ARRAY[
    'less_than_5k'::text,
    '5k_to_10k'::text,
    'less_than_10k'::text,
    '10k_to_100k'::text,
    '100k_to_500k'::text,
    '500k_to_1m'::text,
    '1m_to_5m'::text,
    'above_5m'::text
  ])
);