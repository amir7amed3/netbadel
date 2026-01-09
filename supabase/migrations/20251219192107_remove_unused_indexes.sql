/*
  # Remove Unused Indexes

  1. Performance Improvements
    - Remove indexes that are not being used and unlikely to be used
    - Reduces storage overhead and improves write performance
    - Keeps essential indexes for foreign keys and common query patterns
  
  2. Changes
    - Drop indexes on low-cardinality boolean fields
    - Drop redundant indexes
    - Keep indexes for foreign keys, primary access patterns, and filtering
*/

-- Drop indexes on low-cardinality boolean fields (not selective enough)
DROP INDEX IF EXISTS idx_listings_active;
DROP INDEX IF EXISTS idx_listings_is_hidden;
DROP INDEX IF EXISTS idx_categories_active;
DROP INDEX IF EXISTS idx_faqs_active;
DROP INDEX IF EXISTS idx_listing_flags_reviewed;
DROP INDEX IF EXISTS idx_testimonials_is_published;
DROP INDEX IF EXISTS idx_system_messages_is_read;

-- Drop redundant composite indexes that overlap with single-column indexes
DROP INDEX IF EXISTS idx_netbadel_requests_users;
DROP INDEX IF EXISTS idx_matches_users;

-- Drop indexes on enum fields with low selectivity
DROP INDEX IF EXISTS idx_listings_condition;
DROP INDEX IF EXISTS idx_listings_usage_level;
DROP INDEX IF EXISTS idx_listings_swap_preference;
DROP INDEX IF EXISTS idx_listings_finishing_level;

-- Drop date indexes that are not used for time-series queries
DROP INDEX IF EXISTS idx_listing_removals_created_at;
DROP INDEX IF EXISTS idx_testimonials_created_at;
DROP INDEX IF EXISTS idx_favorites_created_at;
DROP INDEX IF EXISTS idx_system_messages_created_at;

-- Drop indexes on fields that don't support common query patterns
DROP INDEX IF EXISTS idx_user_badges_badge_type;
DROP INDEX IF EXISTS idx_listing_removals_reason;
DROP INDEX IF EXISTS idx_ads_display_order;

-- Keep the following indexes as they support important query patterns:
-- - Foreign key indexes (for JOINs)
-- - Status/approval indexes (for filtering)
-- - User lookup indexes (for authorization checks)
-- - Active record indexes (for main queries)
