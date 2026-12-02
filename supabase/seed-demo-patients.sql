-- Synthetic demo records only. Run this in the Supabase SQL Editor.
-- This does not change or bypass the table's Row Level Security policies.
INSERT INTO public.patients (id, name, age, gender, phone, blood_group)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'DEMO ONLY - Sample Patient Alpha', 42, 'Female', '0000000001', 'O+'),
  ('00000000-0000-4000-8000-000000000002', 'DEMO ONLY - Sample Patient Beta', 35, 'Male', '0000000002', 'A+'),
  ('00000000-0000-4000-8000-000000000003', 'DEMO ONLY - Sample Patient Gamma', 58, 'Other', '0000000003', 'B-')
ON CONFLICT (id) DO NOTHING
RETURNING id, name;
