alter type public.candidate_notification_type
add value if not exists 'document_resubmitted';

begin;

create or replace function public.enqueue_candidate_status_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
begin
  -- A corrected document has its own, more useful confirmation email.
  if new.new_status = 'en_revision'
    and coalesce(new.comment, '') like
      'El candidato reemplaz%los documentos observados.' then
    return new;
  end if;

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
      when 'nuevo' then 'Recibimos tu solicitud'
      when 'perfil_incompleto' then 'Completa tu perfil para continuar'
      when 'documentos_enviados' then 'Recibimos tus documentos'
      when 'en_revision' then 'Tu solicitud está en revisión'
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

create or replace function public.enqueue_candidate_document_resubmitted_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
begin
  if old.status <> 'rejected' or new.status <> 'pending' then
    return new;
  end if;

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
    'document_resubmitted',
    'document-resubmitted:' || new.id::text || ':' || extract(epoch from new.updated_at)::text,
    'Recibimos tu documento actualizado',
    jsonb_build_object(
      'candidate_name', candidate_record.full_name,
      'document_type', new.document_type,
      'new_status', candidate_record.current_status
    )
  )
  on conflict (event_key) do nothing;

  return new;
end;
$$;

drop trigger if exists candidate_documents_enqueue_resubmitted_email
on public.candidate_documents;
create trigger candidate_documents_enqueue_resubmitted_email
after update of status on public.candidate_documents
for each row execute function public.enqueue_candidate_document_resubmitted_email();

revoke all on function public.enqueue_candidate_document_resubmitted_email()
from public;
revoke all on function public.enqueue_candidate_status_email() from public;

commit;
