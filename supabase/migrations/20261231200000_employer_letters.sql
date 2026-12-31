-- Показуємо роботодавцю, що сайт працює, і допомагаємо людям швидше отримати відповідь:
--   1. скільки людей натиснули телефон, WhatsApp чи інший контакт вакансії;
--   2. дата, коли роботодавець відповів на відгук, і позначка «Відповідає швидко»;
--   3. листи роботодавцю: підсумок тижня й нагадування про відгук без відповіді.
-- Листи вимкнені, доки адмін сам не ввімкне їх в адмін-панелі.

begin;

-- 1. Контакти -----------------------------------------------------------------

-- Одна людина рахується на вакансію один раз для кожного виду контакту
create table private.contact_taps (
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('phone', 'whatsapp', 'viber', 'telegram', 'email')),
  created_at timestamptz not null default now(),
  primary key (job_id, user_id, kind)
);
create index contact_taps_user on private.contact_taps (user_id);
alter table private.contact_taps enable row level security;
revoke all on private.contact_taps from public, anon, authenticated;

-- Контакти бачать лише ті, хто увійшов, тому людину знаємо напевно. Власні вакансії не рахуємо
create function public.count_contact(job uuid, contact text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or contact not in ('phone', 'whatsapp', 'viber', 'telegram', 'email') then
    return;
  end if;
  insert into private.contact_taps (job_id, user_id, kind)
  select j.id, auth.uid(), contact
  from public.jobs j
  where j.id = job and j.user_id <> auth.uid()
  on conflict do nothing;
end;
$$;

-- Для сторінки «Мої вакансії»: лише число, без імен
create function public.get_my_contact_counts()
returns table (job_id uuid, people bigint)
language sql stable security definer set search_path = ''
as $$
  select t.job_id, count(distinct t.user_id)
  from private.contact_taps t
  join public.jobs j on j.id = t.job_id
  where j.user_id = auth.uid()
  group by t.job_id;
$$;

revoke execute on function public.count_contact(uuid, text) from public, anon;
revoke execute on function public.get_my_contact_counts() from public, anon;
grant execute on function public.count_contact(uuid, text) to authenticated;
grant execute on function public.get_my_contact_counts() to authenticated;

-- 2. Швидкість відповіді --------------------------------------------------------

alter table public.job_applications add column answered_at timestamptz;

-- Старі відповіді: дата листа кандидату або сповіщення про рішення. Робимо це до тригера, далі дату ставить він
update public.job_applications a
set answered_at = x.at
from (
  select b.id, least(b.replied_at, min(n.created_at)) as at
  from public.job_applications b
  left join public.notifications n
    on n.related_id = b.id and n.type = 'status_change' and n.metadata ->> 'new_status' in ('accepted', 'rejected')
  group by b.id, b.replied_at
) x
where x.id = a.id and x.at is not null;

-- Дату ставить лише база: підробити швидку відповідь із сайту не можна
create function private.application_answered()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.answered_at := null;
  else
    new.answered_at := coalesce(old.answered_at, case
      when new.status in ('accepted', 'rejected') and new.status is distinct from old.status then now()
      when coalesce(new.employer_reply, '') <> '' and new.employer_reply is distinct from old.employer_reply then now()
    end);
  end if;
  return new;
end;
$$;
revoke execute on function private.application_answered() from public;
create trigger application_answered before insert or update on public.job_applications
  for each row execute function private.application_answered();

-- Хто відповідає швидко: за 90 днів щонайменше 3 відгуки, і на 8 із 10 відповідь була протягом доби.
-- Відгуки, яким ще немає доби, не рахуємо проти роботодавця
create function public.quick_employers()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select a.employer_id
  from public.job_applications a
  where a.created_at > now() - interval '90 days'
    and (a.answered_at is not null or a.created_at < now() - interval '1 day')
  group by a.employer_id
  having count(*) >= 3
    and count(*) filter (where a.answered_at - a.created_at <= interval '1 day') >= 0.8 * count(*);
$$;
revoke execute on function public.quick_employers() from public;
grant execute on function public.quick_employers() to anon, authenticated;

-- 3. Листи ----------------------------------------------------------------------

-- Один рядок: чи ввімкнено листи
create table private.employer_letters_switch (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  changed_at timestamptz not null default now()
);
insert into private.employer_letters_switch default values;

create table private.employer_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('week', 'waiting')),
  status text not null default 'sending' check (status in ('sending', 'sent')),
  created_at timestamptz not null default now()
);
create index employer_letters_person on private.employer_letters (user_id, created_at desc);

