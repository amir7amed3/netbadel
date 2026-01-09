/*
  # Create Welcome Message Table

  ## Overview
  This migration creates a table to store customizable welcome messages that are sent to new users.
  This allows admins to edit the welcome message content without code changes.

  ## New Tables
  
  ### `welcome_message`
  Stores the welcome message content in both English and Arabic.
  - `id` (integer, primary key) - Always 1, single row table
  - `subject_en` (text) - English subject line
  - `subject_ar` (text) - Arabic subject line
  - `body_en` (text) - English message body
  - `body_ar` (text) - Arabic message body
  - `is_active` (boolean) - Whether welcome messages are enabled
  - `updated_at` (timestamptz) - Last update timestamp
  - `updated_by` (uuid, foreign key to auth.users) - Admin who last updated

  ## Security
  - Enable RLS on welcome_message table
  - Public read access (anyone can view welcome message)
  - Only admins can update the welcome message
  
  ## Initial Data
  Seeds the table with the current default welcome message
*/

-- Create the welcome_message table
CREATE TABLE IF NOT EXISTS welcome_message (
  id integer PRIMARY KEY DEFAULT 1,
  subject_en text NOT NULL DEFAULT 'Welcome to Netbadel!',
  subject_ar text NOT NULL DEFAULT 'أهلاً بك في نتبادل!',
  body_en text NOT NULL DEFAULT 'Welcome to Netbadel!

We''re happy to have you with us.

For your safety, please meet people only in public places and never share sensitive personal information.

For exchanges involving high-value items or complex arrangements, we strongly recommend consulting a qualified lawyer to draft appropriate contracts and protect your interests.

We hope you enjoy safe and successful exchanges!',
  body_ar text NOT NULL DEFAULT 'مرحبًا بك في نتبادل!

يسعدنا انضمامك إلينا.

لأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.

بالنسبة للمقايضات التي تتضمن أشياء ذات قيمة عالية أو ترتيبات معقدة، نوصي بشدة باستشارة محامٍ مؤهل لصياغة العقود المناسبة وحماية مصالحك.

نتمنى لك تجربة تبادل ناجحة وآمنة!',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id),
  CONSTRAINT single_row CHECK (id = 1)
);

-- Insert the default welcome message
INSERT INTO welcome_message (id, subject_en, subject_ar, body_en, body_ar, is_active)
VALUES (1, 
  'Welcome to Netbadel!',
  'أهلاً بك في نتبادل!',
  'Welcome to Netbadel!

We''re happy to have you with us.

For your safety, please meet people only in public places and never share sensitive personal information.

For exchanges involving high-value items or complex arrangements, we strongly recommend consulting a qualified lawyer to draft appropriate contracts and protect your interests.

We hope you enjoy safe and successful exchanges!',
  'مرحبًا بك في نتبادل!

يسعدنا انضمامك إلينا.

لأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.

بالنسبة للمقايضات التي تتضمن أشياء ذات قيمة عالية أو ترتيبات معقدة، نوصي بشدة باستشارة محامٍ مؤهل لصياغة العقود المناسبة وحماية مصالحك.

نتمنى لك تجربة تبادل ناجحة وآمنة!',
  true
)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE welcome_message ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the welcome message
CREATE POLICY "Anyone can read welcome message"
  ON welcome_message
  FOR SELECT
  USING (true);

-- Only admins can update the welcome message
CREATE POLICY "Only admins can update welcome message"
  ON welcome_message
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