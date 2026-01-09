/*
  # Fix user profile trigger for required fields
  
  1. Changes
    - Update handle_new_user function to provide placeholder values for required fields
    - City gets a placeholder that profile-setup will replace
    - Full name gets placeholder from metadata or empty string
    
  2. Notes
    - Users will be redirected to profile-setup to complete these fields
    - This allows signup to complete successfully
*/

-- Update function to handle required fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert into public.users with placeholder values for required fields
  INSERT INTO public.users (id, email, full_name, city, preferred_language)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'city', 'Not Set'),
    COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$;
