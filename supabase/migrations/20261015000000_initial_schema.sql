-- GlucoWise Initial Schema
-- This migration creates the core tables for user profiles,
-- consent, health assessments, measurements, devices, and preferences.
-- All user-owned tables have Row Level Security (RLS) enabled.

-- ============================================================
-- 1. User Profiles
-- ============================================================
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  date_of_birth date,
  sex_at_birth text check (sex_at_birth in ('female', 'male', 'prefer_not_to_say')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "Users can view their own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

-- ============================================================
-- 2. Consent Records
-- ============================================================
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (consent_type in (
    'essential_processing',
    'health_data_processing',
    'wearable_data_access',
    'research_contribution',
    'professional_sharing'
  )),
  granted boolean not null default false,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  unique (user_id, consent_type)
);

alter table public.consent_records enable row level security;

create policy "Users can view their own consent"
  on public.consent_records for select
  using (auth.uid() = user_id);

create policy "Users can insert their own consent"
  on public.consent_records for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own consent"
  on public.consent_records for update
  using (auth.uid() = user_id);

-- ============================================================
-- 3. Health Assessments
-- ============================================================
create table public.health_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'complete', 'expired')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  model_version text,
  screening_category text, -- NULL until a real prediction service is integrated
  data_completeness text check (data_completeness in ('full', 'partial', 'minimal'))
);

alter table public.health_assessments enable row level security;

create policy "Users can view their own assessments"
  on public.health_assessments for select
  using (auth.uid() = user_id);

create policy "Users can insert their own assessments"
  on public.health_assessments for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own assessments"
  on public.health_assessments for update
  using (auth.uid() = user_id);

-- ============================================================
-- 4. Assessment Answers
-- ============================================================
create table public.assessment_answers (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.health_assessments(id) on delete cascade,
  question_key text not null,
  answer_value text not null,
  source text not null default 'manual' check (source in ('manual', 'imported')),
  recorded_at timestamptz not null default now()
);

alter table public.assessment_answers enable row level security;

create policy "Users can view their own answers"
  on public.assessment_answers for select
  using (
    exists (
      select 1 from public.health_assessments ha
      where ha.id = assessment_answers.assessment_id
        and ha.user_id = auth.uid()
    )
  );

create policy "Users can insert their own answers"
  on public.assessment_answers for insert
  with check (
    exists (
      select 1 from public.health_assessments ha
      where ha.id = assessment_answers.assessment_id
        and ha.user_id = auth.uid()
    )
  );

create policy "Users can update their own answers"
  on public.assessment_answers for update
  using (
    exists (
      select 1 from public.health_assessments ha
      where ha.id = assessment_answers.assessment_id
        and ha.user_id = auth.uid()
    )
  );

-- ============================================================
-- 5. Health Measurements
-- ============================================================
create table public.health_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  measurement_type text not null check (measurement_type in (
    'steps', 'heart_rate', 'sleep', 'weight',
    'blood_glucose', 'hba1c', 'blood_pressure'
  )),
  value numeric not null,
  unit text not null,
  source text not null default 'manual' check (source in (
    'manual', 'apple_health', 'health_connect', 'device'
  )),
  recorded_at timestamptz not null,
  synced_at timestamptz
);

alter table public.health_measurements enable row level security;

create policy "Users can view their own measurements"
  on public.health_measurements for select
  using (auth.uid() = user_id);

create policy "Users can insert their own measurements"
  on public.health_measurements for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own measurements"
  on public.health_measurements for update
  using (auth.uid() = user_id);

create policy "Users can delete their own measurements"
  on public.health_measurements for delete
  using (auth.uid() = user_id);

-- ============================================================
-- 6. Connected Devices
-- ============================================================
create table public.connected_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('apple_health', 'health_connect')),
  device_name text,
  connected_at timestamptz not null default now(),
  last_synced_at timestamptz,
  is_active boolean not null default true,
  permitted_metrics text[] not null default '{}'
);

alter table public.connected_devices enable row level security;

create policy "Users can view their own devices"
  on public.connected_devices for select
  using (auth.uid() = user_id);

create policy "Users can insert their own devices"
  on public.connected_devices for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own devices"
  on public.connected_devices for update
  using (auth.uid() = user_id);

create policy "Users can delete their own devices"
  on public.connected_devices for delete
  using (auth.uid() = user_id);

-- ============================================================
-- 7. Sync Records
-- ============================================================
create table public.sync_records (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.connected_devices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  records_imported integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'complete', 'failed')),
  error_message text
);

alter table public.sync_records enable row level security;

create policy "Users can view their own sync records"
  on public.sync_records for select
  using (auth.uid() = user_id);

create policy "Users can insert their own sync records"
  on public.sync_records for insert
  with check (auth.uid() = user_id);

-- ============================================================
-- 8. User Preferences
-- ============================================================
create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  measurement_unit_system text not null default 'metric' check (measurement_unit_system in ('metric', 'imperial')),
  language text not null default 'en',
  notifications_enabled boolean not null default true,
  health_checkin_reminders boolean not null default true,
  assessment_reminders boolean not null default true,
  sync_issue_alerts boolean not null default true,
  show_lock_screen_details boolean not null default false
);

alter table public.user_preferences enable row level security;

create policy "Users can view their own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert their own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id);

-- ============================================================
-- Indexes for common queries
-- ============================================================
create index idx_health_measurements_user_type
  on public.health_measurements(user_id, measurement_type, recorded_at desc);

create index idx_health_assessments_user
  on public.health_assessments(user_id, started_at desc);

create index idx_assessment_answers_assessment
  on public.assessment_answers(assessment_id);

create index idx_sync_records_device
  on public.sync_records(device_id, started_at desc);

create index idx_connected_devices_user
  on public.connected_devices(user_id);
