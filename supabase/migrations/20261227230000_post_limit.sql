-- Захист від спаму: одна людина додає не більше 30 вакансій, 10 резюме і 10 підробітків за добу.
-- Дату публікації тепер ставить база, а не браузер.
-- Найбільше, що досі хтось додав за день: 18 вакансій. Адміна обмеження не стосується.

begin;

create or replace function private.post_limit()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  top constant integer := tg_argv[0]::integer;
  today integer;
begin
  -- Без auth.uid() працює лише сама база або серверний ключ
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  -- Дату ставить база: старою датою обмеження не обійти
  new.created_at := now();
  -- Кілька запитів одночасно не обійдуть підрахунок
  perform pg_advisory_xact_lock(hashtext('post_limit' || auth.uid()::text));
  execute format('select count(*) from public.%I where user_id = $1 and created_at > now() - interval ''1 day''', tg_table_name)
    into today using auth.uid();
  if today >= top then
    raise exception 'daily limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.post_limit() from public;

create trigger post_limit before insert on public.jobs
  for each row execute function private.post_limit(30);
create trigger post_limit before insert on public.resumes
  for each row execute function private.post_limit(10);
create trigger post_limit before insert on public.gigs
  for each row execute function private.post_limit(10);

commit;
