/*
  # Add Slogan Settings

  1. Changes
    - Add slogan_en and slogan_ar to app_settings table
    - Insert default slogan values
  
  2. Security
    - Uses existing app_settings table and RLS policies
*/

-- Insert default slogan values if they don't exist
INSERT INTO app_settings (setting_key, setting_value, setting_type, description)
VALUES 
  ('slogan_en', 'Exchange what you have with what you need', 'text', 'English slogan displayed on login/signup pages'),
  ('slogan_ar', 'لنتبادل مانملك بما نحتاج', 'text', 'Arabic slogan displayed on login/signup pages')
ON CONFLICT (setting_key) DO NOTHING;
