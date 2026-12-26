-- Чесні дати вакансій.
-- updated_at міняється навіть від перегляду, тому Google отримував неправдиву дату зміни.
-- edited_at: коли справді змінили текст або умови. confirmed_at: коли роботодавець натиснув «Ще актуальна».
-- Обидві дати ставить лише база, підробити їх із сайту не можна.

begin;

alter table public.jobs
  add column if not exists edited_at timestamptz,
  add column if not exists confirmed_at timestamptz;

create or replace function private.job_dates()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  -- службові поля: їхня зміна не є зміною оголошення
  service constant text[] := array['views', 'updated_at', 'created_at', 'fts', 'normalized_city',
    'is_top', 'top_at', 'is_vip', 'isVip', 'edited_at', 'confirmed_at'];
begin
  if tg_op = 'INSERT' then
    new.edited_at := null;
    new.confirmed_at := null;
    return new;
  end if;

  new.edited_at := case
    when (to_jsonb(new) - service) is distinct from (to_jsonb(old) - service) then now()
    else old.edited_at
  end;
  new.confirmed_at := case
    when new.confirmed_at is not null and new.confirmed_at is distinct from old.confirmed_at then now()
    else old.confirmed_at
  end;
  return new;
end;
$$;
revoke execute on function private.job_dates() from public;

drop trigger if exists job_dates on public.jobs;
create trigger job_dates before insert or update on public.jobs
  for each row execute function private.job_dates();

commit;

notify pgrst, 'reload schema';
