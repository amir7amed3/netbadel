/*
  # Fix Security Definer Views

  1. Security Improvements
    - Recreate views without SECURITY DEFINER property
    - Let underlying table RLS policies control access
    - Remove unnecessary privilege escalation
  
  2. Changes
    - Drop and recreate views without SECURITY DEFINER
    - Views will now respect the caller's permissions and RLS policies
*/

-- Drop and recreate active_ads view without SECURITY DEFINER
DROP VIEW IF EXISTS active_ads;
CREATE VIEW active_ads AS
SELECT 
  id,
  ad_group,
  image_url,
  link_url,
  active,
  display_order,
  created_at,
  updated_at,
  created_by,
  image_mobile,
  image_small,
  image_medium,
  image_large,
  start_date,
  end_date
FROM ads
WHERE active = true
  AND (start_date IS NULL OR start_date <= now())
  AND (end_date IS NULL OR end_date >= now());

-- Drop and recreate category_stats view without SECURITY DEFINER
DROP VIEW IF EXISTS category_stats;
CREATE VIEW category_stats AS
SELECT 
  offered_category AS category,
  count(*) AS listing_count,
  count(DISTINCT user_id) AS unique_users
FROM listings
WHERE is_active = true
  AND approval_status = 'approved'
GROUP BY offered_category
ORDER BY count(*) DESC;

-- Drop and recreate admin_analytics view without SECURITY DEFINER
DROP VIEW IF EXISTS admin_analytics;
CREATE VIEW admin_analytics AS
SELECT
  (SELECT count(*) FROM users) AS total_users,
  (SELECT count(*) FROM users WHERE created_at > now() - interval '30 days') AS new_users_30d,
  (SELECT count(*) FROM listings) AS total_listings,
  (SELECT count(*) FROM listings WHERE is_active = true) AS active_listings,
  (SELECT count(*) FROM listings WHERE approval_status = 'pending') AS pending_listings,
  (SELECT count(*) FROM matches) AS total_matches,
  (SELECT count(*) FROM matches WHERE matched_at > now() - interval '30 days') AS new_matches_30d,
  (SELECT count(*) FROM messages) AS total_messages;
