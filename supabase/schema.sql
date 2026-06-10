-- Driver Recruitment CRM
-- Supabase/PostgreSQL base schema
-- Run this file in a new Supabase project from the SQL Editor.

begin;

create extension if not exists pgcrypto;
create extension if not exists citext;

-- Enums
do $$ begin
  create type public.user_role as enum ('CANDIDATE', 'FLEET_SUPERVISOR', 'ADMIN');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.record_status as enum ('active', 'inactive');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.user_status as enum ('pending', 'active', 'inactive', 'blocked');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.candidate_status as enum (
    'nuevo',
    'perfil_incompleto',
    'documentos_enviados',
    'en_revision',
    'observado',
    'aprobado',
    'rechazado',
    'bloqueado',
    'activado'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.document_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.internal_request_status as enum (
    'pending',
    'in_review',
    'approved',
    'rejected',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.internal_request_type as enum (
    'city_change',
    'fleet_change',
    'unblock',
    'special_review'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.email_notification_status as enum (
    'pending',
    'processing',
    'sent',
    'failed'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.candidate_notification_type as enum (
    'status_changed',
    'document_observation',
    'document_resubmitted'
  );
exception when duplicate_object then null;
end $$;

-- Timestamp helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Tables
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email citext not null,
  phone text,
  role public.user_role not null default 'CANDIDATE',
  full_name text not null,
  status public.user_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_email_not_blank check (length(trim(email::text)) > 3),
  constraint users_full_name_not_blank check (length(trim(full_name)) > 1),
  constraint users_phone_not_blank check (phone is null or length(trim(phone)) > 0)
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  name citext not null,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cities_name_not_blank check (length(trim(name::text)) > 1)
);

create table if not exists public.fleets (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on update cascade on delete restrict,
  name citext not null,
  supervisor_id uuid references public.users(id) on update cascade on delete set null,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fleets_name_not_blank check (length(trim(name::text)) > 1)
);

create table if not exists public.fleet_cities (
  fleet_id uuid not null references public.fleets(id) on update cascade on delete cascade,
  city_id uuid not null references public.cities(id) on update cascade on delete restrict,
  created_at timestamptz not null default now(),
  primary key (fleet_id, city_id)
);

insert into public.fleet_cities (fleet_id, city_id)
select id, city_id from public.fleets
on conflict (fleet_id, city_id) do nothing;

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on update cascade on delete cascade,
  city_id uuid not null references public.cities(id) on update cascade on delete restrict,
  fleet_id uuid not null references public.fleets(id) on update cascade on delete restrict,
  full_name text not null,
  dni text not null,
  phone text not null,
  email citext,
  license_number text not null,
  vehicle_plate text not null,
  vehicle_type text not null,
  current_status public.candidate_status not null default 'nuevo',
  previous_fleet_id uuid references public.fleets(id) on update cascade on delete set null,
  previous_fleet_exit_date date,
  can_change_fleet boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidates_full_name_not_blank check (length(trim(full_name)) > 1),
  constraint candidates_dni_not_blank check (length(trim(dni)) > 0),
  constraint candidates_phone_not_blank check (length(trim(phone)) > 0),
  constraint candidates_email_not_blank check (email is null or length(trim(email::text)) > 3),
  constraint candidates_license_not_blank check (length(trim(license_number)) > 0),
  constraint candidates_plate_not_blank check (length(trim(vehicle_plate)) > 0),
  constraint candidates_vehicle_type_not_blank check (length(trim(vehicle_type)) > 0),
  constraint candidates_previous_fleet_date_consistency check (
    (previous_fleet_id is null and previous_fleet_exit_date is null)
    or previous_fleet_id is not null
  ),
  constraint candidates_previous_fleet_differs check (
    previous_fleet_id is null or previous_fleet_id <> fleet_id
  )
);

create table if not exists public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on update cascade on delete cascade,
  document_type text not null,
  file_url text not null,
  status public.document_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.users(id) on update cascade on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_documents_type_not_blank check (length(trim(document_type)) > 0),
  constraint candidate_documents_url_not_blank check (length(trim(file_url)) > 0),
  constraint candidate_documents_review_consistency check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null and rejection_reason is null)
    or
    (status = 'approved' and reviewed_by is not null and reviewed_at is not null and rejection_reason is null)
    or
    (status = 'rejected' and reviewed_by is not null and reviewed_at is not null and length(trim(rejection_reason)) > 0)
  )
);

create table if not exists public.internal_requests (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on update cascade on delete cascade,
  requested_by uuid not null references public.users(id) on update cascade on delete restrict,
  request_type public.internal_request_type not null,
  current_status public.internal_request_status not null default 'pending',
  description text not null,
  target_city_id uuid references public.cities(id) on update cascade on delete restrict,
  target_fleet_id uuid references public.fleets(id) on update cascade on delete restrict,
  admin_response text,
  resolved_by uuid references public.users(id) on update cascade on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internal_requests_description_not_blank check (length(trim(description)) > 0),
  constraint internal_requests_resolution_consistency check (
    (current_status in ('pending', 'in_review', 'cancelled') and resolved_by is null and resolved_at is null)
    or
    (current_status in ('approved', 'rejected') and resolved_by is not null and resolved_at is not null)
  ),
  constraint internal_requests_response_consistency check (
    current_status not in ('approved', 'rejected')
    or (admin_response is not null and length(trim(admin_response)) > 0)
  )
);

alter table public.internal_requests
  add column if not exists target_city_id uuid references public.cities(id) on update cascade on delete restrict;
alter table public.internal_requests
  add column if not exists target_fleet_id uuid references public.fleets(id) on update cascade on delete restrict;

