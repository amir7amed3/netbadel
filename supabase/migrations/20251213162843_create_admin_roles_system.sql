/*
  # Admin Roles and Permissions System

  ## Overview
  This migration creates a comprehensive admin roles and permissions system to manage different levels of admin access.

  ## New Tables

  ### 1. admin_roles
  Defines available admin roles with their permission sets
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text, unique) - Role name (e.g., 'super_admin', 'moderator', 'content_manager')
  - `display_name` (text) - Human-readable role name
  - `description` (text) - What this role can do
  - `permissions` (jsonb) - Permission flags for different sections
  - `is_system_role` (boolean) - Whether this is a built-in role (cannot be deleted)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. user_admin_roles
  Assigns roles to admin users with optional custom permissions
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to users)
  - `role_id` (uuid, foreign key to admin_roles)
  - `custom_permissions` (jsonb, nullable) - Override specific permissions if needed
  - `granted_by` (uuid, foreign key to users) - Which admin granted this role
  - `granted_at` (timestamptz)
  - `is_active` (boolean) - Whether this role assignment is active
  - `notes` (text, nullable) - Optional notes about why this role was granted

  ## Permission Structure
  Permissions are stored as JSONB with the following keys:
  - `manage_users`: Can view and manage user accounts
  - `manage_listings`: Can approve/reject/delete listings
  - `manage_matches`: Can view and manage matches/exchanges
  - `manage_reports`: Can handle reported items and accounts
  - `manage_trust_ratings`: Can view and manage trust ratings
  - `manage_ads`: Can create and manage advertisements
  - `manage_content`: Can edit How It Works, Terms, Welcome messages
  - `manage_system_messages`: Can create system-wide messages
  - `manage_success_tracking`: Can view success tracking data
  - `manage_branding`: Can change app branding and settings
  - `manage_admins`: Can add/remove admins and assign roles (super admin only)
  - `view_analytics`: Can view all analytics and reports

  ## Security
  - RLS enabled on all tables
  - Only users with `manage_admins` permission can modify admin roles
  - Super admins have all permissions by default
  - Audit trail maintained with `granted_by` field
*/

-- Create admin_roles table
CREATE TABLE IF NOT EXISTS admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  display_name text NOT NULL,
  description text NOT NULL,
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system_role boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_admin_roles table
CREATE TABLE IF NOT EXISTS user_admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES admin_roles(id) ON DELETE CASCADE,
  custom_permissions jsonb,
  granted_by uuid REFERENCES users(id) ON DELETE SET NULL,
  granted_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true,
  notes text,
  UNIQUE(user_id, role_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_user ON user_admin_roles(user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_admin_roles_role ON user_admin_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_name ON admin_roles(name);

-- Enable RLS
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_admin_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admin_roles
-- Anyone can view roles (needed for UI dropdowns)
CREATE POLICY "Anyone can view admin roles"
  ON admin_roles FOR SELECT
  TO authenticated
  USING (true);

-- Only admins with manage_admins permission can insert/update/delete roles
CREATE POLICY "Admins with manage_admins can insert roles"
  ON admin_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

CREATE POLICY "Admins with manage_admins can update roles"
  ON admin_roles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

CREATE POLICY "Admins with manage_admins can delete non-system roles"
  ON admin_roles FOR DELETE
  TO authenticated
  USING (
    is_system_role = false
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

-- RLS Policies for user_admin_roles
-- Admins can view all admin role assignments
CREATE POLICY "Admins can view admin role assignments"
  ON user_admin_roles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
    )
  );

-- Only admins with manage_admins permission can assign roles
CREATE POLICY "Admins with manage_admins can assign roles"
  ON user_admin_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

CREATE POLICY "Admins with manage_admins can update role assignments"
  ON user_admin_roles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

CREATE POLICY "Admins with manage_admins can delete role assignments"
  ON user_admin_roles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_admin = true
      AND (
        EXISTS (
          SELECT 1 FROM user_admin_roles uar
          JOIN admin_roles ar ON ar.id = uar.role_id
          WHERE uar.user_id = auth.uid()
          AND uar.is_active = true
          AND (
            (ar.permissions->>'manage_admins')::boolean = true
            OR (uar.custom_permissions->>'manage_admins')::boolean = true
          )
        )
      )
    )
  );

-- Insert default roles
INSERT INTO admin_roles (name, display_name, description, permissions, is_system_role) VALUES
(
  'super_admin',
  'Super Administrator',
  'Full control over all aspects of the platform including user management, content, settings, and other administrators.',
  '{
    "manage_users": true,
    "manage_listings": true,
    "manage_matches": true,
    "manage_reports": true,
    "manage_trust_ratings": true,
    "manage_ads": true,
    "manage_content": true,
    "manage_system_messages": true,
    "manage_success_tracking": true,
    "manage_branding": true,
    "manage_admins": true,
    "view_analytics": true
  }'::jsonb,
  true
),
(
  'moderator',
  'Moderator',
  'Can manage user content and handle reports, but cannot change system settings or manage other admins.',
  '{
    "manage_users": true,
    "manage_listings": true,
    "manage_matches": true,
    "manage_reports": true,
    "manage_trust_ratings": true,
    "manage_ads": false,
    "manage_content": false,
    "manage_system_messages": false,
    "manage_success_tracking": true,
    "manage_branding": false,
    "manage_admins": false,
    "view_analytics": true
  }'::jsonb,
  true
),
(
  'content_manager',
  'Content Manager',
  'Can manage content, advertisements, and messaging, but cannot manage users or system settings.',
  '{
    "manage_users": false,
    "manage_listings": false,
    "manage_matches": false,
    "manage_reports": false,
    "manage_trust_ratings": false,
    "manage_ads": true,
    "manage_content": true,
    "manage_system_messages": true,
    "manage_success_tracking": false,
    "manage_branding": false,
    "manage_admins": false,
    "view_analytics": false
  }'::jsonb,
  true
),
(
  'analyst',
  'Analyst',
  'Read-only access to analytics, success tracking, and reports. Cannot modify anything.',
  '{
    "manage_users": false,
    "manage_listings": false,
    "manage_matches": false,
    "manage_reports": false,
    "manage_trust_ratings": false,
    "manage_ads": false,
    "manage_content": false,
    "manage_system_messages": false,
    "manage_success_tracking": false,
    "manage_branding": false,
    "manage_admins": false,
    "view_analytics": true
  }'::jsonb,
  true
)
ON CONFLICT (name) DO NOTHING;

-- Create helper function to check admin permissions
CREATE OR REPLACE FUNCTION has_admin_permission(user_id_param uuid, permission_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM user_admin_roles uar
    JOIN admin_roles ar ON ar.id = uar.role_id
    WHERE uar.user_id = user_id_param
    AND uar.is_active = true
    AND (
      (ar.permissions->>permission_key)::boolean = true
      OR (uar.custom_permissions->>permission_key)::boolean = true
    )
  );
END;
$$;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_admin_roles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER admin_roles_updated_at
  BEFORE UPDATE ON admin_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_admin_roles_updated_at();
