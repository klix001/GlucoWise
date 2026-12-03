-- GlucoWise Development Seed Data
-- SYNTHETIC DATA ONLY — Not real user health information.
-- This seed file creates a test user and sample data for development.

-- Note: In local Supabase dev, you can create a test user via the Auth UI
-- at http://localhost:54323 (Supabase Studio).
-- The seed data below assumes a test user already exists in auth.users.
-- When running locally, create a user first, then update the UUID below.

-- Placeholder UUID for the development test user.
-- Replace with the actual UUID from your local auth.users table.
do $$
declare
  test_user_id uuid := '00000000-0000-0000-0000-000000000001';
begin
  -- Ensure test user exists in auth.users for local development
  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000',
    test_user_id,
    'authenticated',
    'authenticated',
    'alex.morgan@example.com',
    '$2a$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ012',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Alex Morgan"}',
    now(),
    now(),
    '',
    ''
  ) on conflict (id) do nothing;

  -- Only seed if profile doesn't exist (idempotent)
  if not exists (select 1 from public.user_profiles where id = test_user_id) then

    -- 1. User Profile (SYNTHETIC)
    insert into public.user_profiles (id, email, display_name, date_of_birth, sex_at_birth)
    values (test_user_id, 'alex.morgan@example.com', 'Alex Morgan', '1983-04-15', 'female');

    -- 2. Consent Records
    insert into public.consent_records (user_id, consent_type, granted) values
      (test_user_id, 'essential_processing', true),
      (test_user_id, 'health_data_processing', true),
      (test_user_id, 'wearable_data_access', true),
      (test_user_id, 'research_contribution', false),
      (test_user_id, 'professional_sharing', false);

    -- 3. Health Assessments (SYNTHETIC — screening_category is a placeholder label)
    insert into public.health_assessments (user_id, status, started_at, completed_at, model_version, screening_category, data_completeness) values
      (test_user_id, 'complete', now() - interval '6 months', now() - interval '6 months' + interval '10 minutes', 'screening-v0.9', 'elevated_estimated_risk', 'full'),
      (test_user_id, 'complete', now() - interval '7 days', now() - interval '7 days' + interval '8 minutes', 'screening-v1.0', 'lower_estimated_risk', 'partial');

    -- 4. Health Measurements (SYNTHETIC)
    insert into public.health_measurements (user_id, measurement_type, value, unit, source, recorded_at) values
      (test_user_id, 'steps', 6842, 'steps', 'apple_health', now()),
      (test_user_id, 'heart_rate', 68, 'bpm', 'apple_health', now()),
      (test_user_id, 'sleep', 444, 'minutes', 'apple_health', now() - interval '8 hours'),
      (test_user_id, 'weight', 74.2, 'kg', 'manual', now() - interval '16 days');

    -- 5. Connected Device
    insert into public.connected_devices (user_id, provider, device_name, is_active, permitted_metrics, last_synced_at)
    values (test_user_id, 'apple_health', 'Alex''s iPhone', true, '{steps,heart_rate,sleep,weight}', now() - interval '8 minutes');

    -- 6. User Preferences
    insert into public.user_preferences (user_id) values (test_user_id);

    raise notice 'Seed data inserted for test user %', test_user_id;
  else
    raise notice 'Seed data already exists for user %, skipping', test_user_id;
  end if;
end $$;
