/*
  # Fix Welcome Message Trigger Schema Reference

  ## Changes
  - Updates the send_welcome_message() function to explicitly reference the public schema
  - This fixes the "relation 'welcome_message' does not exist" error when creating new users
  
  ## Security
  - Maintains SECURITY DEFINER for proper permission handling
  - Sets explicit search_path to public schema
*/

-- Update the send_welcome_message function with explicit schema reference
CREATE OR REPLACE FUNCTION send_welcome_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_subject_en text;
  v_subject_ar text;
  v_body_en text;
  v_body_ar text;
  v_is_active boolean;
BEGIN
  -- Fetch welcome message from the database with explicit schema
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
  FROM public.welcome_message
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

  -- Send the welcome message with explicit schema
  INSERT INTO public.system_messages (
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