-- Про які відгуки вже нагадали: про кожен лише один раз
create table private.reminded_applications (
  application_id uuid primary key references public.job_applications (id) on delete cascade,
  letter_id uuid not null references private.employer_letters (id) on delete cascade
);
create index reminded_applications_letter on private.reminded_applications (letter_id);

alter table private.employer_letters_switch enable row level security;
alter table private.employer_letters enable row level security;
alter table private.reminded_applications enable row level security;
revoke all on private.employer_letters_switch, private.employer_letters, private.reminded_applications
  from public, anon, authenticated;

-- Денна межа одна на всі листи роботодавцям: 80 зі 100 безкоштовних у Resend
create or replace function private.jobs_check_mail_left()
returns integer
language sql stable set search_path = ''
as $$
  select greatest(0, 80
    - (select count(*) from private.jobs_check_emails e where e.created_at >= date_trunc('day', now(), 'UTC'))
    - (select count(*) from private.employer_letters l where l.created_at >= date_trunc('day', now(), 'UTC')))::integer;
$$;

-- Кому взагалі можна писати. Відписка одна на всі листи про вакансії
create function private.letter_people()
returns table (user_id uuid, email text, name text)
language sql stable set search_path = ''
as $$
  select u.id, u.email::text, p.name
  from auth.users u
  join public.profiles p on p.id = u.id
  where p.role = 'employer'
    and coalesce(u.email, '') <> ''
    and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until < now())
    and not exists (select 1 from private.jobs_check_email_stops s where s.user_id = u.id);
$$;

-- Відгуки, що чекають понад добу. Старші за два тижні не чіпаємо: людина вже, мабуть, знайшла роботу
create function private.waiting_applications()
returns table (id uuid, employer_id uuid, applicant_name text, job_title text, created_at timestamptz)
language sql stable set search_path = ''
as $$
  select a.id, a.employer_id, a.applicant_name, a.job_title, a.created_at
  from public.job_applications a
  where coalesce(a.status, 'pending') = 'pending'
    and a.answered_at is null
    and a.created_at between now() - interval '14 days' and now() - interval '1 day'
    and not exists (select 1 from private.reminded_applications r where r.application_id = a.id);
$$;

-- Підсумок останніх 7 днів для кожної вакансії
create function private.week_jobs()
returns table (user_id uuid, job_id uuid, title text, city text, views bigint, contacts bigint, applications bigint, fresh boolean)
language sql stable set search_path = ''
as $$
  with views as (
    select v.item_id, count(*) as n
    from public.unique_views v
    join public.jobs j on j.id = v.item_id
    where v.item_type = 'jobs' and v.created_at > now() - interval '7 days' and v.user_id is distinct from j.user_id
    group by v.item_id
  ), taps as (
    select t.job_id, count(distinct t.user_id) as n
    from private.contact_taps t
    where t.created_at > now() - interval '7 days'
    group by t.job_id
  ), sent as (
    select a.job_id, count(*) as n
    from public.job_applications a
    where a.created_at > now() - interval '7 days'
    group by a.job_id
  )
  select j.user_id, j.id, j.title, j.city, coalesce(views.n, 0), coalesce(taps.n, 0), coalesce(sent.n, 0),
    coalesce(j.confirmed_at, j.created_at) > now() - interval '30 days'
  from public.jobs j
  left join views on views.item_id = j.id
  left join taps on taps.job_id = j.id
  left join sent on sent.job_id = j.id;
$$;

