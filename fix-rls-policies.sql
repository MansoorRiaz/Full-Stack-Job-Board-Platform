-- Fix RLS policies to allow user registration
-- Drop existing policies first
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;

-- Create a new policy that allows user registration
-- This policy allows inserts when the user is authenticated and the ID matches
CREATE POLICY "Allow user registration" ON users
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND 
    auth.uid() = id
  );

-- Also ensure users can view their own profile after registration
DROP POLICY IF EXISTS "Users can view their own profile" ON users;

CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid() = id);

-- Allow users to update their own profile
DROP POLICY IF EXISTS "Users can update their own profile" ON users;

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
