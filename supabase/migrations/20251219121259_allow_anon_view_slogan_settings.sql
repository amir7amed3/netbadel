/*
  # Allow Anonymous Access to Slogan Settings

  1. Changes
    - Add RLS policy to allow anonymous users to read slogan settings
    - This enables the login and signup pages to display the customizable slogan
  
  2. Security
    - Only SELECT (read) access for slogan_en and slogan_ar
    - No write access for anonymous users
    - Write access remains restricted to admins
*/

-- Allow anonymous users to view slogan settings (read-only)
CREATE POLICY "Allow anon to view slogans"
  ON app_settings
  FOR SELECT
  TO anon
  USING (setting_key IN ('slogan_en', 'slogan_ar'));
