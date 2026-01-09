/*
  # Add Admin Features and App Customization

  ## New Tables

  ### 1. app_settings
  Store customizable app settings (logo, colors, name, etc.)
  - id (uuid, primary key)
  - setting_key (text, unique) - e.g., 'app_name', 'primary_color', 'logo_url'
  - setting_value (text) - the actual value
  - updated_at (timestamptz)

  ### 2. categories
  Dynamic categories that admin can manage
  - id (uuid, primary key)
  - name_en (text) - English name
  - name_ar (text) - Arabic name
  - icon (text) - icon identifier
  - is_active (boolean)
  - sort_order (integer)
  - created_at (timestamptz)

  ### 3. faqs
  Frequently asked questions managed by admin
  - id (uuid, primary key)
  - question_en (text)
  - question_ar (text)
  - answer_en (text)
  - answer_ar (text)
  - sort_order (integer)
  - is_active (boolean)
  - created_at (timestamptz)

  ## Modified Tables

  ### listings
  Add approval workflow
  - approval_status (text) - 'pending', 'approved', 'rejected'
  - rejection_reason (text) - why it was rejected
  - approved_by (uuid) - admin who approved
  - approved_at (timestamptz)

  ### users
  Add admin role
  - is_admin (boolean) - whether user has admin access

  ## Security
  - RLS policies for admin-only access to settings
  - Public read access to app_settings and categories
  - Admin approval required for listings to be visible

  ## Indexes
  - Performance indexes for common queries
*/

-- Add admin features to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE users ADD COLUMN is_admin boolean DEFAULT false;
  END IF;
END $$;

-- Add approval workflow to listings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'listings' AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE listings ADD COLUMN approval_status text DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected'));
    ALTER TABLE listings ADD COLUMN rejection_reason text;
    ALTER TABLE listings ADD COLUMN approved_by uuid REFERENCES users(id);
    ALTER TABLE listings ADD COLUMN approved_at timestamptz;
  END IF;
END $$;

-- App Settings Table
CREATE TABLE IF NOT EXISTS app_settings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key text UNIQUE NOT NULL,
  setting_value text NOT NULL,
  setting_type text DEFAULT 'text' CHECK (setting_type IN ('text', 'color', 'image', 'number', 'boolean')),
  description text,
  updated_at timestamptz DEFAULT now()
);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  icon text DEFAULT '📦',
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- FAQs Table
CREATE TABLE IF NOT EXISTS faqs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_en text NOT NULL,
  question_ar text NOT NULL,
  answer_en text NOT NULL,
  answer_ar text NOT NULL,
  sort_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Analytics views for admin dashboard
CREATE OR REPLACE VIEW admin_analytics AS
SELECT
  (SELECT COUNT(*) FROM users) as total_users,
  (SELECT COUNT(*) FROM users WHERE created_at > now() - interval '30 days') as new_users_30d,
  (SELECT COUNT(*) FROM listings) as total_listings,
  (SELECT COUNT(*) FROM listings WHERE is_active = true) as active_listings,
  (SELECT COUNT(*) FROM listings WHERE approval_status = 'pending') as pending_listings,
  (SELECT COUNT(*) FROM matches) as total_matches,
  (SELECT COUNT(*) FROM matches WHERE matched_at > now() - interval '30 days') as new_matches_30d,
  (SELECT COUNT(*) FROM messages) as total_messages;

-- Category statistics view
CREATE OR REPLACE VIEW category_stats AS
SELECT
  l.offered_category as category,
  COUNT(*) as listing_count,
  COUNT(DISTINCT l.user_id) as unique_users
FROM listings l
WHERE l.is_active = true AND l.approval_status = 'approved'
GROUP BY l.offered_category
ORDER BY listing_count DESC;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_listings_approval_status ON listings(approval_status) WHERE approval_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_users_admin ON users(is_admin) WHERE is_admin = true;
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active, sort_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_faqs_active ON faqs(is_active, sort_order) WHERE is_active = true;

-- Enable RLS
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for app_settings
CREATE POLICY "Anyone can view app settings"
  ON app_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can update app settings"
  ON app_settings FOR ALL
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

-- RLS Policies for categories
CREATE POLICY "Anyone can view active categories"
  ON categories FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage categories"
  ON categories FOR ALL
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

-- RLS Policies for FAQs
CREATE POLICY "Anyone can view active FAQs"
  ON faqs FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage FAQs"
  ON faqs FOR ALL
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

-- Update listings RLS to include approval requirement
DROP POLICY IF EXISTS "Anyone can view active listings" ON listings;

