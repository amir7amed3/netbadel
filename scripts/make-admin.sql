/*
  # Make User Admin Script

  This script promotes a user to admin status.
  Replace 'user@example.com' with the actual email address.
*/

-- Option 1: Make a specific user admin by email
UPDATE users
SET is_admin = true
WHERE email = 'admin@netbadel.com';

-- Option 2: Make a specific user admin by ID
-- UPDATE users
-- SET is_admin = true
-- WHERE id = 'user-uuid-here';

-- Verify the change
SELECT id, email, full_name, is_admin
FROM users
WHERE is_admin = true;