do $$ begin
  alter table public.internal_requests
    add constraint internal_requests_target_consistency check (
      (request_type = 'city_change' and target_city_id is not null and target_fleet_id is not null)
      or (request_type = 'fleet_change' and target_city_id is null and target_fleet_id is not null)
      or (request_type in ('unblock', 'special_review') and target_city_id is null and target_fleet_id is null)
    );
exception when duplicate_object then null;
end $$;

create table if not exists public.candidate_status_history (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on update cascade on delete cascade,
  previous_status public.candidate_status,
  new_status public.candidate_status not null,
  changed_by uuid references public.users(id) on update cascade on delete set null,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_status_history_status_changed check (
    previous_status is null or previous_status <> new_status
  )
);

create table if not exists public.candidate_email_notifications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on update cascade on delete cascade,
  recipient_email citext not null,
  notification_type public.candidate_notification_type not null,
  event_key text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  status public.email_notification_status not null default 'pending',
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_email_notifications_email_not_blank
    check (length(trim(recipient_email::text)) > 3),
  constraint candidate_email_notifications_event_not_blank
    check (length(trim(event_key)) > 0),
  constraint candidate_email_notifications_subject_not_blank
    check (length(trim(subject)) > 0),
  constraint candidate_email_notifications_payload_object
    check (jsonb_typeof(payload) = 'object'),
  constraint candidate_email_notifications_attempts_valid
    check (attempts between 0 and 5),
  constraint candidate_email_notifications_delivery_consistency check (
    (status = 'sent' and sent_at is not null and provider_message_id is not null)
    or (status <> 'sent' and sent_at is null)
  )
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on update cascade on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint audit_logs_action_not_blank check (length(trim(action)) > 0),
  constraint audit_logs_entity_type_not_blank check (length(trim(entity_type)) > 0),
  constraint audit_logs_metadata_object check (jsonb_typeof(metadata) = 'object')
);

-- Uniqueness and lookup indexes
create unique index if not exists users_email_unique on public.users (email);
create unique index if not exists users_phone_unique
  on public.users (regexp_replace(phone, '\s+', '', 'g'))
  where phone is not null;

create unique index if not exists cities_name_unique on public.cities (name);
create index if not exists cities_status_idx on public.cities (status);

create unique index if not exists fleets_city_name_unique on public.fleets (city_id, name);
create index if not exists fleets_city_id_idx on public.fleets (city_id);
create index if not exists fleets_supervisor_id_idx on public.fleets (supervisor_id);
create index if not exists fleets_status_idx on public.fleets (status);
create index if not exists fleet_cities_city_id_idx on public.fleet_cities (city_id);

create unique index if not exists candidates_user_id_unique on public.candidates (user_id);
create unique index if not exists candidates_dni_unique
  on public.candidates (upper(regexp_replace(dni, '\s+', '', 'g')));
create unique index if not exists candidates_phone_unique
  on public.candidates (regexp_replace(phone, '\s+', '', 'g'));
create unique index if not exists candidates_license_number_unique
  on public.candidates (upper(regexp_replace(license_number, '\s+', '', 'g')));
create unique index if not exists candidates_vehicle_plate_unique
  on public.candidates (upper(regexp_replace(vehicle_plate, '[^[:alnum:]]', '', 'g')));
create index if not exists candidates_city_id_idx on public.candidates (city_id);
create index if not exists candidates_fleet_id_idx on public.candidates (fleet_id);
create index if not exists candidates_current_status_idx on public.candidates (current_status);
create index if not exists candidates_created_at_idx on public.candidates (created_at desc);
create index if not exists candidates_fleet_status_created_idx
  on public.candidates (fleet_id, current_status, created_at desc);

create unique index if not exists candidate_documents_candidate_type_unique
  on public.candidate_documents (candidate_id, document_type);
create index if not exists candidate_documents_candidate_id_idx
  on public.candidate_documents (candidate_id);
create index if not exists candidate_documents_status_idx
  on public.candidate_documents (status);

create index if not exists internal_requests_candidate_id_idx
  on public.internal_requests (candidate_id);
create index if not exists internal_requests_requested_by_idx
  on public.internal_requests (requested_by);
create index if not exists internal_requests_status_created_idx
  on public.internal_requests (current_status, created_at desc);
create index if not exists internal_requests_target_city_idx
  on public.internal_requests (target_city_id)
  where target_city_id is not null;
create index if not exists internal_requests_target_fleet_idx
  on public.internal_requests (target_fleet_id)
  where target_fleet_id is not null;
create unique index if not exists internal_requests_open_type_unique
  on public.internal_requests (candidate_id, request_type)
  where current_status in ('pending', 'in_review');

create index if not exists candidate_status_history_candidate_created_idx
  on public.candidate_status_history (candidate_id, created_at desc);
create index if not exists candidate_status_history_changed_by_idx
  on public.candidate_status_history (changed_by);

create unique index if not exists candidate_email_notifications_event_key_unique
  on public.candidate_email_notifications (event_key);
create index if not exists candidate_email_notifications_delivery_idx
  on public.candidate_email_notifications (status, available_at, created_at)
  where status in ('pending', 'processing');
create index if not exists candidate_email_notifications_candidate_idx
  on public.candidate_email_notifications (candidate_id, created_at desc);

create index if not exists audit_logs_user_id_idx on public.audit_logs (user_id);
create index if not exists audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_metadata_gin_idx on public.audit_logs using gin (metadata);

-- updated_at triggers
drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists cities_set_updated_at on public.cities;
create trigger cities_set_updated_at
before update on public.cities
for each row execute function public.set_updated_at();

drop trigger if exists fleets_set_updated_at on public.fleets;
create trigger fleets_set_updated_at
before update on public.fleets
for each row execute function public.set_updated_at();