-- Підсумок пишемо лише тим, кому є що показати: хтось звернувся або свіжу вакансію відкрили хоча б 5 разів
create function private.week_people()
returns table (user_id uuid, views bigint, contacts bigint, applications bigint)
language sql stable set search_path = ''
as $$
  select w.user_id, sum(w.views)::bigint, sum(w.contacts)::bigint, sum(w.applications)::bigint
  from private.week_jobs() w
  group by w.user_id
  having sum(w.contacts) + sum(w.applications) > 0 or (bool_or(w.fresh) and sum(w.views) >= 5);
$$;

-- Наступні листи. Базу можна питати будь-коли й скільки завгодно: зайвого листа вона не дасть.
--   waiting: щодня, про кожен відгук один раз
--   week: з понеділка до середи, раз на тиждень, і не того дня, коли вже було нагадування
-- Повертає пошти, тому доступна тільки серверній функції send-employer-letters
create function public.employer_letters_take()
returns table (id uuid, kind text, email text, name text, info jsonb)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  today constant timestamptz := date_trunc('day', now(), 'UTC');
begin
  if not (select s.enabled from private.employer_letters_switch s) then
    return;
  end if;
  -- Той самий замок, що й у листів про старі вакансії: межа на день спільна
  perform pg_advisory_xact_lock(hashtext('jobs_check_emails'));

  return query
  with due as materialized (
    select w.id, w.employer_id, w.applicant_name, w.job_title, w.created_at
    from private.waiting_applications() w
  ), people as materialized (
    select p.user_id, p.email, p.name, count(*) as waiting
    from private.letter_people() p
    join due d on d.employer_id = p.user_id
    where not exists (select 1 from private.employer_letters l where l.user_id = p.user_id and l.created_at >= today)
    group by p.user_id, p.email, p.name
    order by min(d.created_at)
    limit private.jobs_check_mail_left()
  ), added as (
    insert into private.employer_letters (user_id, kind)
    select p.user_id, 'waiting' from people p
    returning employer_letters.id, employer_letters.user_id
  ), marked as (
    insert into private.reminded_applications (application_id, letter_id)
    select d.id, a.id from due d join added a on a.user_id = d.employer_id
  )
  select a.id, 'waiting'::text, p.email, p.name,
    jsonb_build_object('waiting', p.waiting, 'list', (
      select jsonb_agg(jsonb_build_object('name', x.applicant_name, 'title', x.job_title, 'date', x.created_at) order by x.created_at desc)
      from (select * from due d where d.employer_id = p.user_id order by d.created_at desc limit 5) x
    ))
  from added a join people p on p.user_id = a.user_id;

  if extract(isodow from now() at time zone 'UTC') > 3 then
    return;
  end if;

  return query
  with people as materialized (
    select p.user_id, p.email, p.name, w.views, w.contacts, w.applications
    from private.letter_people() p
    join private.week_people() w on w.user_id = p.user_id
    where not exists (
      select 1 from private.employer_letters l
      where l.user_id = p.user_id
        and (l.created_at >= today or (l.kind = 'week' and l.created_at >= date_trunc('week', now(), 'UTC')))
    )
    order by w.applications + w.contacts desc, w.views desc
    limit private.jobs_check_mail_left()
  ), added as (
    insert into private.employer_letters (user_id, kind)
    select p.user_id, 'week' from people p
    returning employer_letters.id, employer_letters.user_id
  ), jobs as materialized (
    select w.*, row_number() over (
      partition by w.user_id order by w.applications desc, w.contacts desc, w.views desc, w.job_id
    ) as place
    from private.week_jobs() w
    where w.views + w.contacts + w.applications > 0
  )
  select a.id, 'week'::text, p.email, p.name,
    jsonb_build_object(
      'views', p.views, 'contacts', p.contacts, 'applications', p.applications,
      'waiting', (
        select count(*) from public.job_applications x
        where x.employer_id = p.user_id and coalesce(x.status, 'pending') = 'pending' and x.answered_at is null
          and x.created_at > now() - interval '14 days'
      ),
      'jobs', (select count(*) from jobs j where j.user_id = p.user_id),
      'list', (
        select jsonb_agg(jsonb_build_object(
          'title', j.title, 'city', j.city, 'views', j.views, 'contacts', j.contacts, 'applications', j.applications
        ) order by j.place)
        from jobs j where j.user_id = p.user_id and j.place <= 5
      )
    )
  from added a join people p on p.user_id = a.user_id;
