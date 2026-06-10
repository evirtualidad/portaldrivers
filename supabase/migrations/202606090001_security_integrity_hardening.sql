begin;

do $$ begin
  alter table public.candidate_documents
    add constraint candidate_documents_allowed_type
    check (document_type in ('profile_photo', 'dni', 'driver_license'))
    not valid;
exception when duplicate_object then null;
end $$;

create or replace function public.is_candidate_fleet_change_eligible(
  target_candidate_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select
        previous_fleet_id is not null
        and previous_fleet_exit_date is not null
        and previous_fleet_exit_date <= current_date - 30
      from public.candidates
      where id = target_candidate_id
        and public.can_access_candidate(id)
    ),
    false
  );
$$;

revoke all on function public.is_candidate_fleet_change_eligible(uuid) from public;
grant execute on function public.is_candidate_fleet_change_eligible(uuid) to authenticated;

create or replace function public.register_candidate_profile(
  target_user_id uuid,
  target_email text,
  target_full_name text,
  target_phone text,
  target_dni text,
  target_city_id uuid,
  target_fleet_id uuid,
  target_license_number text,
  target_vehicle_plate text,
  target_vehicle_type text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_id uuid;
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;

  if not exists (
    select 1 from auth.users
    where id = target_user_id
      and lower(email) = lower(trim(target_email))
  ) then
    raise exception 'Auth identity does not match the candidate profile';
  end if;

  if not exists (
    select 1
    from public.fleets
    where id = target_fleet_id
      and status = 'active'
      and exists (
        select 1 from public.fleet_cities
        where fleet_id = target_fleet_id
          and city_id = target_city_id
      )
  ) then
    raise exception 'Candidate city must match an active fleet city';
  end if;

  insert into public.users (
    id, email, phone, role, full_name, status
  )
  values (
    target_user_id,
    lower(trim(target_email)),
    trim(target_phone),
    'CANDIDATE',
    trim(target_full_name),
    'active'
  );

  insert into public.candidates (
    user_id,
    city_id,
    fleet_id,
    full_name,
    dni,
    phone,
    email,
    license_number,
    vehicle_plate,
    vehicle_type,
    current_status
  )
  values (
    target_user_id,
    target_city_id,
    target_fleet_id,
    trim(target_full_name),
    trim(target_dni),
    trim(target_phone),
    lower(trim(target_email)),
    trim(target_license_number),
    trim(target_vehicle_plate),
    trim(target_vehicle_type),
    'nuevo'
  )
  returning id into candidate_id;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_user_id,
    'candidate.registered',
    'candidates',
    candidate_id,
    jsonb_build_object(
      'city_id', target_city_id,
      'fleet_id', target_fleet_id
    )
  );

  return candidate_id;
end;
$$;

revoke all on function public.register_candidate_profile(
  uuid, text, text, text, text, uuid, uuid, text, text, text
) from public;
grant execute on function public.register_candidate_profile(
  uuid, text, text, text, text, uuid, uuid, text, text, text
) to service_role;

create or replace function public.update_candidate_profile(
  target_user_id uuid,
  target_full_name text,
  target_phone text,
  target_dni text,
  target_license_number text,
  target_vehicle_plate text,
  target_vehicle_type text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
  latest_comment text;
  profile_attention boolean := false;
  profile_changed boolean;
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;

  select * into candidate_record
  from public.candidates
  where user_id = target_user_id
  for update;

  if not found then
    raise exception 'Candidate not found';
  end if;

  if candidate_record.current_status in (
    'aprobado', 'rechazado', 'bloqueado', 'activado'
  ) then
    raise exception 'Candidate profile is no longer editable';
  end if;

  if candidate_record.current_status = 'observado' then
    select comment into latest_comment
    from public.candidate_status_history
    where candidate_id = candidate_record.id
      and new_status = 'observado'
    order by created_at desc
    limit 1;

    profile_attention :=
      coalesce(latest_comment, '') ~* '^\[perfil\]';

    if not profile_attention then
      raise exception 'Candidate profile was not enabled for correction';
    end if;
  end if;

  profile_changed :=
    candidate_record.full_name is distinct from trim(target_full_name)
    or candidate_record.phone is distinct from trim(target_phone)
    or candidate_record.dni is distinct from trim(target_dni)
    or candidate_record.license_number is distinct from trim(target_license_number)
    or candidate_record.vehicle_plate is distinct from trim(target_vehicle_plate)
    or candidate_record.vehicle_type is distinct from trim(target_vehicle_type);

  if profile_changed and profile_attention then
    perform set_config(
      'app.candidate_status_comment',
      'El candidato corrigió la información general solicitada.',
      true
    );
  end if;

  update public.candidates
  set
    full_name = trim(target_full_name),
    phone = trim(target_phone),
    dni = trim(target_dni),
    license_number = trim(target_license_number),
    vehicle_plate = trim(target_vehicle_plate),
    vehicle_type = trim(target_vehicle_type),
    current_status = case
      when profile_changed and profile_attention then 'en_revision'
      else current_status
    end
  where id = candidate_record.id;

  update public.users
  set
    full_name = trim(target_full_name),
    phone = trim(target_phone)
  where id = target_user_id;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_user_id,
    'candidate.profile_updated',
    'candidates',
    candidate_record.id,
    jsonb_build_object(
      'reopened_review', profile_changed and profile_attention
    )
  );

  return profile_changed and profile_attention;
