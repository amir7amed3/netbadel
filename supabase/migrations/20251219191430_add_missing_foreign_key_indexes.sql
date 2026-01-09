/*
  # Add Missing Foreign Key Indexes

  1. Performance Improvements
    - Add indexes for all foreign key columns that don't have covering indexes
    - This significantly improves JOIN performance and foreign key constraint checks
  
  2. Changes
    - Create indexes on foreign key columns across multiple tables
    - Improves query performance for joins and lookups
*/

-- Account reports
CREATE INDEX IF NOT EXISTS idx_account_reports_reporter_id ON account_reports(reporter_id);

-- Ads
CREATE INDEX IF NOT EXISTS idx_ads_created_by ON ads(created_by);

-- Item reports
CREATE INDEX IF NOT EXISTS idx_item_reports_reporter_id ON item_reports(reporter_id);

-- Listing removals
CREATE INDEX IF NOT EXISTS idx_listing_removals_listing_id ON listing_removals(listing_id);

-- Listings
CREATE INDEX IF NOT EXISTS idx_listings_approved_by ON listings(approved_by);

-- Matches
CREATE INDEX IF NOT EXISTS idx_matches_listing1_id ON matches(listing1_id);
CREATE INDEX IF NOT EXISTS idx_matches_listing2_id ON matches(listing2_id);
CREATE INDEX IF NOT EXISTS idx_matches_user2_id ON matches(user2_id);

-- Messages
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);

-- Netbadel requests
CREATE INDEX IF NOT EXISTS idx_netbadel_requests_from_listing_id ON netbadel_requests(from_listing_id);
CREATE INDEX IF NOT EXISTS idx_netbadel_requests_to_listing_id ON netbadel_requests(to_listing_id);
CREATE INDEX IF NOT EXISTS idx_netbadel_requests_to_user_id ON netbadel_requests(to_user_id);

-- Support tickets
CREATE INDEX IF NOT EXISTS idx_support_tickets_original_system_message_id ON support_tickets(original_system_message_id);

-- Testimonials
CREATE INDEX IF NOT EXISTS idx_testimonials_listing_removal_id ON testimonials(listing_removal_id);

-- Trust ratings
CREATE INDEX IF NOT EXISTS idx_trust_ratings_match_id ON trust_ratings(match_id);

-- User admin roles
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_granted_by ON user_admin_roles(granted_by);

-- Welcome message
CREATE INDEX IF NOT EXISTS idx_welcome_message_updated_by ON welcome_message(updated_by);
