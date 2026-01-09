/*
  # Fix Function Search Paths for Security

  1. Security Improvements
    - Set search_path to empty or specific schemas for all functions
    - Prevents SQL injection through search_path manipulation
    - Use schema-qualified names in function bodies
  
  2. Changes
    - Alter all functions to have immutable search_path
    - Set search_path to '' (empty) to force schema qualification
*/

-- Fix search_path for all functions with correct signatures
ALTER FUNCTION check_listing_reports() SET search_path = '';
ALTER FUNCTION is_ad_scheduled(timestamp with time zone, timestamp with time zone) SET search_path = '';
ALTER FUNCTION check_account_reports() SET search_path = '';
ALTER FUNCTION award_verified_swapper_badge() SET search_path = '';
ALTER FUNCTION get_ad_schedule_status(timestamp with time zone, timestamp with time zone) SET search_path = '';
ALTER FUNCTION update_admin_roles_updated_at() SET search_path = '';
ALTER FUNCTION send_system_message(uuid, text, text, text, text, text, jsonb) SET search_path = '';
ALTER FUNCTION has_admin_permission(uuid, text) SET search_path = '';
ALTER FUNCTION send_system_chat_message(uuid, text, text) SET search_path = '';
ALTER FUNCTION update_trust_score() SET search_path = '';
ALTER FUNCTION send_welcome_message() SET search_path = '';
ALTER FUNCTION check_and_create_match() SET search_path = '';
ALTER FUNCTION update_updated_at_column() SET search_path = '';
ALTER FUNCTION check_auto_approve_listing() SET search_path = '';