drop trigger if exists candidates_set_updated_at on public.candidates;
create trigger candidates_set_updated_at
before update on public.candidates
for each row execute function public.set_updated_at();

drop trigger if exists candidate_documents_set_updated_at on public.candidate_documents;
create trigger candidate_documents_set_updated_at
before update on public.candidate_documents
for each row execute function public.set_updated_at();

drop trigger if exists internal_requests_set_updated_at on public.internal_requests;
create trigger internal_requests_set_updated_at
before update on public.internal_requests
for each row execute function public.set_updated_at();

drop trigger if exists candidate_status_history_set_updated_at on public.candidate_status_history;
create trigger candidate_status_history_set_updated_at
before update on public.candidate_status_history
for each row execute function public.set_updated_at();

drop trigger if exists candidate_email_notifications_set_updated_at
  on public.candidate_email_notifications;
create trigger candidate_email_notifications_set_updated_at
before update on public.candidate_email_notifications
for each row execute function public.set_updated_at();

drop trigger if exists audit_logs_set_updated_at on public.audit_logs;
create trigger audit_logs_set_updated_at
before update on public.audit_logs
for each row execute function public.set_updated_at();

-- RLS helper functions. SECURITY DEFINER avoids recursive policy evaluation.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.users
  where id = (select auth.uid())
    and (
      status = 'active'
      or (role = 'CANDIDATE' and status = 'pending')
    );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'ADMIN', false);
$$;

create or replace function public.supervises_fleet(target_fleet_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.fleets
    where id = target_fleet_id
      and supervisor_id = (select auth.uid())
      and public.current_user_role() = 'FLEET_SUPERVISOR'
  );
$$;

create or replace function public.can_access_candidate(target_candidate_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.candidates
    where id = target_candidate_id
      and (
        (
          user_id = (select auth.uid())
          and public.current_user_role() = 'CANDIDATE'
        )
        or public.supervises_fleet(fleet_id)
        or public.is_admin()
      )
  );
$$;

revoke all on function public.current_user_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.supervises_fleet(uuid) from public;
revoke all on function public.can_access_candidate(uuid) from public;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.supervises_fleet(uuid) to authenticated;
grant execute on function public.can_access_candidate(uuid) to authenticated;

-- Prevent self-service privilege escalation.
create or replace function public.protect_user_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and new.email is distinct from old.email then
    raise exception 'Email must be changed through Supabase Auth';
  end if;

  if (select auth.uid()) = old.id and not public.is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Role and status cannot be changed by the profile owner';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists users_protect_sensitive_fields on public.users;
create trigger users_protect_sensitive_fields
before update on public.users
for each row execute function public.protect_user_sensitive_fields();

-- Keep the public profile identity aligned with auth.users.
create or replace function public.validate_user_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from auth.users
    where id = new.id
      and lower(email) = lower(new.email::text)
  ) then
    raise exception 'Public user id and email must match auth.users';
  end if;
  return new;
end;
$$;

drop trigger if exists users_validate_identity on public.users;
create trigger users_validate_identity
before insert or update of id, email on public.users
for each row execute function public.validate_user_identity();

-- Candidates may edit profile data in editable stages, but never workflow fields.
create or replace function public.protect_candidate_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.user_id and not public.is_admin() then
    if old.current_status in ('aprobado', 'rechazado', 'bloqueado', 'activado') then
      raise exception 'Candidate profile is no longer editable';
    end if;

    if new.user_id is distinct from old.user_id
      or new.city_id is distinct from old.city_id
      or new.fleet_id is distinct from old.fleet_id
      or new.current_status is distinct from old.current_status
      or new.previous_fleet_id is distinct from old.previous_fleet_id
      or new.previous_fleet_exit_date is distinct from old.previous_fleet_exit_date
      or new.can_change_fleet is distinct from old.can_change_fleet then
      raise exception 'Workflow fields cannot be changed by the candidate';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists candidates_protect_sensitive_fields on public.candidates;
create trigger candidates_protect_sensitive_fields
before update on public.candidates
for each row execute function public.protect_candidate_sensitive_fields();

-- Ensure the assigned supervisor has the expected role.
create or replace function public.validate_fleet_supervisor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.supervisor_id is not null and not exists (
    select 1
    from public.users
    where id = new.supervisor_id
      and role = 'FLEET_SUPERVISOR'
      and status = 'active'
  ) then
    raise exception 'Fleet supervisor must be an active FLEET_SUPERVISOR';
  end if;
  return new;
end;
$$;

drop trigger if exists fleets_validate_supervisor on public.fleets;
create trigger fleets_validate_supervisor
before insert or update of supervisor_id on public.fleets
for each row execute function public.validate_fleet_supervisor();

-- Ensure the selected fleet operates in the candidate city.
create or replace function public.validate_candidate_fleet_city()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.fleet_cities
    where fleet_id = new.fleet_id
      and city_id = new.city_id
  ) then
    raise exception 'Candidate city must match fleet city';
  end if;
  return new;
end;
$$;

drop trigger if exists candidates_validate_fleet_city on public.candidates;
create trigger candidates_validate_fleet_city
before insert or update of city_id, fleet_id on public.candidates
for each row execute function public.validate_candidate_fleet_city();

