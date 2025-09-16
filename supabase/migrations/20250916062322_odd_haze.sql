/*
  # Sample Data for Testing

  1. Sample Schools
  2. Sample Users (Head Teacher, Teachers, Students)
  3. Sample Classrooms
  4. Sample Progress Records

  Note: This is for development/testing only
*/

-- Insert sample school
INSERT INTO schools (id, name, address) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'Green Valley Elementary', '123 Education Street, Learning City'),
  ('550e8400-e29b-41d4-a716-446655440001', 'Sunrise High School', '456 Knowledge Avenue, Study Town');

-- Note: Profiles will be created automatically when users sign up
-- This is just for reference of the data structure

-- Sample classrooms (will be inserted after users are created)
INSERT INTO classrooms (id, name, school_id) VALUES
  ('660e8400-e29b-41d4-a716-446655440000', 'Math 101', '550e8400-e29b-41d4-a716-446655440000'),
  ('660e8400-e29b-41d4-a716-446655440001', 'English 101', '550e8400-e29b-41d4-a716-446655440000'),
  ('660e8400-e29b-41d4-a716-446655440002', 'Science 201', '550e8400-e29b-41d4-a716-446655440001');