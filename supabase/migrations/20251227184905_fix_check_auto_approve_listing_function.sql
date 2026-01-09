-- Fix check_auto_approve_listing function schema reference
-- This function is called when inserting listings and needs to access app_settings table
-- The function has an empty search_path for security, so we need explicit schema references

CREATE OR REPLACE FUNCTION public.check_auto_approve_listing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  require_approval boolean;
BEGIN
  -- Use explicit schema reference for app_settings
  SELECT setting_value::boolean INTO require_approval
  FROM public.app_settings
  WHERE setting_key = 'require_approval';

  -- If approval is not required or setting doesn't exist, auto-approve the listing
  IF require_approval IS NULL OR require_approval = false THEN
    NEW.approval_status := 'approved';
    NEW.approved_at := now();
  END IF;

  RETURN NEW;
END;
$$;