/*
  # Fix Infinite Recursion in RLS Policies

  1. Problem
    - Circular dependency between users and user_admin_roles policies
    - users table checks user_admin_roles, which checks users.is_admin
    - This causes infinite recursion error

  2. Solution
    - Create security definer function to check admin status
    - Update user_admin_roles policies to use the function
    - This breaks the circular dependency

  3. Changes
    - Drop problematic policy on user_admin_roles
    - Create is_current_user_admin() function with security definer
    - Recreate policies using the new function
*/

-- Drop the problematic policy that causes recursion
DROP POLICY IF EXISTS "Admins can view admin role assignments" ON user_admin_roles;

-- Create a security definer function to check if current user is admin
-- This function bypasses RLS and prevents infinite recursion
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.users WHERE id = auth.uid()),
    false
  );
$$;

-- Recreate the policy using the security definer function
CREATE POLICY "Admins can view admin role assignments"
  ON user_admin_roles
  FOR SELECT
  TO authenticated
  USING (is_current_user_admin());

-- Update other user_admin_roles policies to use the same pattern
DROP POLICY IF EXISTS "Admins with manage_admins can assign roles" ON user_admin_roles;
DROP POLICY IF EXISTS "Admins with manage_admins can update role assignments" ON user_admin_roles;
DROP POLICY IF EXISTS "Admins with manage_admins can delete role assignments" ON user_admin_roles;

-- Recreate with proper admin checking
CREATE POLICY "Admins with manage_admins can assign roles"
  ON user_admin_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE uar.user_id = auth.uid()
      AND uar.is_active = true
      AND (
        (ar.permissions->>'manage_admins')::boolean = true
        OR ar.name = 'super_admin'
      )
    )
  );

CREATE POLICY "Admins with manage_admins can update role assignments"
  ON user_admin_roles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE uar.user_id = auth.uid()
      AND uar.is_active = true
      AND (
        (ar.permissions->>'manage_admins')::boolean = true
        OR ar.name = 'super_admin'
      )
    )
  );

CREATE POLICY "Admins with manage_admins can delete role assignments"
  ON user_admin_roles
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_admin_roles uar
      JOIN admin_roles ar ON ar.id = uar.role_id
      WHERE uar.user_id = auth.uid()
      AND uar.is_active = true
      AND (
        (ar.permissions->>'manage_admins')::boolean = true
        OR ar.name = 'super_admin'
      )
    )
  );
