/*
  # Create System Messaging Infrastructure

  1. New Tables
    - `system_account` - Stores the protected Netbadel Team account
      - `id` (uuid, primary key)
      - `name_en` (text) - English name
      - `name_ar` (text) - Arabic name
      - `account_type` (text) - 'system'
      - `is_protected` (boolean) - true
      - `created_at` (timestamptz)
    
    - `system_messages` - Stores messages sent by Netbadel Team
      - `id` (uuid, primary key)
      - `recipient_user_id` (uuid, foreign key to users)
      - `message_type` (text) - welcome, safety_tip, violation_warning, report_notification, item_removal, support_reply
      - `subject_en` (text) - English subject
      - `subject_ar` (text) - Arabic subject
      - `body_en` (text) - English body
      - `body_ar` (text) - Arabic body
      - `is_read` (boolean) - default false
      - `metadata` (jsonb) - additional context data
      - `created_at` (timestamptz)
      - `read_at` (timestamptz)
    
    - `support_tickets` - Stores user replies to system messages
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `original_system_message_id` (uuid, foreign key to system_messages)
      - `user_message` (text)
      - `admin_reply` (text)
      - `status` (text) - open, in_progress, resolved, closed
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `resolved_at` (timestamptz)

  2. Security
    - Enable RLS on all new tables
    - Users can only read their own system messages
    - Users can only create/read their own support tickets
    - Admins have full access to everything

  3. Functions
    - Create function to send system message
    - Create trigger to send welcome message on user creation

  4. Notes
    - System account is created automatically
    - All tables are isolated from existing chat/messaging tables
    - No modifications to existing user messaging system
*/

-- Create system_account table
CREATE TABLE IF NOT EXISTS system_account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL DEFAULT 'Netbadel Team',
  name_ar text NOT NULL DEFAULT 'فريق نتبادل',
  account_type text NOT NULL DEFAULT 'system',
  is_protected boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE system_account ENABLE ROW LEVEL SECURITY;

-- System account should not be accessible to regular users
CREATE POLICY "System account not visible to users"
  ON system_account
  FOR SELECT
  TO authenticated
  USING (false);

-- Admins can view system account
CREATE POLICY "Admins can view system account"
  ON system_account
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Insert the Netbadel Team system account
INSERT INTO system_account (name_en, name_ar)
VALUES ('Netbadel Team', 'فريق نتبادل')
ON CONFLICT DO NOTHING;

-- Create system_messages table
CREATE TABLE IF NOT EXISTS system_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_type text NOT NULL CHECK (message_type IN ('welcome', 'safety_tip', 'violation_warning', 'report_notification', 'item_removal', 'support_reply')),
  subject_en text NOT NULL,
  subject_ar text NOT NULL,
  body_en text NOT NULL,
  body_ar text NOT NULL,
  is_read boolean DEFAULT false,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  read_at timestamptz
);

ALTER TABLE system_messages ENABLE ROW LEVEL SECURITY;

-- Users can only read their own system messages
CREATE POLICY "Users can read own system messages"
  ON system_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() = recipient_user_id);

-- Users can update read status of their own messages
CREATE POLICY "Users can update own message read status"
  ON system_messages
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = recipient_user_id)
  WITH CHECK (auth.uid() = recipient_user_id);

-- Admins can insert system messages
CREATE POLICY "Admins can insert system messages"
  ON system_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Admins can view all system messages
CREATE POLICY "Admins can view all system messages"
  ON system_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Create support_tickets table
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_system_message_id uuid REFERENCES system_messages(id) ON DELETE SET NULL,
  user_message text NOT NULL,
  admin_reply text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- Users can read their own support tickets
CREATE POLICY "Users can read own support tickets"
  ON support_tickets
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can create support tickets
CREATE POLICY "Users can create support tickets"
  ON support_tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Admins can view all support tickets
CREATE POLICY "Admins can view all support tickets"
  ON support_tickets
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Admins can update support tickets
CREATE POLICY "Admins can update support tickets"
  ON support_tickets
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

-- Create function to send system message
CREATE OR REPLACE FUNCTION send_system_message(
  p_recipient_user_id uuid,
  p_message_type text,
  p_subject_en text,
  p_subject_ar text,
  p_body_en text,
  p_body_ar text,
  p_metadata jsonb DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_message_id uuid;
BEGIN
  INSERT INTO system_messages (
    recipient_user_id,
    message_type,
    subject_en,
    subject_ar,
    body_en,
    body_ar,
    metadata
  )
  VALUES (
    p_recipient_user_id,
    p_message_type,
    p_subject_en,
    p_subject_ar,
    p_body_en,
    p_body_ar,
    p_metadata
  )
  RETURNING id INTO v_message_id;
  
  RETURN v_message_id;
END;
$$;

-- Create function to send welcome message
CREATE OR REPLACE FUNCTION send_welcome_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM send_system_message(
    NEW.id,
    'welcome',
    'Welcome to Netbadel!',
    'أهلاً بك في نتبادل!',
    E'Welcome to Netbadel!\n\nWe''re happy to have you with us.\n\nFor your safety, please meet people only in public places and never share sensitive personal information.\n\nWe hope you enjoy safe and successful exchanges!',
    E'مرحبًا بك في نتبادل!\n\nيسعدنا انضمامك إلينا.\n\nلأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.\n\nنتمنى لك تجربة تبادل ناجحة وآمنة!',
    '{}'::jsonb
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger to send welcome message on user creation
DROP TRIGGER IF EXISTS trigger_send_welcome_message ON users;
CREATE TRIGGER trigger_send_welcome_message
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION send_welcome_message();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_system_messages_recipient ON system_messages(recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_system_messages_created_at ON system_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_messages_is_read ON system_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);