end;
$$;

-- Листи пішли або сервіс їх не прийняв: тоді знімаємо позначку, і наступного разу спробуємо ще
create function public.employer_letters_finish(letters uuid[], ok boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if ok then
    update private.employer_letters l set status = 'sent' where l.id = any (letters);
  else
    delete from private.employer_letters l where l.id = any (letters) and l.status = 'sending';
  end if;
end;
$$;

-- «Більше не надсилати» працює з будь-якого листа про вакансії
create or replace function public.stop_jobs_check_emails(letter uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  person uuid;
begin
  select x.user_id into person
  from (
    select e.id, e.user_id from private.jobs_check_emails e
    union all
    select l.id, l.user_id from private.employer_letters l
  ) x
  where x.id = letter;
  if person is null then
    return false;
  end if;
  insert into private.jobs_check_email_stops (user_id) values (person) on conflict do nothing;
  return true;
end;
$$;

-- Адмін-панель: вимикач і числа
create function public.admin_switch_employer_letters(turn_on boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can switch letters' using errcode = '42501';
  end if;
  update private.employer_letters_switch s set enabled = turn_on, changed_at = now() where s.enabled <> turn_on;
end;
$$;

create function public.get_employer_letter_stats()
returns table (
  enabled boolean, waiting_people bigint, waiting_applications bigint, week_people bigint,
  sent_waiting bigint, sent_week bigint, answered_after bigint, reminded bigint, sent_at timestamptz,
  stopped bigint, contact_people bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can see letters' using errcode = '42501';
  end if;
  return query
  select
    (select s.enabled from private.employer_letters_switch s),
    (select count(distinct w.employer_id) from private.waiting_applications() w join private.letter_people() p on p.user_id = w.employer_id),
    (select count(*) from private.waiting_applications() w join private.letter_people() p on p.user_id = w.employer_id),
    (select count(*) from private.week_people() w join private.letter_people() p on p.user_id = w.user_id),
    (select count(*) from private.employer_letters l where l.kind = 'waiting' and l.created_at > now() - interval '30 days'),
    (select count(*) from private.employer_letters l where l.kind = 'week' and l.created_at > now() - interval '30 days'),
    (
      select count(*) from private.reminded_applications r
      join private.employer_letters l on l.id = r.letter_id
      join public.job_applications a on a.id = r.application_id
      where l.created_at > now() - interval '30 days' and a.answered_at > l.created_at
    ),
    (
      select count(*) from private.reminded_applications r
      join private.employer_letters l on l.id = r.letter_id
      where l.created_at > now() - interval '30 days'
    ),
    (select max(l.created_at) from private.employer_letters l),
    (select count(*) from private.jobs_check_email_stops),
    (select count(distinct (t.job_id, t.user_id)) from private.contact_taps t where t.created_at > now() - interval '7 days');
end;
$$;

revoke execute on function private.letter_people() from public;
revoke execute on function private.waiting_applications() from public;
revoke execute on function private.week_jobs() from public;
revoke execute on function private.week_people() from public;
revoke execute on function public.employer_letters_take() from public, anon, authenticated;
revoke execute on function public.employer_letters_finish(uuid[], boolean) from public, anon, authenticated;
revoke execute on function public.admin_switch_employer_letters(boolean) from public, anon;
revoke execute on function public.get_employer_letter_stats() from public, anon;
grant execute on function public.employer_letters_take() to service_role;
grant execute on function public.employer_letters_finish(uuid[], boolean) to service_role;
grant execute on function public.admin_switch_employer_letters(boolean) to authenticated;
grant execute on function public.get_employer_letter_stats() to authenticated;

commit;

notify pgrst, 'reload schema';