CREATE POLICY "Anyone can view approved active listings"
  ON listings FOR SELECT
  TO authenticated
  USING (
    (is_active = true AND approval_status = 'approved')
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Insert default app settings
INSERT INTO app_settings (setting_key, setting_value, setting_type, description)
VALUES
  ('app_name', 'Netbadel', 'text', 'Application name displayed throughout the app'),
  ('app_tagline', 'Let''s exchange what we have for what we need', 'text', 'Main tagline'),
  ('primary_color', '#FF7A00', 'color', 'Primary brand color (orange)'),
  ('secondary_color', '#FFB000', 'color', 'Secondary brand color (amber)'),
  ('logo_url', '', 'image', 'Application logo URL'),
  ('font_family', 'Poppins', 'text', 'Primary font family'),
  ('support_email', 'support@netbadel.com', 'text', 'Support contact email'),
  ('support_phone', '', 'text', 'Support phone number'),
  ('require_approval', 'true', 'boolean', 'Require admin approval for new listings')
ON CONFLICT (setting_key) DO NOTHING;

-- Insert default categories
INSERT INTO categories (name_en, name_ar, icon, sort_order)
VALUES
  ('Store', 'متجر', '🏪', 1),
  ('Apartment', 'شقة', '🏢', 2),
  ('Car', 'سيارة', '🚗', 3),
  ('House', 'منزل', '🏠', 4),
  ('Land', 'أرض', '🏞️', 5),
  ('Business', 'عمل تجاري', '💼', 6),
  ('Electronics', 'إلكترونيات', '💻', 7),
  ('Furniture', 'أثاث', '🪑', 8),
  ('Other', 'أخرى', '📦', 9)
ON CONFLICT DO NOTHING;

-- Insert default FAQs
INSERT INTO faqs (question_en, question_ar, answer_en, answer_ar, sort_order)
VALUES
  (
    'How does Netbadel work?',
    'كيف يعمل نتبادل؟',
    'Netbadel allows you to exchange assets with other users. Simply list what you have and what you''re looking for, then browse listings to find matches. When both users are interested, you can connect and arrange the exchange.',
    'نتبادل يسمح لك بتبادل الأصول مع مستخدمين آخرين. ببساطة، قم بإدراج ما لديك وما تبحث عنه، ثم تصفح القوائم للعثور على التطابقات. عندما يكون كلا المستخدمين مهتمين، يمكنكم التواصل وترتيب التبادل.',
    1
  ),
  (
    'Is Netbadel free to use?',
    'هل استخدام نتبادل مجاني؟',
    'Yes, Netbadel is completely free to use. You can list items, browse, and connect with other users at no cost.',
    'نعم، نتبادل مجاني تماماً للاستخدام. يمكنك إدراج العناصر والتصفح والتواصل مع المستخدمين الآخرين دون أي تكلفة.',
    2
  ),
  (
    'How do I create a listing?',
    'كيف أقوم بإنشاء إعلان؟',
    'Click the "Add Listing" button, fill in the details about what you''re offering and what you''re seeking, add photos, and submit. Your listing will be reviewed by our team before going live.',
    'انقر على زر "أضف عنصر"، املأ التفاصيل حول ما تعرضه وما تبحث عنه، أضف الصور، وأرسل. سيتم مراجعة إعلانك من قبل فريقنا قبل نشره.',
    3
  ),
  (
    'What happens when I press "Netbadel"?',
    'ماذا يحدث عندما أضغط على "نتبادل"؟',
    'Pressing "Netbadel" sends an exchange request to the other user. If they also press "Netbadel" on your listing, it creates a match and you can start chatting to arrange the exchange.',
    'الضغط على "نتبادل" يرسل طلب تبادل للمستخدم الآخر. إذا ضغط أيضاً على "نتبادل" على إعلانك، يتم إنشاء تطابق ويمكنكم بدء المحادثة لترتيب التبادل.',
    4
  ),
  (
    'How long does listing approval take?',
    'كم يستغرق وقت الموافقة على الإعلان؟',
    'Our team reviews listings within 24 hours. You''ll receive a notification once your listing is approved or if we need more information.',
    'يقوم فريقنا بمراجعة الإعلانات خلال 24 ساعة. ستتلقى إشعاراً بمجرد الموافقة على إعلانك أو إذا كنا بحاجة إلى مزيد من المعلومات.',
    5
  )
ON CONFLICT DO NOTHING;

-- Function to auto-approve listings if setting is disabled
CREATE OR REPLACE FUNCTION check_auto_approve_listing()
RETURNS TRIGGER AS $$
DECLARE
  require_approval boolean;
BEGIN
  SELECT setting_value::boolean INTO require_approval
  FROM app_settings
  WHERE setting_key = 'require_approval';

  IF require_approval IS NULL OR require_approval = false THEN
    NEW.approval_status := 'approved';
    NEW.approved_at := now();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER auto_approve_listing_trigger
  BEFORE INSERT ON listings
  FOR EACH ROW
  EXECUTE FUNCTION check_auto_approve_listing();

-- Trigger to update updated_at on app_settings
CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON app_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faqs_updated_at
  BEFORE UPDATE ON faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();