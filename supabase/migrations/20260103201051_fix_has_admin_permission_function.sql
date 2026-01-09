/*
  # Fix has_admin_permission Function Schema Issue

  1. Problem
    - The has_admin_permission function cannot find the user_admin_roles table
    - This is causing the Admin Roles Manager to deny access even to users with proper permissions

  2. Solution
    - Recreate the function with explicit schema references
    - Add proper search_path configuration
*/

-- Drop and recreate the function with explicit schema references
DROP FUNCTION IF EXISTS has_admin_permission(uuid, text);

CREATE OR REPLACE FUNCTION has_admin_permission(user_id_param uuid, permission_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_admin_roles uar
    JOIN public.admin_roles ar ON ar.id = uar.role_id
    WHERE uar.user_id = user_id_param
    AND uar.is_active = true
    AND (
      (ar.permissions->>permission_key)::boolean = true
      OR (uar.custom_permissions->>permission_key)::boolean = true
    )
  );
END;
$$;
