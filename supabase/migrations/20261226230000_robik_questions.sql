-- Скільки разів писали Робіку. Самих повідомлень не зберігаємо: лише час і випадковий номер браузера
begin;

create table public.robik_questions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id text not null check (char_length(visitor_id) between 1 and 64)
);
alter table public.robik_questions enable row level security;

revoke all on public.robik_questions from anon, authenticated;
grant insert (visitor_id) on public.robik_questions to anon, authenticated;
grant select on public.robik_questions to authenticated;

create policy "Anyone can count a question" on public.robik_questions for insert to anon, authenticated
  with check (true);
create policy "Admins read questions" on public.robik_questions for select to authenticated
  using ((select public.is_admin()));

-- Підсумок для адмін-панелі, день за чеським часом. Права таблиці діють: бачить лише адмін
create function public.get_robik_stats()
returns table (total bigint, today bigint, people bigint)
language sql stable security invoker set search_path = ''
as $$
  select count(*),
    count(*) filter (where q.created_at >= ((now() at time zone 'Europe/Prague')::date)::timestamp at time zone 'Europe/Prague'),
    count(distinct q.visitor_id)
  from public.robik_questions q;
$$;
revoke execute on function public.get_robik_stats() from public, anon;
grant execute on function public.get_robik_stats() to authenticated;

commit;
