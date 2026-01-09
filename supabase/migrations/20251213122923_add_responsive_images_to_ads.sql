/*
  # Add Responsive Images to Ads Table

  ## Overview
  Adds support for multiple image sizes for different responsive breakpoints.

  ## Changes
  1. Add columns for different image sizes:
     - image_mobile (for screens < 640px) - 160px height
     - image_small (for screens >= 640px) - 192px height
     - image_medium (for screens >= 768px) - 224px height
     - image_large (for screens >= 1024px) - 256px height
  2. Keep existing image_url as fallback
  3. All new columns are optional to maintain backward compatibility

  ## Notes
  - Existing ads will continue to use image_url
  - New ads can specify different images for each breakpoint
  - If a specific size is not provided, the system falls back to image_url
*/

-- Add responsive image columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'image_mobile'
  ) THEN
    ALTER TABLE ads ADD COLUMN image_mobile text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'image_small'
  ) THEN
    ALTER TABLE ads ADD COLUMN image_small text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'image_medium'
  ) THEN
    ALTER TABLE ads ADD COLUMN image_medium text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'image_large'
  ) THEN
    ALTER TABLE ads ADD COLUMN image_large text;
  END IF;
END $$;

-- Add comment to document the image sizes
COMMENT ON COLUMN ads.image_mobile IS 'Image for mobile screens (< 640px, height: 160px)';
COMMENT ON COLUMN ads.image_small IS 'Image for small screens (>= 640px, height: 192px)';
COMMENT ON COLUMN ads.image_medium IS 'Image for medium screens (>= 768px, height: 224px)';
COMMENT ON COLUMN ads.image_large IS 'Image for large screens (>= 1024px, height: 256px)';
COMMENT ON COLUMN ads.image_url IS 'Fallback image URL (used when responsive images are not provided)';
