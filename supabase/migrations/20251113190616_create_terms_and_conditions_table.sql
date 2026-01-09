/*
  # Create Terms and Conditions Table

  ## Overview
  This migration creates a table to store Terms & Conditions sections that appear on the T&C page.
  Admins can edit these sections through the admin panel.

  ## Changes
  
  1. New Table: `terms_and_conditions`
    - `id` (uuid, primary key)
    - `section_number` (integer): Order of the section (1, 2, 3, etc.)
    - `title_en` (text): English section title
    - `title_ar` (text): Arabic section title
    - `content_en` (text): English section content
    - `content_ar` (text): Arabic section content
    - `is_active` (boolean): Whether to display this section
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  2. Security
    - Enable RLS on table
    - Public read access for active sections
    - Only admins can insert, update, or delete

  3. Sample Data
    - Insert 6 default sections with bilingual content
*/

-- Create terms_and_conditions table
CREATE TABLE IF NOT EXISTS terms_and_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_number integer NOT NULL,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  content_en text NOT NULL,
  content_ar text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE terms_and_conditions ENABLE ROW LEVEL SECURITY;

-- Public can read active sections
CREATE POLICY "Anyone can view active sections"
  ON terms_and_conditions
  FOR SELECT
  USING (is_active = true);

-- Only admins can insert sections
CREATE POLICY "Admins can insert sections"
  ON terms_and_conditions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Only admins can update sections
CREATE POLICY "Admins can update sections"
  ON terms_and_conditions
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

-- Only admins can delete sections
CREATE POLICY "Admins can delete sections"
  ON terms_and_conditions
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Insert default terms and conditions sections
INSERT INTO terms_and_conditions (section_number, title_en, title_ar, content_en, content_ar, is_active) VALUES
(1, 'Purpose of Netbadel', 'الغرض من نتبادل', 'Netbadel is a digital platform that connects users who wish to exchange goods and services. The platform itself does not own, verify, or guarantee any listed item.', 'نتبادل هو منصة رقمية تربط المستخدمين الراغبين في تبادل السلع أو الخدمات. المنصة لا تمتلك أو تتحقق أو تضمن أي من العناصر المعروضة.', true),
(2, 'User Responsibility', 'مسؤولية المستخدم', 'Users are fully responsible for ensuring the authenticity, ownership, and condition of items before any exchange. Users must take all legal and safety precautions during transactions.', 'المستخدمون مسؤولون بالكامل عن التأكد من صحة وملكية وحالة العناصر قبل أي عملية تبادل. ويتعين عليهم اتخاذ جميع الاحتياطات القانونية والأمنية أثناء المعاملات.', true),
(3, 'Netbadel Liability', 'مسؤولية نتبادل', 'Netbadel shall not be held liable for any loss, theft, damage, or dispute arising from user interactions or exchanges.', 'لا تتحمل نتبادل أي مسؤولية عن أي خسارة أو سرقة أو ضرر أو نزاع ناتج عن تعاملات المستخدمين أو عمليات التبادل.', true),
(4, 'Content Rules', 'قواعد المحتوى', 'Users must not upload illegal, offensive, or counterfeit items. Any violation may result in account suspension.', 'يُمنع على المستخدمين تحميل عناصر غير قانونية أو مسيئة أو مقلدة. أي مخالفة قد تؤدي إلى إيقاف الحساب.', true),
(5, 'Privacy', 'الخصوصية', 'Netbadel respects your privacy and will not share your personal data without consent, except as required by law.', 'تحترم نتبادل خصوصيتك ولن تشارك بياناتك الشخصية دون موافقتك، إلا إذا تطلب القانون ذلك.', true),
(6, 'Acceptance', 'القبول', 'By using Netbadel, you agree to these Terms & Conditions.', 'باستخدامك لنتبادل، فإنك توافق على هذه الشروط والأحكام.', true)
ON CONFLICT DO NOTHING;