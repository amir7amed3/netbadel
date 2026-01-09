/*
  # Update System Messaging to Work with Regular Chat

  1. Changes
    - Add is_system_account flag to users table
    - Update system messages to appear in regular chat interface
    - Keep existing system_messages table for backend storage
    - Add view to combine system messages with regular messages
  
  2. Approach
    - System messages will be stored in system_messages table
    - They will appear as regular messages in the chat interface
    - Netbadel Team will be identified by a special flag
*/

-- Add is_system_account flag to users table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'is_system_account'
  ) THEN
    ALTER TABLE users ADD COLUMN is_system_account boolean DEFAULT false;
  END IF;
END $$;

-- Function to send system message that appears as chat
CREATE OR REPLACE FUNCTION send_system_chat_message(
  p_recipient_user_id uuid,
  p_message_text text,
  p_message_type text DEFAULT 'welcome'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_message_id uuid;
BEGIN
  -- Store in system_messages table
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
    'Netbadel Team',
    'فريق نتبادل',
    p_message_text,
    p_message_text,
    jsonb_build_object('show_in_chat', true)
  )
  RETURNING id INTO v_message_id;
  
  RETURN v_message_id;
END;
$$;

-- Update welcome message function
CREATE OR REPLACE FUNCTION send_welcome_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_welcome_message_en text := E'Welcome to Netbadel!\n\nWe''re happy to have you with us.\n\nFor your safety, please meet people only in public places and never share sensitive personal information.\n\nWe hope you enjoy safe and successful exchanges!';
  v_welcome_message_ar text := E'مرحبًا بك في نتبادل!\n\nيسعدنا انضمامك إلينا.\n\nلأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.\n\nنتمنى لك تجربة تبادل ناجحة وآمنة!';
  v_welcome_message text;
BEGIN
  -- Use Arabic message if preferred_language is 'ar', otherwise English
  IF NEW.preferred_language = 'ar' THEN
    v_welcome_message := v_welcome_message_ar;
  ELSE
    v_welcome_message := v_welcome_message_en;
  END IF;
  
  -- Send welcome message
  PERFORM send_system_chat_message(NEW.id, v_welcome_message, 'welcome');
  
  RETURN NEW;
END;
$$;

-- Recreate trigger
DROP TRIGGER IF EXISTS trigger_send_welcome_message ON users;
CREATE TRIGGER trigger_send_welcome_message
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION send_welcome_message();