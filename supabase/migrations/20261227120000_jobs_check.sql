-- Нагадування роботодавцям: чи ще актуальні їхні вакансії.
-- Надсилає лише адмін з адмін-панелі. Одній людині не частіше ніж раз на 7 днів.

begin;

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('message', 'application', 'status_change', 'system', 'support_reply', 'employer_reply', 'jobs_check'));

-- Хто має вакансії, старші за 30 днів і без свіжого підтвердження
create function private.jobs_check_due()
returns table (user_id uuid, jobs bigint)
language sql stable set search_path = ''
as $$
  select j.user_id, count(*)
  from public.jobs j
  join auth.users u on u.id = j.user_id
  where coalesce(j.confirmed_at, j.created_at) < now() - interval '30 days'
  group by j.user_id;
$$;

-- Кому вже надсилали за останні 7 днів
create function private.jobs_check_asked(person uuid)
returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from public.notifications n
    where n.user_id = person and n.type = 'jobs_check' and n.created_at > now() - interval '7 days'
  );
$$;

revoke execute on function private.jobs_check_due() from public;
revoke execute on function private.jobs_check_asked(uuid) from public;

create function public.admin_send_jobs_check()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  sent integer;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can send reminders' using errcode = '42501';
  end if;
  -- Подвійне натискання не надішле двічі
  perform pg_advisory_xact_lock(hashtext('jobs_check'));

  -- Старе непрочитане нагадування замінюємо новим, щоб вони не накопичувались
  delete from public.notifications n
  using private.jobs_check_due() d
  where n.user_id = d.user_id and n.type = 'jobs_check' and not n.is_read
    and not private.jobs_check_asked(d.user_id);

  insert into public.notifications (user_id, title, message, type, is_read, metadata)
  select d.user_id,
    'Перевірте свої вакансії',
    'Чи ще шукаєте людей? Натисніть «Ще актуальна» або видаліть зайві.',
    'jobs_check',
    false,
    jsonb_build_object('jobs', d.jobs)
  from private.jobs_check_due() d
  where not private.jobs_check_asked(d.user_id);
  get diagnostics sent = row_count;
  return sent;
end;
$$;

-- Числа для адмін-панелі. sent, opened і confirmed рахуються від останнього надсилання
create function public.get_jobs_check_stats()
returns table (employers bigint, jobs bigint, ready bigint, sent_at timestamptz, sent bigint, opened bigint, confirmed bigint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  last_sent timestamptz;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can see reminders' using errcode = '42501';
  end if;
  select max(n.created_at) into last_sent from public.notifications n where n.type = 'jobs_check';
  return query
  select
    (select count(*) from private.jobs_check_due()),
    (select coalesce(sum(d.jobs), 0)::bigint from private.jobs_check_due() d),
    (select count(*) from private.jobs_check_due() d where not private.jobs_check_asked(d.user_id)),
    last_sent,
    (select count(*) from public.notifications n where n.type = 'jobs_check' and n.created_at = last_sent),
    (select count(*) from public.notifications n where n.type = 'jobs_check' and n.created_at = last_sent and n.is_read),
    (select count(*) from public.jobs j where j.confirmed_at >= last_sent);
end;
$$;

revoke execute on function public.admin_send_jobs_check() from public, anon;
revoke execute on function public.get_jobs_check_stats() from public, anon;
grant execute on function public.admin_send_jobs_check() to authenticated;
grant execute on function public.get_jobs_check_stats() to authenticated;

commit;

notify pgrst, 'reload schema';
