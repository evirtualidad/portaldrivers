begin;

create table if not exists public.candidate_comments (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  author_id uuid not null references public.users (id) on delete restrict,
  comment text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_comments_comment_not_blank
    check (length(trim(comment)) between 3 and 2000)
);

create index if not exists candidate_comments_candidate_created_idx
on public.candidate_comments (candidate_id, created_at desc);

create index if not exists candidate_comments_author_idx
on public.candidate_comments (author_id);

drop trigger if exists candidate_comments_set_updated_at
on public.candidate_comments;
create trigger candidate_comments_set_updated_at
before update on public.candidate_comments
for each row execute function public.set_updated_at();

alter table public.candidate_comments enable row level security;

drop policy if exists candidate_comments_staff_read
on public.candidate_comments;
create policy candidate_comments_staff_read
on public.candidate_comments for select to authenticated
using (
  public.is_admin()
  or (
    public.current_user_role() = 'FLEET_SUPERVISOR'
    and public.can_access_candidate(candidate_id)
  )
);

create or replace function public.add_candidate_comment(
  target_candidate_id uuid,
  target_comment text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  comment_id uuid;
  clean_comment text := trim(target_comment);
begin
  if public.current_user_role() <> 'FLEET_SUPERVISOR' then
    raise exception 'Only supervisors can add candidate comments';
  end if;
  if not public.can_access_candidate(target_candidate_id) then
    raise exception 'Candidate outside supervisor scope';
  end if;
  if length(clean_comment) < 3 or length(clean_comment) > 2000 then
    raise exception 'Comment length must be between 3 and 2000 characters';
  end if;

  insert into public.candidate_comments (
    candidate_id,
    author_id,
    comment
  )
  values (
    target_candidate_id,
    (select auth.uid()),
    clean_comment
  )
  returning id into comment_id;

  insert into public.audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  values (
    (select auth.uid()),
    'candidate.comment_added',
    'candidates',
    target_candidate_id,
    jsonb_build_object('comment_id', comment_id)
  );

  return comment_id;
end;
$$;

revoke all on function public.add_candidate_comment(uuid, text) from public;
grant execute on function public.add_candidate_comment(uuid, text)
to authenticated;

grant select on table public.candidate_comments to authenticated;

commit;
