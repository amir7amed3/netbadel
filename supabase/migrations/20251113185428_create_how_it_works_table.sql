/*
  # Create How It Works Table

  ## Overview
  This migration creates a table to store the "How It Works" steps that appear on the home page.
  Admins can edit these steps through the admin panel.

  ## Changes
  
  1. New Table: `how_it_works`
    - `id` (uuid, primary key)
    - `step_number` (integer): Order of the step (1, 2, 3, etc.)
    - `icon_name` (text): Name of the Lucide icon to display
    - `title_en` (text): English title (2-3 words)
    - `title_ar` (text): Arabic title (2-3 words)
    - `caption_en` (text): English caption (short description)
    - `caption_ar` (text): Arabic caption (short description)
    - `is_active` (boolean): Whether to display this step
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  2. Security
    - Enable RLS on table
    - Public read access for all users
    - Only admins can insert, update, or delete

  3. Sample Data
    - Insert 5 default steps
*/

-- Create how_it_works table
CREATE TABLE IF NOT EXISTS how_it_works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  step_number integer NOT NULL,
  icon_name text NOT NULL,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  caption_en text NOT NULL,
  caption_ar text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE how_it_works ENABLE ROW LEVEL SECURITY;

-- Public can read active steps
CREATE POLICY "Anyone can view active steps"
  ON how_it_works
  FOR SELECT
  USING (is_active = true);

-- Only admins can insert steps
CREATE POLICY "Admins can insert steps"
  ON how_it_works
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Only admins can update steps
CREATE POLICY "Admins can update steps"
  ON how_it_works
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Only admins can delete steps
CREATE POLICY "Admins can delete steps"
  ON how_it_works
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Insert default steps
INSERT INTO how_it_works (step_number, icon_name, title_en, title_ar, caption_en, caption_ar, is_active) VALUES
(1, 'Upload', 'Add Your Item', 'أضف ممتلكاتك', 'Upload your item with details and photos.', 'حمّل ممتلكاتك مع التفاصيل والصور.', true),
(2, 'Target', 'Set What You Want', 'حدد ما تريده', 'Choose what you want to exchange for.', 'اختر ما ترغب في استبداله.', true),
(3, 'Search', 'Find a Match', 'اعثر على التبادل', 'See matching users and listings.', 'شاهد المستخدمين والعروض المطابقة.', true),
(4, 'RefreshCw', 'Click "Netbadel"', 'اضغط "نتبادل"', 'Send your exchange request instantly.', 'أرسل طلب التبادل فورًا.', true),
(5, 'MessageCircle', 'Connect & Exchange', 'تواصل وتبادل', 'Chat and finalize your deal directly.', 'تحدث وأكمل التبادل مباشرة.', true)
ON CONFLICT DO NOTHING;