end;
$$;

revoke all on function public.update_candidate_profile(
  uuid, text, text, text, text, text, text
) from public;
grant execute on function public.update_candidate_profile(
  uuid, text, text, text, text, text, text
) to service_role;

create or replace function public.record_candidate_document_upload(
  target_user_id uuid,
  target_document_type text,
  target_file_url text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
  previous_document public.candidate_documents%rowtype;
  latest_comment text;
  documents_attention boolean := false;
  has_rejected boolean;
  has_all_documents boolean;
  reopened_review boolean := false;
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;
  if target_document_type not in ('profile_photo', 'dni', 'driver_license') then
    raise exception 'Invalid document type';
  end if;
  if target_file_url not like (target_user_id::text || '/%') then
    raise exception 'Invalid candidate document path';
  end if;

  select * into candidate_record
  from public.candidates
  where user_id = target_user_id
  for update;
  if not found then
    raise exception 'Candidate not found';
  end if;

  select * into previous_document
  from public.candidate_documents
  where candidate_id = candidate_record.id
    and document_type = target_document_type
  for update;

  if candidate_record.current_status in (
    'aprobado', 'rechazado', 'bloqueado', 'activado'
  ) then
    raise exception 'Candidate documents are no longer editable';
  end if;
  if previous_document.status = 'approved' then
    raise exception 'Approved document cannot be replaced';
  end if;
  if candidate_record.current_status = 'observado'
    and previous_document.status is distinct from 'rejected' then
    raise exception 'Document was not enabled for correction';
  end if;

  insert into public.candidate_documents (
    candidate_id,
    document_type,
    file_url,
    status,
    rejection_reason,
    reviewed_by,
    reviewed_at
  )
  values (
    candidate_record.id,
    target_document_type,
    target_file_url,
    'pending',
    null,
    null,
    null
  )
  on conflict (candidate_id, document_type)
  do update set
    file_url = excluded.file_url,
    status = 'pending',
    rejection_reason = null,
    reviewed_by = null,
    reviewed_at = null;

  select
    count(*) filter (
      where document_type in ('profile_photo', 'dni', 'driver_license')
    ) = 3,
    count(*) filter (
      where document_type in ('profile_photo', 'dni', 'driver_license')
        and status = 'rejected'
    ) > 0
  into has_all_documents, has_rejected
  from public.candidate_documents
  where candidate_id = candidate_record.id;

  if has_all_documents
    and candidate_record.current_status in ('nuevo', 'perfil_incompleto') then
    perform set_config(
      'app.candidate_status_comment',
      'El candidato completó la carga de documentos.',
      true
    );
    update public.candidates
    set current_status = 'documentos_enviados'
    where id = candidate_record.id;
  elsif candidate_record.current_status = 'observado' then
    select comment into latest_comment
    from public.candidate_status_history
    where candidate_id = candidate_record.id
      and new_status = 'observado'
    order by created_at desc
    limit 1;
    documents_attention :=
      coalesce(latest_comment, '') ~* '^\[documentos\]'
      or previous_document.status = 'rejected';

    if documents_attention and not has_rejected then
      perform set_config(
        'app.candidate_status_comment',
        'El candidato reemplazó los documentos observados.',
        true
      );
      update public.candidates
      set current_status = 'en_revision'
      where id = candidate_record.id;
      reopened_review := true;
    end if;
  end if;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_user_id,
    'candidate.document_uploaded',
    'candidate_documents',
    candidate_record.id,
    jsonb_build_object(
      'document_type', target_document_type,
      'reopened_review', reopened_review
    )
  );

  return jsonb_build_object(
    'previous_file_url', previous_document.file_url,
    'reopened_review', reopened_review
  );
end;
$$;

revoke all on function public.record_candidate_document_upload(
  uuid, text, text
) from public;
grant execute on function public.record_candidate_document_upload(
  uuid, text, text
) to service_role;

drop policy if exists candidate_documents_candidate_insert
  on public.candidate_documents;
create policy candidate_documents_candidate_insert
on public.candidate_documents for insert to authenticated
with check (
  status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and rejection_reason is null
  and document_type in ('profile_photo', 'dni', 'driver_license')
  and file_url like (select auth.uid())::text || '/%'
  and exists (
    select 1
    from public.candidates
    where id = candidate_id
      and user_id = (select auth.uid())
      and current_status not in (
        'aprobado', 'rechazado', 'bloqueado', 'activado'
      )
  )
);

commit;
