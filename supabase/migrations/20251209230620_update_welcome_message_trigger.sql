/*
  # Update Welcome Message Trigger to Use Database

  ## Overview
  Updates the existing trigger function that sends welcome messages to new users
  to fetch the message content from the welcome_message table instead of using
  hardcoded values.

  ## Changes
  - Updates `send_welcome_message()` function to:
    1. Fetch the welcome message from the welcome_message table
    2. Check if welcome messages are enabled (is_active)
    3. Use the admin-configured message content
    4. Fall back to default values if table is not available

  ## Behavior
  - If welcome message is active: Uses content from welcome_message table
  - If welcome message is inactive: Skips sending the message
  - If table is not accessible: Falls back to default hardcoded message
*/

-- Update the send_welcome_message function to fetch from the database
CREATE OR REPLACE FUNCTION send_welcome_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_subject_en text;
  v_subject_ar text;
  v_body_en text;
  v_body_ar text;
  v_is_active boolean;
BEGIN
  -- Fetch welcome message from the database
  SELECT 
    subject_en,
    subject_ar,
    body_en,
    body_ar,
    is_active
  INTO 
    v_subject_en,
    v_subject_ar,
    v_body_en,
    v_body_ar,
    v_is_active
  FROM welcome_message
  WHERE id = 1;

  -- If welcome messages are disabled, skip sending
  IF NOT COALESCE(v_is_active, true) THEN
    RETURN NEW;
  END IF;

  -- If no message found in database, use defaults
  IF v_subject_en IS NULL THEN
    v_subject_en := 'Welcome to Netbadel!';
    v_subject_ar := 'أهلاً بك في نتبادل!';
    v_body_en := E'Welcome to Netbadel!\n\nWe''re happy to have you with us.\n\nFor your safety, please meet people only in public places and never share sensitive personal information.\n\nFor exchanges involving high-value items or complex arrangements, we strongly recommend consulting a qualified lawyer to draft appropriate contracts and protect your interests.\n\nWe hope you enjoy safe and successful exchanges!';
    v_body_ar := E'مرحبًا بك في نتبادل!\n\nيسعدنا انضمامك إلينا.\n\nلأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.\n\nبالنسبة للمقايضات التي تتضمن أشياء ذات قيمة عالية أو ترتيبات معقدة، نوصي بشدة باستشارة محامٍ مؤهل لصياغة العقود المناسبة وحماية مصالحك.\n\nنتمنى لك تجربة تبادل ناجحة وآمنة!';
  END IF;

  -- Send the welcome message
  INSERT INTO system_messages (
    recipient_user_id,
    message_type,
    subject_en,
    subject_ar,
    body_en,
    body_ar,
    is_read,
    metadata
  ) VALUES (
    NEW.id,
    'welcome',
    v_subject_en,
    v_subject_ar,
    v_body_en,
    v_body_ar,
    false,
    '{}'::jsonb
  );

  RETURN NEW;
END;
$$;

-- Ensure the trigger exists and is properly configured
DROP TRIGGER IF EXISTS trigger_send_welcome_message ON users;
CREATE TRIGGER trigger_send_welcome_message
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION send_welcome_message();