create or replace function public.replace_fleet_cities(
  target_fleet_id uuid,
  target_city_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;

  if target_city_ids is null or cardinality(target_city_ids) = 0 then
    raise exception 'At least one city is required';
  end if;

  if exists (
    select 1
    from unnest(target_city_ids) city_id
    left join public.cities on cities.id = city_id
    where cities.id is null or cities.status <> 'active'
  ) then
    raise exception 'All fleet cities must be active';
  end if;

  if exists (
    select 1
    from public.candidates
    where fleet_id = target_fleet_id
      and not (city_id = any(target_city_ids))
  ) then
    raise exception 'A city with assigned candidates cannot be removed';
  end if;

  update public.fleets
  set city_id = target_city_ids[1]
  where id = target_fleet_id;

  delete from public.fleet_cities
  where fleet_id = target_fleet_id;

  insert into public.fleet_cities (fleet_id, city_id)
  select target_fleet_id, city_id
  from unnest(target_city_ids) city_id
  on conflict (fleet_id, city_id) do nothing;
end;
$$;

create or replace function public.update_fleet_configuration(
  target_fleet_id uuid,
  target_name text,
  target_supervisor_id uuid,
  target_status public.record_status,
  target_city_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;

  if length(trim(target_name)) < 2 then
    raise exception 'Fleet name is too short';
  end if;

  if target_city_ids is null or cardinality(target_city_ids) = 0 then
    raise exception 'At least one city is required';
  end if;

  if exists (
    select 1
    from unnest(target_city_ids) city_id
    left join public.cities on cities.id = city_id
    where cities.id is null or cities.status <> 'active'
  ) then
    raise exception 'All fleet cities must be active';
  end if;

  if exists (
    select 1
    from public.candidates
    where fleet_id = target_fleet_id
      and not (city_id = any(target_city_ids))
  ) then
    raise exception 'A city with assigned candidates cannot be removed';
  end if;

  update public.fleets
  set
    name = trim(target_name),
    supervisor_id = target_supervisor_id,
    status = target_status,
    city_id = target_city_ids[1]
  where id = target_fleet_id;

  if not found then
    raise exception 'Fleet not found';
  end if;

  delete from public.fleet_cities
  where fleet_id = target_fleet_id;

  insert into public.fleet_cities (fleet_id, city_id)
  select target_fleet_id, city_id
  from unnest(target_city_ids) city_id
  on conflict (fleet_id, city_id) do nothing;
end;
$$;

-- Keep the 30-day fleet-change flag synchronized whenever the previous fleet
-- information changes. A scheduled refresh can be added later for untouched rows.
create or replace function public.sync_candidate_fleet_change_eligibility()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.can_change_fleet =
    new.previous_fleet_id is not null
    and new.previous_fleet_exit_date is not null
    and new.previous_fleet_exit_date <= current_date - 30;
  return new;
end;
$$;

drop trigger if exists candidates_sync_fleet_change_eligibility on public.candidates;
create trigger candidates_sync_fleet_change_eligibility
before insert or update of previous_fleet_id, previous_fleet_exit_date on public.candidates
for each row execute function public.sync_candidate_fleet_change_eligibility();

-- Candidate workflow changes always generate history, independent of the UI.
create or replace function public.record_candidate_status_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.current_status is distinct from old.current_status then
    insert into public.candidate_status_history (
      candidate_id,
      previous_status,
      new_status,
      changed_by,
      comment
    )
    values (
      new.id,
      case when tg_op = 'INSERT' then null else old.current_status end,
      new.current_status,
      (select auth.uid()),
      case
        when tg_op = 'INSERT' then 'Estado inicial'
        else nullif(current_setting('app.candidate_status_comment', true), '')
      end
    );
  end if;
  return new;
end;
$$;

drop trigger if exists candidates_record_status_history on public.candidates;
create trigger candidates_record_status_history
after insert or update of current_status on public.candidates
for each row execute function public.record_candidate_status_history();

create or replace function public.enqueue_candidate_status_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
begin
  select * into candidate_record
  from public.candidates
  where id = new.candidate_id;

  if candidate_record.email is null then
    return new;
  end if;

  insert into public.candidate_email_notifications (
    candidate_id,
    recipient_email,
    notification_type,
    event_key,
    subject,
    payload
  )
  values (
    new.candidate_id,
    candidate_record.email,
    'status_changed',
    'status-history:' || new.id::text,
    case new.new_status
      when 'observado' then 'Tu solicitud requiere atención'
      when 'aprobado' then 'Tu solicitud fue aprobada'
      when 'rechazado' then 'Actualización importante de tu solicitud'
      when 'bloqueado' then 'Tu solicitud fue bloqueada'
      when 'activado' then 'Tu perfil fue activado'
      else 'Actualización de tu proceso de reclutamiento'
    end,
    jsonb_build_object(
      'candidate_name', candidate_record.full_name,
      'previous_status', new.previous_status,
      'new_status', new.new_status,
      'comment', new.comment
    )
  )
  on conflict (event_key) do nothing;

  return new;
end;
$$;

drop trigger if exists candidate_status_history_enqueue_email
  on public.candidate_status_history;
create trigger candidate_status_history_enqueue_email
after insert on public.candidate_status_history
for each row execute function public.enqueue_candidate_status_email();

create or replace function public.enqueue_repeated_document_observation_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
begin
  if new.status <> 'rejected' or new.status is not distinct from old.status then
    return new;
  end if;

  select * into candidate_record
  from public.candidates
  where id = new.candidate_id;

  -- The first rejection changes the candidate to "observado" and is notified
  -- through status history. This path covers another observation while already observed.
  if candidate_record.current_status <> 'observado' or candidate_record.email is null then
    return new;
  end if;

  insert into public.candidate_email_notifications (
    candidate_id,
    recipient_email,
    notification_type,
    event_key,
    subject,
    payload
  )
  values (
    new.candidate_id,
    candidate_record.email,
    'document_observation',
    'document-observation:' || new.id::text || ':' || extract(epoch from new.reviewed_at)::text,
    'Tienes una nueva observación en tus documentos',
    jsonb_build_object(
      'candidate_name', candidate_record.full_name,
      'document_type', new.document_type,
      'comment', new.rejection_reason
    )
  )
  on conflict (event_key) do nothing;

  return new;
end;
$$;

drop trigger if exists candidate_documents_enqueue_observation_email
  on public.candidate_documents;
create trigger candidate_documents_enqueue_observation_email
after update of status on public.candidate_documents
for each row execute function public.enqueue_repeated_document_observation_email();

create or replace function public.claim_candidate_email_notifications(
  batch_size integer default 10
)
returns setof public.candidate_email_notifications
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;

  update public.candidate_email_notifications
  set
    status = 'failed',
    claimed_at = null,
    last_error = coalesce(last_error, 'Delivery worker did not finish the final attempt')
  where status = 'processing'
    and attempts >= 5
    and claimed_at < now() - interval '10 minutes';

  return query
  update public.candidate_email_notifications notifications
  set
    status = 'processing',
    attempts = notifications.attempts + 1,
    claimed_at = now(),
    last_error = null
  where notifications.id in (
    select pending.id
    from public.candidate_email_notifications pending
    where (
        (pending.status = 'pending' and pending.available_at <= now())
        or (
          pending.status = 'processing'
          and pending.claimed_at < now() - interval '10 minutes'
        )
      )
      and pending.attempts < 5
    order by pending.created_at
    for update skip locked
    limit least(greatest(batch_size, 1), 50)
  )
  returning notifications.*;
end;
$$;

create or replace function public.review_candidate_document(
  target_document_id uuid,
  review_status public.document_status,
  review_comment text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  document_record public.candidate_documents%rowtype;
  candidate_record public.candidates%rowtype;
  approved_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can review documents';
  end if;
  if review_status not in ('approved', 'rejected') then
    raise exception 'Invalid document review status';
  end if;
  if review_status = 'rejected'
    and (review_comment is null or length(trim(review_comment)) < 3) then
    raise exception 'A rejection reason is required';
  end if;

  select * into document_record
  from public.candidate_documents
  where id = target_document_id
  for update;
  if not found then
    raise exception 'Document not found';
  end if;

  select * into candidate_record
  from public.candidates
  where id = document_record.candidate_id
  for update;

  update public.candidate_documents
  set
    status = review_status,
    rejection_reason = case
      when review_status = 'rejected' then trim(review_comment)
      else null
    end,
    reviewed_by = (select auth.uid()),
    reviewed_at = now()
  where id = target_document_id;

  if review_status = 'rejected'
    and candidate_record.current_status not in ('rechazado', 'bloqueado') then
    perform set_config(
      'app.candidate_status_comment',
      '[Documentos] Documento rechazado: ' || trim(review_comment),
      true
    );
    update public.candidates
    set current_status = 'observado'
    where id = candidate_record.id
      and current_status <> 'observado';
  elsif review_status = 'approved' then
    select count(*) into approved_count
    from public.candidate_documents
    where candidate_id = candidate_record.id
      and document_type in ('profile_photo', 'dni', 'driver_license')
      and status = 'approved';

    if approved_count = 3
      and candidate_record.current_status in ('documentos_enviados', 'observado') then
      perform set_config(
        'app.candidate_status_comment',
        'Documentación completa y aprobada por RR. HH.',
        true
      );
      update public.candidates
      set current_status = 'en_revision'
      where id = candidate_record.id;
    end if;
  end if;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    (select auth.uid()),
    'candidate_document.' || review_status::text,
    'candidate_documents',
    target_document_id,
    jsonb_build_object(
      'candidate_id', document_record.candidate_id,
      'document_type', document_record.document_type,
      'comment', review_comment
    )
  );
end;
$$;

create or replace function public.transition_candidate_status(
  target_candidate_id uuid,
  target_status public.candidate_status,
  decision_comment text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
  approved_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change candidate status';
  end if;
  if target_status not in ('aprobado', 'activado')
    and (decision_comment is null or length(trim(decision_comment)) < 3) then
    raise exception 'A decision comment is required';
  end if;

  select * into candidate_record
  from public.candidates
  where id = target_candidate_id
  for update;
  if not found then
    raise exception 'Candidate not found';
  end if;
  if candidate_record.current_status = target_status then
    raise exception 'Candidate already has this status';
  end if;

  if target_status = 'aprobado' then
    select count(*) into approved_count
    from public.candidate_documents
    where candidate_id = target_candidate_id
      and document_type in ('profile_photo', 'dni', 'driver_license')
      and status = 'approved';
    if approved_count <> 3 then
      raise exception 'All required documents must be approved';
    end if;
    if candidate_record.current_status not in ('en_revision', 'observado') then
      raise exception 'Candidate must be under review before approval';
    end if;
  elsif target_status = 'activado' then
    if candidate_record.current_status <> 'aprobado' then
      raise exception 'Only approved candidates can be activated';
    end if;
  elsif target_status = 'en_revision' then
    if candidate_record.current_status not in (
      'documentos_enviados',
      'observado',
      'rechazado',
      'bloqueado'
    ) then
      raise exception 'Candidate cannot return to review from the current status';
    end if;
  elsif target_status not in ('observado', 'rechazado', 'bloqueado') then
    raise exception 'Invalid HR status transition';
  end if;

  perform set_config(
    'app.candidate_status_comment',
    coalesce(trim(decision_comment), ''),
    true
  );
  update public.candidates
  set current_status = target_status
  where id = target_candidate_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    (select auth.uid()),
    'candidate.status_' || target_status::text,
    'candidates',
    target_candidate_id,
    jsonb_build_object(
      'previous_status', candidate_record.current_status,
      'new_status', target_status,
      'comment', trim(decision_comment)
    )
  );
end;
$$;

create or replace function public.submit_internal_request(
  target_candidate_id uuid,
  target_request_type public.internal_request_type,
  request_description text,
  requested_city_id uuid default null,
  requested_fleet_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_id uuid;
  candidate_record public.candidates%rowtype;
  target_fleet public.fleets%rowtype;
begin
  if public.current_user_role() <> 'FLEET_SUPERVISOR' then
    raise exception 'Only supervisors can submit internal requests';
  end if;

  if length(trim(request_description)) < 10 then
    raise exception 'Request description is too short';
  end if;

  select * into candidate_record
  from public.candidates
  where id = target_candidate_id
    and public.supervises_fleet(fleet_id);

  if not found then
    raise exception 'Candidate is outside the supervisor scope';
  end if;

  if exists (
    select 1 from public.internal_requests
    where candidate_id = target_candidate_id
      and request_type = target_request_type
      and current_status in ('pending', 'in_review')
  ) then
    raise exception 'An open request of this type already exists';
  end if;

  if target_request_type = 'city_change' then
    if requested_city_id is null or requested_fleet_id is null then
      raise exception 'City and fleet targets are required';
    end if;
    select * into target_fleet
    from public.fleets
    where id = requested_fleet_id
      and status = 'active'
      and exists (
        select 1
        from public.fleet_cities
        where fleet_id = requested_fleet_id
          and city_id = requested_city_id
      );
    if not found or requested_city_id = candidate_record.city_id then
      raise exception 'Invalid city change target';
    end if;
  elsif target_request_type = 'fleet_change' then
    if requested_city_id is not null or requested_fleet_id is null then
      raise exception 'Fleet target is required';
    end if;
    if candidate_record.previous_fleet_id is null
      or candidate_record.previous_fleet_exit_date is null
      or candidate_record.previous_fleet_exit_date > current_date - 30 then
      raise exception 'Candidate is not eligible for a fleet change';
    end if;
    select * into target_fleet
    from public.fleets
    where id = requested_fleet_id
      and status = 'active';
    if not found or requested_fleet_id = candidate_record.fleet_id then
      raise exception 'Invalid fleet change target';
    end if;
  elsif target_request_type = 'unblock' then
    if requested_city_id is not null or requested_fleet_id is not null
      or candidate_record.current_status <> 'bloqueado' then
      raise exception 'Candidate is not blocked';
    end if;
  elsif target_request_type = 'special_review' then
    if requested_city_id is not null or requested_fleet_id is not null then
      raise exception 'Special review cannot include destination fields';
    end if;
  end if;

  insert into public.internal_requests (
    candidate_id,
    requested_by,
    request_type,
    description,
    target_city_id,
    target_fleet_id
  )
  values (
    target_candidate_id,
    (select auth.uid()),
    target_request_type,
    trim(request_description),
    requested_city_id,
    requested_fleet_id
  )
  returning id into request_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    (select auth.uid()),
    'internal_request.created',
    'internal_requests',
    request_id,
    jsonb_build_object('candidate_id', target_candidate_id, 'request_type', target_request_type)
  );

  return request_id;
end;
$$;

create or replace function public.resolve_internal_request(
  target_request_id uuid,
  resolution_status public.internal_request_status,
  resolution_response text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_record public.internal_requests%rowtype;
  candidate_record public.candidates%rowtype;
  target_fleet public.fleets%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can resolve internal requests';
  end if;

  select * into request_record
  from public.internal_requests
  where id = target_request_id
  for update;

  if not found or request_record.current_status not in ('pending', 'in_review') then
    raise exception 'Request is no longer open';
  end if;

  if resolution_status = 'in_review' then
    update public.internal_requests
    set current_status = 'in_review'
    where id = target_request_id;
  elsif resolution_status in ('approved', 'rejected') then
    if resolution_response is null or length(trim(resolution_response)) < 3 then
      raise exception 'An administrative response is required';
    end if;

    select * into candidate_record
    from public.candidates
    where id = request_record.candidate_id
    for update;

    if resolution_status = 'approved' then
      if request_record.request_type in ('city_change', 'fleet_change') then
        select * into target_fleet
        from public.fleets
        where id = request_record.target_fleet_id
          and status = 'active';
        if not found then
          raise exception 'Target fleet is no longer active';
        end if;
        if request_record.request_type = 'city_change'
          and not exists (
            select 1
            from public.fleet_cities
            where fleet_id = target_fleet.id
              and city_id = request_record.target_city_id
          ) then
          raise exception 'Target fleet does not belong to the requested city';
        end if;
        if request_record.request_type = 'fleet_change'
          and (
            candidate_record.previous_fleet_id is null
            or candidate_record.previous_fleet_exit_date is null
            or candidate_record.previous_fleet_exit_date > current_date - 30
          ) then
          raise exception 'Candidate is no longer eligible for a fleet change';
        end if;

        update public.candidates
        set
          previous_fleet_id = case
            when target_fleet.id <> fleet_id then fleet_id
            else previous_fleet_id
          end,
          previous_fleet_exit_date = case
            when target_fleet.id <> fleet_id then current_date
            else previous_fleet_exit_date
          end,
          city_id = case
            when request_record.request_type = 'city_change'
              then request_record.target_city_id
            when exists (
              select 1 from public.fleet_cities
              where fleet_id = target_fleet.id
                and city_id = candidate_record.city_id
            )
              then candidate_record.city_id
            else target_fleet.city_id
          end,
          fleet_id = target_fleet.id
        where id = candidate_record.id;
      elsif request_record.request_type = 'unblock' then
        if candidate_record.current_status <> 'bloqueado' then
          raise exception 'Candidate is no longer blocked';
        end if;
        update public.candidates
        set current_status = 'en_revision'
        where id = candidate_record.id;
      end if;
    end if;

    update public.internal_requests
    set
      current_status = resolution_status,
      admin_response = trim(resolution_response),
      resolved_by = (select auth.uid()),
      resolved_at = now()
    where id = target_request_id;
  else
    raise exception 'Invalid resolution status';
  end if;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    (select auth.uid()),
    'internal_request.' || resolution_status::text,
    'internal_requests',
    target_request_id,
    jsonb_build_object(
      'candidate_id', request_record.candidate_id,
      'request_type', request_record.request_type
    )
  );
end;
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.protect_user_sensitive_fields() from public;
revoke all on function public.validate_user_identity() from public;
revoke all on function public.protect_candidate_sensitive_fields() from public;
revoke all on function public.validate_fleet_supervisor() from public;
revoke all on function public.validate_candidate_fleet_city() from public;
revoke all on function public.replace_fleet_cities(uuid, uuid[]) from public;
grant execute on function public.replace_fleet_cities(uuid, uuid[]) to service_role;
revoke all on function public.update_fleet_configuration(uuid, text, uuid, public.record_status, uuid[]) from public;
grant execute on function public.update_fleet_configuration(uuid, text, uuid, public.record_status, uuid[]) to service_role;
revoke all on function public.sync_candidate_fleet_change_eligibility() from public;
revoke all on function public.record_candidate_status_history() from public;
revoke all on function public.enqueue_candidate_status_email() from public;
revoke all on function public.enqueue_repeated_document_observation_email() from public;
revoke all on function public.claim_candidate_email_notifications(integer) from public;
grant execute on function public.claim_candidate_email_notifications(integer) to service_role;
revoke all on function public.review_candidate_document(uuid, public.document_status, text) from public;
revoke all on function public.transition_candidate_status(uuid, public.candidate_status, text) from public;
revoke all on function public.submit_internal_request(uuid, public.internal_request_type, text, uuid, uuid) from public;
revoke all on function public.resolve_internal_request(uuid, public.internal_request_status, text) from public;
grant execute on function public.submit_internal_request(uuid, public.internal_request_type, text, uuid, uuid) to authenticated;
grant execute on function public.resolve_internal_request(uuid, public.internal_request_status, text) to authenticated;
grant execute on function public.review_candidate_document(uuid, public.document_status, text) to authenticated;
grant execute on function public.transition_candidate_status(uuid, public.candidate_status, text) to authenticated;

-- RLS
alter table public.users enable row level security;
alter table public.cities enable row level security;
alter table public.fleets enable row level security;
alter table public.fleet_cities enable row level security;
alter table public.candidates enable row level security;
alter table public.candidate_documents enable row level security;
alter table public.internal_requests enable row level security;
alter table public.candidate_status_history enable row level security;
alter table public.candidate_email_notifications enable row level security;
alter table public.audit_logs enable row level security;

-- users
drop policy if exists users_select_own_or_admin on public.users;
create policy users_select_own_or_admin
on public.users for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

drop policy if exists users_update_own_or_admin on public.users;
create policy users_update_own_or_admin
on public.users for update to authenticated
using (id = (select auth.uid()) or public.is_admin())
with check (id = (select auth.uid()) or public.is_admin());

drop policy if exists users_admin_insert on public.users;
create policy users_admin_insert
on public.users for insert to authenticated
with check (public.is_admin());

drop policy if exists users_admin_delete on public.users;
create policy users_admin_delete
on public.users for delete to authenticated
using (public.is_admin());

-- cities
drop policy if exists cities_authenticated_read on public.cities;
create policy cities_authenticated_read
on public.cities for select to authenticated
using (
  public.current_user_role() is not null
  and (status = 'active' or public.is_admin())
);

drop policy if exists cities_admin_manage on public.cities;
create policy cities_admin_manage
on public.cities for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- fleets
drop policy if exists fleets_authenticated_read on public.fleets;
create policy fleets_authenticated_read
on public.fleets for select to authenticated
using (
  public.current_user_role() is not null
  and (
    status = 'active'
    or supervisor_id = (select auth.uid())
    or public.is_admin()
  )
);

drop policy if exists fleets_admin_manage on public.fleets;
create policy fleets_admin_manage
on public.fleets for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists fleet_cities_authenticated_read on public.fleet_cities;
create policy fleet_cities_authenticated_read
on public.fleet_cities for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists fleet_cities_admin_manage on public.fleet_cities;
create policy fleet_cities_admin_manage
on public.fleet_cities for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- candidates
drop policy if exists candidates_scoped_read on public.candidates;
create policy candidates_scoped_read
on public.candidates for select to authenticated
using (public.can_access_candidate(id));

drop policy if exists candidates_own_insert on public.candidates;
create policy candidates_own_insert
on public.candidates for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.current_user_role() = 'CANDIDATE'
  and current_status in ('nuevo', 'perfil_incompleto')
  and previous_fleet_id is null
  and previous_fleet_exit_date is null
  and can_change_fleet = false
);

drop policy if exists candidates_own_or_admin_update on public.candidates;
create policy candidates_own_or_admin_update
on public.candidates for update to authenticated
using (
  (
    user_id = (select auth.uid())
    and public.current_user_role() = 'CANDIDATE'
    and current_status not in ('aprobado', 'rechazado', 'bloqueado', 'activado')
  )
  or public.is_admin()
)
with check (
  (
    user_id = (select auth.uid())
    and public.current_user_role() = 'CANDIDATE'
  )
  or public.is_admin()
);

drop policy if exists candidates_admin_delete on public.candidates;
create policy candidates_admin_delete
on public.candidates for delete to authenticated
using (public.is_admin());

-- candidate_documents
drop policy if exists candidate_documents_scoped_read on public.candidate_documents;
create policy candidate_documents_scoped_read
on public.candidate_documents for select to authenticated
using (public.can_access_candidate(candidate_id));

drop policy if exists candidate_documents_candidate_insert on public.candidate_documents;
create policy candidate_documents_candidate_insert
on public.candidate_documents for insert to authenticated
with check (
  status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and exists (
    select 1
    from public.candidates
    where id = candidate_id
      and user_id = (select auth.uid())
      and current_status not in ('aprobado', 'rechazado', 'bloqueado', 'activado')
  )
);

drop policy if exists candidate_documents_admin_update on public.candidate_documents;
create policy candidate_documents_admin_update
on public.candidate_documents for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists candidate_documents_admin_delete on public.candidate_documents;
create policy candidate_documents_admin_delete
on public.candidate_documents for delete to authenticated
using (public.is_admin());

-- internal_requests
drop policy if exists internal_requests_scoped_read on public.internal_requests;
create policy internal_requests_scoped_read
on public.internal_requests for select to authenticated
using (public.can_access_candidate(candidate_id) or requested_by = (select auth.uid()));

drop policy if exists internal_requests_supervisor_insert on public.internal_requests;
create policy internal_requests_supervisor_insert
on public.internal_requests for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and public.current_user_role() = 'FLEET_SUPERVISOR'
  and current_status = 'pending'
  and admin_response is null
  and resolved_by is null
  and resolved_at is null
  and (
    (request_type = 'city_change' and target_city_id is not null and target_fleet_id is not null)
    or (request_type = 'fleet_change' and target_city_id is null and target_fleet_id is not null)
    or (request_type in ('unblock', 'special_review') and target_city_id is null and target_fleet_id is null)
  )
  and exists (
    select 1
    from public.candidates
    where id = candidate_id
      and public.supervises_fleet(fleet_id)
      and (
        (
          request_type = 'city_change'
          and target_city_id <> city_id
          and exists (
            select 1
            from public.fleets target
            where target.id = target_fleet_id
              and target.status = 'active'
              and exists (
                select 1
                from public.fleet_cities
                where fleet_id = target.id
                  and city_id = target_city_id
              )
          )
        )
        or (
          request_type in ('unblock', 'special_review')
          and (request_type <> 'unblock' or current_status = 'bloqueado')
        )
        or (
          request_type = 'fleet_change'
          and target_fleet_id <> fleet_id
          and previous_fleet_id is not null
          and previous_fleet_exit_date is not null
          and previous_fleet_exit_date <= current_date - 30
          and exists (
            select 1
            from public.fleets target
            where target.id = target_fleet_id
              and target.status = 'active'
          )
        )
      )
  )
);

