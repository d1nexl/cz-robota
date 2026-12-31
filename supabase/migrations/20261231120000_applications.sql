-- Відгуки на вакансії. Досі браузер сам казав, хто роботодавець, і можна було відгукнутись двічі.
-- Тепер роботодавця, назву вакансії й дату ставить база, а другий відгук на ту саму вакансію не проходить.
-- Старі відгуки не змінюються.

begin;

create or replace function private.check_application()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  job record;
begin
  -- Без auth.uid() працює лише сама база або серверний ключ
  if auth.uid() is null then
    return new;
  end if;

  select j.user_id, j.title into job from public.jobs j where j.id = new.job_id;
  if not found or job.user_id is null then
    raise exception 'Job not found' using errcode = 'P0002';
  end if;
  if job.user_id = new.applicant_id then
    raise exception 'Own job' using errcode = 'P0001';
  end if;

  -- Два натискання поспіль не обійдуть перевірку
  perform pg_advisory_xact_lock(hashtext('application' || new.applicant_id::text));
  if exists (
    select 1 from public.job_applications a
    where a.job_id = new.job_id and a.applicant_id = new.applicant_id
  ) then
    raise exception 'Already applied' using errcode = '23505';
  end if;
  if (
    select count(*) from public.job_applications a
    where a.applicant_id = new.applicant_id and a.created_at > now() - interval '1 day'
  ) >= 50 then
    raise exception 'daily limit' using errcode = 'P0001';
  end if;

  new.employer_id := job.user_id;
  new.job_title := job.title;
  new.status := 'pending';
  new.viewed_at := null;
  new.employer_reply := null;
  new.replied_at := null;
  new.created_at := now();
  return new;
end;
$$;
revoke execute on function private.check_application() from public;

drop trigger if exists check_application on public.job_applications;
create trigger check_application before insert on public.job_applications
  for each row execute function private.check_application();

commit;
