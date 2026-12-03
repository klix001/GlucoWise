-- ============================================================
-- GlucoWise Real Wearable & Health App Connectivity Migration
-- Supports Apple Health (HealthKit) and Android Health Connect
-- ============================================================

-- 1. Extend health_measurements table with provenance and idempotent keys
alter table public.health_measurements
  add column if not exists platform text check (platform in ('healthkit', 'healthconnect', 'manual', 'device')),
  add column if not exists external_id text,
  add column if not exists source_app text,
  add column if not exists source_device text,
  add column if not exists original_value numeric,
  add column if not exists original_unit text,
  add column if not exists tz_offset_min integer default 0,
  add column if not exists start_time timestamptz,
  add column if not exists end_time timestamptz,
  add column if not exists metadata jsonb default '{}'::jsonb;

-- Populate start_time and end_time for pre-existing records if null
update public.health_measurements
set start_time = coalesce(start_time, recorded_at),
    end_time = coalesce(end_time, recorded_at)
where start_time is null or end_time is null;

-- Add unique constraint for idempotent batch upserting
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'health_measurements_dedup_unique_idx'
  ) then
    alter table public.health_measurements
      add constraint health_measurements_dedup_unique_idx
      unique (user_id, platform, measurement_type, external_id);
  end if;
end $$;

-- High-performance query index for longitudinal trends & HealthBuddy grounding
create index if not exists idx_health_measurements_user_type_time
  on public.health_measurements (user_id, measurement_type, recorded_at desc);

create index if not exists idx_health_measurements_start_time
  on public.health_measurements (user_id, start_time desc);

-- 2. Extend connected_devices table for sync tokens, anchors, and granted scopes
alter table public.connected_devices
  add column if not exists granted_types text[] not null default '{}',
  add column if not exists last_error text,
  add column if not exists sync_cursor jsonb not null default '{}'::jsonb,
  add column if not exists source_model text;

-- 3. Daily Health Summary Aggregate View
-- Aggregates raw time-series into de-identified clinical summaries
-- (Used by HealthBuddy and dashboard screens without querying raw records)
create or replace view public.daily_health_summary as
select
  user_id,
  (recorded_at at time zone 'UTC')::date as summary_date,
  coalesce(sum(case when measurement_type = 'steps' then value end), 0) as total_steps,
  avg(case when measurement_type in ('heart_rate', 'resting_heart_rate') then value end) as avg_resting_heart_rate,
  coalesce(sum(case when measurement_type = 'sleep' then value end), 0) as total_sleep_minutes,
  avg(case when measurement_type = 'blood_glucose' then value end) as avg_glucose_mg_dl,
  case 
    when count(case when measurement_type = 'blood_glucose' then 1 end) > 0 then
      round(
        (count(case when measurement_type = 'blood_glucose' and value >= 70 and value <= 180 then 1 end)::numeric /
         count(case when measurement_type = 'blood_glucose' then 1 end)::numeric) * 100, 1
      )
    else null
  end as glucose_time_in_range_percent,
  count(distinct measurement_type) as categories_tracked,
  max(synced_at) as last_synced_at
from public.health_measurements
group by user_id, (recorded_at at time zone 'UTC')::date;

-- 4. Right to Erasure / Deletion Function (NDPA 2023 / HIPAA Safe Harbor)
create or replace function public.delete_user_health_data()
returns void
language plpgsql
security definer
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Unauthorized: Must be authenticated to delete data';
  end if;

  -- Delete all health measurements owned by the authenticated user
  delete from public.health_measurements
  where user_id = current_user_id;

  -- Delete all sync records
  delete from public.sync_records
  where user_id = current_user_id;

  -- Reset connected devices sync state
  update public.connected_devices
  set sync_cursor = '{}'::jsonb,
      last_synced_at = null,
      last_error = null
  where user_id = current_user_id;
end;
$$;

