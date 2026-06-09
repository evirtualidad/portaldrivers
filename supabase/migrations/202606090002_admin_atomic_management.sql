begin;

create or replace function public.assert_service_admin(target_actor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'This operation requires the service role';
  end if;
  if not exists (
    select 1 from public.users
    where id = target_actor_id
      and role = 'ADMIN'
      and status = 'active'
  ) then
    raise exception 'Active administrator required';
  end if;
end;
$$;

revoke all on function public.assert_service_admin(uuid) from public;

create or replace function public.admin_create_city(
  target_actor_id uuid,
  target_name text,
  target_status public.record_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  record_id uuid;
begin
  perform public.assert_service_admin(target_actor_id);

  insert into public.cities (name, status)
  values (trim(target_name), target_status)
  returning id into record_id;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'city.created',
    'cities',
    record_id,
    jsonb_build_object('name', trim(target_name), 'status', target_status)
  );

  return record_id;
end;
$$;

create or replace function public.admin_update_city(
  target_actor_id uuid,
  target_city_id uuid,
  target_name text,
  target_status public.record_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_service_admin(target_actor_id);

  update public.cities
  set name = trim(target_name), status = target_status
  where id = target_city_id;
  if not found then raise exception 'City not found'; end if;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'city.updated',
    'cities',
    target_city_id,
    jsonb_build_object('name', trim(target_name), 'status', target_status)
  );
end;
$$;

create or replace function public.admin_delete_city(
  target_actor_id uuid,
  target_city_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  city_name text;
begin
  perform public.assert_service_admin(target_actor_id);

  select name::text into city_name
  from public.cities
  where id = target_city_id
  for update;
  if not found then raise exception 'City not found'; end if;

  delete from public.cities where id = target_city_id;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'city.deleted',
    'cities',
    target_city_id,
    jsonb_build_object('name', city_name)
  );
end;
$$;

create or replace function public.admin_create_fleet(
  target_actor_id uuid,
  target_name text,
  target_supervisor_id uuid,
  target_status public.record_status,
  target_city_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  record_id uuid;
begin
  perform public.assert_service_admin(target_actor_id);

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
  if target_supervisor_id is not null and not exists (
    select 1
    from public.users
    where id = target_supervisor_id
      and role = 'FLEET_SUPERVISOR'
      and status = 'active'
  ) then
    raise exception 'Fleet supervisor must be active';
  end if;

  insert into public.fleets (
    name, city_id, supervisor_id, status
  )
  values (
    trim(target_name),
    target_city_ids[1],
    target_supervisor_id,
    target_status
  )
  returning id into record_id;

  insert into public.fleet_cities (fleet_id, city_id)
  select record_id, city_id
  from unnest(target_city_ids) city_id
  on conflict (fleet_id, city_id) do nothing;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'fleet.created',
    'fleets',
    record_id,
    jsonb_build_object(
      'name', trim(target_name),
      'status', target_status,
      'supervisor_id', target_supervisor_id,
      'city_ids', to_jsonb(target_city_ids)
    )
  );

  return record_id;
end;
$$;

create or replace function public.admin_update_fleet(
  target_actor_id uuid,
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
  perform public.assert_service_admin(target_actor_id);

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
  if target_supervisor_id is not null and not exists (
    select 1
    from public.users
    where id = target_supervisor_id
      and role = 'FLEET_SUPERVISOR'
      and status = 'active'
  ) then
    raise exception 'Fleet supervisor must be active';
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
  if not found then raise exception 'Fleet not found'; end if;

  delete from public.fleet_cities where fleet_id = target_fleet_id;
  insert into public.fleet_cities (fleet_id, city_id)
  select target_fleet_id, city_id
  from unnest(target_city_ids) city_id
  on conflict (fleet_id, city_id) do nothing;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'fleet.updated',
    'fleets',
    target_fleet_id,
    jsonb_build_object(
      'name', trim(target_name),
      'status', target_status,
      'supervisor_id', target_supervisor_id,
      'city_ids', to_jsonb(target_city_ids)
    )
  );
end;
$$;

create or replace function public.admin_delete_fleet(
  target_actor_id uuid,
  target_fleet_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fleet_name text;
begin
  perform public.assert_service_admin(target_actor_id);

  select name::text into fleet_name
  from public.fleets
  where id = target_fleet_id
  for update;
  if not found then raise exception 'Fleet not found'; end if;

  delete from public.fleets where id = target_fleet_id;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_actor_id,
    'fleet.deleted',
    'fleets',
    target_fleet_id,
    jsonb_build_object('name', fleet_name)
  );
end;
$$;

revoke all on function public.admin_create_city(
  uuid, text, public.record_status
) from public;
revoke all on function public.admin_update_city(
  uuid, uuid, text, public.record_status
) from public;
revoke all on function public.admin_delete_city(uuid, uuid) from public;
revoke all on function public.admin_create_fleet(
  uuid, text, uuid, public.record_status, uuid[]
) from public;
revoke all on function public.admin_update_fleet(
  uuid, uuid, text, uuid, public.record_status, uuid[]
) from public;
revoke all on function public.admin_delete_fleet(uuid, uuid) from public;

grant execute on function public.admin_create_city(
  uuid, text, public.record_status
) to service_role;
grant execute on function public.admin_update_city(
  uuid, uuid, text, public.record_status
) to service_role;
grant execute on function public.admin_delete_city(uuid, uuid) to service_role;
grant execute on function public.admin_create_fleet(
  uuid, text, uuid, public.record_status, uuid[]
) to service_role;
grant execute on function public.admin_update_fleet(
  uuid, uuid, text, uuid, public.record_status, uuid[]
) to service_role;
grant execute on function public.admin_delete_fleet(uuid, uuid) to service_role;

commit;