drop policy if exists internal_requests_admin_update on public.internal_requests;
create policy internal_requests_admin_update
on public.internal_requests for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists internal_requests_admin_delete on public.internal_requests;
create policy internal_requests_admin_delete
on public.internal_requests for delete to authenticated
using (public.is_admin());

-- candidate_status_history
drop policy if exists candidate_status_history_scoped_read on public.candidate_status_history;
create policy candidate_status_history_scoped_read
on public.candidate_status_history for select to authenticated
using (public.can_access_candidate(candidate_id));

drop policy if exists candidate_status_history_admin_insert on public.candidate_status_history;
create policy candidate_status_history_admin_insert
on public.candidate_status_history for insert to authenticated
with check (public.is_admin() and changed_by = (select auth.uid()));

-- audit_logs: clients can only read as admin. Writes should come from trusted
-- database functions or server-side service-role code in a later phase.
drop policy if exists audit_logs_admin_read on public.audit_logs;
create policy audit_logs_admin_read
on public.audit_logs for select to authenticated
using (public.is_admin());

-- Explicit grants. RLS still applies to authenticated requests.
grant usage on schema public to authenticated;
grant usage on type public.user_role to authenticated;
grant usage on type public.record_status to authenticated;
grant usage on type public.user_status to authenticated;
grant usage on type public.candidate_status to authenticated;
grant usage on type public.document_status to authenticated;
grant usage on type public.internal_request_status to authenticated;
grant usage on type public.internal_request_type to authenticated;

