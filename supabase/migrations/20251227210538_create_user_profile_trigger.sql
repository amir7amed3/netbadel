/*
  # Create automatic user profile trigger
  
  1. Purpose
    - Automatically create a public.users record when auth.users is created
    - This ensures profile is always ready after signup
    
  2. Changes
    - Create trigger function to handle new user creation
    - Create trigger on auth.users INSERT
    
  3. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only creates profile if one doesn't already exist
*/

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert into public.users only if record doesn't exist
  INSERT INTO public.users (id, email, full_name, preferred_language)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
