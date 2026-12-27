-- Лист роботодавцям: чи ще актуальні їхні вакансії. Доповнює сповіщення на сайті (20261227120000).
-- Отримують лише люди зі статусом «роботодавець», у яких є вакансії, старші за 30 днів і без підтвердження.
-- Адреса та, з якою людина зареєструвалась. Одній людині не частіше ніж раз на 30 днів.

begin;

create table private.jobs_check_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  jobs integer not null,
  status text not null default 'sending' check (status in ('sending', 'sent')),
  created_at timestamptz not null default now()
);
create index jobs_check_emails_person on private.jobs_check_emails (user_id, created_at desc);

-- Хто натиснув «Більше не надсилати таких листів»
create table private.jobs_check_email_stops (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table private.jobs_check_emails enable row level security;
alter table private.jobs_check_email_stops enable row level security;
revoke all on private.jobs_check_emails, private.jobs_check_email_stops from public, anon, authenticated;

create function private.jobs_check_mail_people()
returns table (user_id uuid, jobs bigint, email text, name text, asked boolean)
language sql stable set search_path = ''
as $$
  select d.user_id, d.jobs, u.email::text, p.name,
    exists (
      select 1 from private.jobs_check_emails e
      where e.user_id = d.user_id and e.created_at > now() - interval '30 days'
    )
  from private.jobs_check_due() d
  join auth.users u on u.id = d.user_id
  join public.profiles p on p.id = d.user_id
  where p.role = 'employer'
    and coalesce(u.email, '') <> ''
    and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until < now())
    and not exists (select 1 from private.jobs_check_email_stops s where s.user_id = d.user_id);
$$;

-- Безкоштовний Resend дає 100 листів на день (доба за UTC) на весь сайт.
-- Двадцять лишаємо для листів про відгуки
create function private.jobs_check_mail_left()
returns integer
language sql stable set search_path = ''
as $$
  select greatest(0, 80 - count(*))::integer
  from private.jobs_check_emails e
  where e.created_at >= date_trunc('day', now(), 'UTC');
$$;

revoke execute on function private.jobs_check_mail_people() from public;
revoke execute on function private.jobs_check_mail_left() from public;

-- Наступні отримувачі. Одразу позначає їх, щоб ніхто не отримав лист двічі.
-- Повертає пошти, тому доступна тільки серверній функції send-jobs-check-email
create function public.jobs_check_emails_take()
returns table (id uuid, email text, name text, jobs integer, list jsonb)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform pg_advisory_xact_lock(hashtext('jobs_check_emails'));
  return query
  with people as materialized (
    select m.user_id, m.jobs::integer as jobs, m.email, m.name
    from private.jobs_check_mail_people() m
    where not m.asked
    order by m.jobs desc, m.user_id
    limit private.jobs_check_mail_left()
  ), added as (
    insert into private.jobs_check_emails (user_id, jobs)
    select p.user_id, p.jobs from people p
    returning jobs_check_emails.id, jobs_check_emails.user_id
  )
  select a.id, p.email, p.name, p.jobs,
    (
      select jsonb_agg(jsonb_build_object('title', x.title, 'city', x.city, 'date', x.checked) order by x.checked)
      from (
        select j.title, j.city, coalesce(j.confirmed_at, j.created_at) as checked
        from public.jobs j
        where j.user_id = p.user_id and coalesce(j.confirmed_at, j.created_at) < now() - interval '30 days'
        order by checked
        limit 5
      ) x
    )
  from added a join people p on p.user_id = a.user_id;
end;
$$;

-- Листи пішли або сервіс їх не прийняв: тоді знімаємо позначку, і можна спробувати ще раз
create function public.jobs_check_emails_finish(letters uuid[], ok boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if ok then
    update private.jobs_check_emails e set status = 'sent' where e.id = any (letters);
  else
    delete from private.jobs_check_emails e where e.id = any (letters) and e.status = 'sending';
  end if;
end;
$$;

-- Числа для адмін-панелі
create function public.get_jobs_check_email_stats()
returns table (people bigint, ready bigint, left_today integer, sent bigint, sent_at timestamptz, stopped bigint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can see letters' using errcode = '42501';
  end if;
  return query
  select
    (select count(*) from private.jobs_check_mail_people()),
    (select count(*) from private.jobs_check_mail_people() m where not m.asked),
    private.jobs_check_mail_left(),
    (select count(*) from private.jobs_check_emails e where e.created_at > now() - interval '30 days'),
    (select max(e.created_at) from private.jobs_check_emails e),
    (select count(*) from private.jobs_check_email_stops);
end;
$$;

-- Номер листа знає тільки той, хто його отримав
create function public.stop_jobs_check_emails(letter uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  person uuid;
begin
  select e.user_id into person from private.jobs_check_emails e where e.id = letter;
  if person is null then
    return false;
  end if;
  insert into private.jobs_check_email_stops (user_id) values (person) on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.jobs_check_emails_take() from public, anon, authenticated;
revoke execute on function public.jobs_check_emails_finish(uuid[], boolean) from public, anon, authenticated;
revoke execute on function public.get_jobs_check_email_stats() from public, anon;
revoke execute on function public.stop_jobs_check_emails(uuid) from public;
grant execute on function public.jobs_check_emails_take() to service_role;
grant execute on function public.jobs_check_emails_finish(uuid[], boolean) to service_role;
grant execute on function public.get_jobs_check_email_stats() to authenticated;
grant execute on function public.stop_jobs_check_emails(uuid) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
