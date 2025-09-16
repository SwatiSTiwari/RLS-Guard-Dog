/*
  # Classroom Progress Tracker Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `email` (text, unique)
      - `full_name` (text)
      - `role` (enum: student, teacher, head_teacher)
      - `school_id` (uuid, references schools)
      - `created_at` (timestamp)
    - `schools`
      - `id` (uuid, primary key)
      - `name` (text)
      - `address` (text)
      - `created_at` (timestamp)
    - `classrooms`
      - `id` (uuid, primary key)
      - `name` (text)
      - `school_id` (uuid, references schools)
      - `teacher_id` (uuid, references profiles)
      - `created_at` (timestamp)
    - `progress`
      - `id` (uuid, primary key)
      - `student_id` (uuid, references profiles)
      - `classroom_id` (uuid, references classrooms)
      - `subject` (text)
      - `score` (integer, 0-100)
      - `assignment_name` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for role-based access:
      - Students: only see their own progress
      - Teachers: see/edit progress in their classrooms
      - Head teachers: see/edit all progress in their school
    - Create role enum type

  3. Changes
    - Create user role enum
    - Set up foreign key relationships
    - Enable comprehensive RLS policies
*/

-- Create enum for user roles
CREATE TYPE user_role AS ENUM ('student', 'teacher', 'head_teacher');

-- Create schools table
CREATE TABLE IF NOT EXISTS schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  school_id uuid REFERENCES schools(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Create classrooms table
CREATE TABLE IF NOT EXISTS classrooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Create progress table
CREATE TABLE IF NOT EXISTS progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  classroom_id uuid NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  subject text NOT NULL,
  score integer NOT NULL CHECK (score >= 0 AND score <= 100),
  assignment_name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON profiles(school_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_classrooms_school_id ON classrooms(school_id);
CREATE INDEX IF NOT EXISTS idx_classrooms_teacher_id ON classrooms(teacher_id);
CREATE INDEX IF NOT EXISTS idx_progress_student_id ON progress(student_id);
CREATE INDEX IF NOT EXISTS idx_progress_classroom_id ON progress(classroom_id);

-- Enable Row Level Security
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles table
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Head teachers can read profiles in their school"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.role = 'head_teacher'
      AND p.school_id = profiles.school_id
    )
  );

CREATE POLICY "Teachers can read student profiles in their classrooms"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      INNER JOIN profiles p ON p.id = auth.uid()
      WHERE c.teacher_id = auth.uid()
      AND c.school_id = profiles.school_id
      AND profiles.role = 'student'
    )
  );

-- RLS Policies for schools table
CREATE POLICY "Users can read their own school"
  ON schools
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.school_id = schools.id
    )
  );

CREATE POLICY "Head teachers can update their school"
  ON schools
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'head_teacher'
      AND p.school_id = schools.id
    )
  );

-- RLS Policies for classrooms table
CREATE POLICY "Users can read classrooms in their school"
  ON classrooms
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.school_id = classrooms.school_id
    )
  );

CREATE POLICY "Teachers can update their own classrooms"
  ON classrooms
  FOR UPDATE
  TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Head teachers can update classrooms in their school"
  ON classrooms
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'head_teacher'
      AND p.school_id = classrooms.school_id
    )
  );

-- RLS Policies for progress table (Most important for security)
CREATE POLICY "Students can read own progress"
  ON progress
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Teachers can read progress in their classrooms"
  ON progress
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id = progress.classroom_id
      AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Head teachers can read all progress in their school"
  ON progress
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      INNER JOIN profiles p ON p.id = auth.uid()
      WHERE c.id = progress.classroom_id
      AND p.role = 'head_teacher'
      AND p.school_id = c.school_id
    )
  );

CREATE POLICY "Teachers can insert progress for their classroom students"
  ON progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classrooms c
      INNER JOIN profiles p ON p.id = progress.student_id
      WHERE c.id = progress.classroom_id
      AND c.teacher_id = auth.uid()
      AND p.school_id = c.school_id
    )
  );

CREATE POLICY "Teachers can update progress in their classrooms"
  ON progress
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id = progress.classroom_id
      AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Head teachers can insert progress in their school"
  ON progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classrooms c
      INNER JOIN profiles p ON p.id = auth.uid()
      WHERE c.id = progress.classroom_id
      AND p.role = 'head_teacher'
      AND p.school_id = c.school_id
    )
  );

CREATE POLICY "Head teachers can update progress in their school"
  ON progress
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      INNER JOIN profiles p ON p.id = auth.uid()
      WHERE c.id = progress.classroom_id
      AND p.role = 'head_teacher'
      AND p.school_id = c.school_id
    )
  );

-- Function to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on progress table
CREATE TRIGGER update_progress_updated_at
  BEFORE UPDATE ON progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();