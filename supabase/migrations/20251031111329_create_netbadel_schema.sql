/*
  # Netbadel Database Schema

  ## Overview
  Complete database schema for Netbadel - an asset exchange matching platform

  ## Tables Created
  
  ### 1. users
  Extended user profiles with location and preferences
  - id (uuid, primary key) - references auth.users
  - full_name (text) - user's full name
  - email (text) - user email
  - phone (text) - optional phone number
  - city (text) - user's city/governorate
  - profile_image_url (text) - profile picture URL
  - preferred_language (text) - 'en' or 'ar', default 'en'
  - created_at (timestamptz) - account creation timestamp
  - updated_at (timestamptz) - last update timestamp

  ### 2. listings
  User listings for asset exchanges
  - id (uuid, primary key)
  - user_id (uuid, foreign key to users)
  - offered_category (text) - category of offered item
  - offered_title (text) - title of offered item
  - offered_description (text) - detailed description
  - offered_photos (text[]) - array of image URLs
  - offered_location (text) - location of offered item
  - offered_value (numeric) - estimated value
  - desired_category (text) - category of desired item
  - desired_description (text) - what user is seeking
  - desired_value (numeric) - estimated desired value
  - is_active (boolean) - whether listing is active
  - expires_at (timestamptz) - expiry date (60 days from creation)
  - created_at (timestamptz)
  - updated_at (timestamptz)

  ### 3. netbadel_requests
  Tracks when users express interest in each other's listings
  - id (uuid, primary key)
  - from_user_id (uuid) - user making the request
  - to_user_id (uuid) - user receiving the request
  - from_listing_id (uuid) - requester's listing
  - to_listing_id (uuid) - target listing
  - created_at (timestamptz)

  ### 4. matches
  Created when two users mutually express interest
  - id (uuid, primary key)
  - user1_id (uuid)
  - user2_id (uuid)
  - listing1_id (uuid)
  - listing2_id (uuid)
  - matched_at (timestamptz)

  ### 5. messages
  Chat messages between matched users
  - id (uuid, primary key)
  - match_id (uuid, foreign key to matches)
  - sender_id (uuid, foreign key to users)
  - content (text) - message text
  - image_url (text) - optional image attachment
  - created_at (timestamptz)

  ### 6. notifications
  User notifications for matches and requests
  - id (uuid, primary key)
  - user_id (uuid, foreign key to users)
  - type (text) - 'netbadel_request' | 'match' | 'message'
  - title (text)
  - message (text)
  - link_url (text) - where to navigate on click
  - is_read (boolean)
  - created_at (timestamptz)

  ## Security
  - RLS enabled on all tables
  - Users can only read/write their own data
  - Public read access for listings (with user details)
  - Match-based access for messages

  ## Indexes
  - Created for common query patterns
  - Optimized for filtering by category, city, and active status
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  city text NOT NULL,
  profile_image_url text,
  preferred_language text DEFAULT 'en' CHECK (preferred_language IN ('en', 'ar')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Listings table
CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offered_category text NOT NULL,
  offered_title text NOT NULL,
  offered_description text NOT NULL,
  offered_photos text[] DEFAULT '{}',
  offered_location text NOT NULL,
  offered_value numeric,
  desired_category text NOT NULL,
  desired_description text NOT NULL,
  desired_value numeric,
  is_active boolean DEFAULT true,
  expires_at timestamptz DEFAULT (now() + interval '60 days'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Netbadel requests table
CREATE TABLE IF NOT EXISTS netbadel_requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  to_listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(from_user_id, to_listing_id, from_listing_id)
);

-- Matches table
CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user2_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing1_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  listing2_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  matched_at timestamptz DEFAULT now()
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text,
  image_url text,
  created_at timestamptz DEFAULT now()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('netbadel_request', 'match', 'message')),
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_listings_user_id ON listings(user_id);
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(offered_category);
CREATE INDEX IF NOT EXISTS idx_listings_active ON listings(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_netbadel_requests_users ON netbadel_requests(from_user_id, to_user_id);
CREATE INDEX IF NOT EXISTS idx_matches_users ON matches(user1_id, user2_id);
CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE netbadel_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- RLS Policies for listings table
CREATE POLICY "Anyone can view active listings"
  ON listings FOR SELECT
  TO authenticated
  USING (is_active = true OR user_id = auth.uid());

CREATE POLICY "Users can insert own listings"
  ON listings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own listings"
  ON listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own listings"
  ON listings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for netbadel_requests table
CREATE POLICY "Users can view requests they sent or received"
  ON netbadel_requests FOR SELECT
  TO authenticated
  USING (from_user_id = auth.uid() OR to_user_id = auth.uid());

CREATE POLICY "Users can create requests"
  ON netbadel_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = from_user_id);

CREATE POLICY "Users can delete own requests"
  ON netbadel_requests FOR DELETE
  TO authenticated
  USING (auth.uid() = from_user_id);

-- RLS Policies for matches table
CREATE POLICY "Users can view their matches"
  ON matches FOR SELECT
  TO authenticated
  USING (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "System can create matches"
  ON matches FOR INSERT
  TO authenticated
  WITH CHECK (user1_id = auth.uid() OR user2_id = auth.uid());

-- RLS Policies for messages table
CREATE POLICY "Users can view messages in their matches"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM matches
      WHERE matches.id = messages.match_id
      AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their matches"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM matches
      WHERE matches.id = match_id
      AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
    )
  );

-- RLS Policies for notifications table
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Function to automatically create match when mutual interest exists
CREATE OR REPLACE FUNCTION check_and_create_match()
RETURNS TRIGGER AS $$
DECLARE
  mutual_request_exists boolean;
  new_match_id uuid;
BEGIN
  -- Check if the reverse request exists
  SELECT EXISTS (
    SELECT 1 FROM netbadel_requests
    WHERE from_user_id = NEW.to_user_id
    AND to_user_id = NEW.from_user_id
    AND from_listing_id = NEW.to_listing_id
    AND to_listing_id = NEW.from_listing_id
  ) INTO mutual_request_exists;

  -- If mutual request exists, create a match
  IF mutual_request_exists THEN
    INSERT INTO matches (user1_id, user2_id, listing1_id, listing2_id)
    VALUES (NEW.from_user_id, NEW.to_user_id, NEW.from_listing_id, NEW.to_listing_id)
    RETURNING id INTO new_match_id;

    -- Create notifications for both users
    INSERT INTO notifications (user_id, type, title, message, link_url)
    VALUES 
      (NEW.from_user_id, 'match', 'It''s a Match!', 'You have a new match. Start chatting now!', '/matches/' || new_match_id),
      (NEW.to_user_id, 'match', 'It''s a Match!', 'You have a new match. Start chatting now!', '/matches/' || new_match_id);
  ELSE
    -- Create notification for the recipient about the request
    INSERT INTO notifications (user_id, type, title, message, link_url)
    VALUES (NEW.to_user_id, 'netbadel_request', 'New Netbadel Request', 'Someone is interested in your listing!', '/listings/' || NEW.to_listing_id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to check for matches when a new request is created
CREATE TRIGGER on_netbadel_request_created
  AFTER INSERT ON netbadel_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_and_create_match();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_listings_updated_at
  BEFORE UPDATE ON listings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();