grant select, insert, update, delete on table public.users to authenticated;
grant select, insert, update, delete on table public.cities to authenticated;
grant select, insert, update, delete on table public.fleets to authenticated;
grant select, insert, update, delete on table public.fleet_cities to authenticated;
grant select, insert, update, delete on table public.candidates to authenticated;
grant select, insert, update, delete on table public.candidate_documents to authenticated;
grant select, insert, update, delete on table public.internal_requests to authenticated;
grant select, insert on table public.candidate_status_history to authenticated;
grant select on table public.audit_logs to authenticated;

revoke all on table public.candidate_email_notifications from anon, authenticated;
grant select, update on table public.candidate_email_notifications to service_role;

-- Private candidate document storage. The application uploads through trusted
-- server actions; authenticated users only receive signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-documents',
  'candidate-documents',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists candidate_documents_storage_admin_read on storage.objects;
create policy candidate_documents_storage_admin_read
on storage.objects for select to authenticated
using (
  bucket_id = 'candidate-documents'
  and public.is_admin()
);

drop policy if exists candidate_documents_storage_owner_read on storage.objects;
create policy candidate_documents_storage_owner_read
on storage.objects for select to authenticated
using (
  bucket_id = 'candidate-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.current_user_role() = 'CANDIDATE'
);

commit;
