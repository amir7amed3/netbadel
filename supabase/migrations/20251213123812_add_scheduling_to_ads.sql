/*
  # Add Scheduling to Ads

  ## Overview
  Adds scheduling functionality to advertisements, allowing admins to set
  start and end dates for when ads should be displayed.

  ## Changes
  1. Add scheduling columns to ads table:
     - start_date (timestamptz) - When the ad should start displaying
     - end_date (timestamptz) - When the ad should stop displaying
  2. Both dates are optional (NULL allowed)
  3. If start_date is NULL, ad displays immediately when active
  4. If end_date is NULL, ad displays indefinitely when active

  ## Usage
  - Ads will only display if:
    - active = true
    - current time >= start_date (or start_date is NULL)
    - current time <= end_date (or end_date is NULL)

  ## Notes
  - Existing ads without dates will continue to work as before
  - Admins can schedule ads in advance
  - Expired ads remain in the database for record keeping
*/

-- Add scheduling columns to ads table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE ads ADD COLUMN start_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE ads ADD COLUMN end_date timestamptz;
  END IF;
END $$;

-- Add comments to document the scheduling columns
COMMENT ON COLUMN ads.start_date IS 'When the ad should start displaying (NULL = immediately when active)';
COMMENT ON COLUMN ads.end_date IS 'When the ad should stop displaying (NULL = display indefinitely when active)';

-- Create an index for efficient date range queries
CREATE INDEX IF NOT EXISTS idx_ads_schedule ON ads(active, start_date, end_date) WHERE active = true;

-- Create a view that shows only currently active ads based on schedule
CREATE OR REPLACE VIEW active_ads AS
SELECT *
FROM ads
WHERE active = true
  AND (start_date IS NULL OR start_date <= now())
  AND (end_date IS NULL OR end_date >= now());

-- Grant access to the view
GRANT SELECT ON active_ads TO anon;
GRANT SELECT ON active_ads TO authenticated;

-- Add a helpful function to check if an ad is currently scheduled
CREATE OR REPLACE FUNCTION is_ad_scheduled(ad_start_date timestamptz, ad_end_date timestamptz)
RETURNS boolean AS $$
BEGIN
  RETURN (ad_start_date IS NULL OR ad_start_date <= now())
     AND (ad_end_date IS NULL OR ad_end_date >= now());
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add a function to get ad schedule status
CREATE OR REPLACE FUNCTION get_ad_schedule_status(ad_start_date timestamptz, ad_end_date timestamptz)
RETURNS text AS $$
BEGIN
  IF ad_start_date IS NOT NULL AND ad_start_date > now() THEN
    RETURN 'scheduled';
  ELSIF ad_end_date IS NOT NULL AND ad_end_date < now() THEN
    RETURN 'expired';
  ELSIF (ad_start_date IS NULL OR ad_start_date <= now()) 
    AND (ad_end_date IS NULL OR ad_end_date >= now()) THEN
    RETURN 'active';
  ELSE
    RETURN 'inactive';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;
