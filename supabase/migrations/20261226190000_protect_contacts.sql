-- Пошта й телефон людей більше не лежать у profiles, яку читають усі.
-- Вони переїжджають у profile_contacts: її бачить лише власник і адмін.
-- Старий код сайту не ламається: запис у profiles.email / profiles.phone
-- тригер сам перенаправляє в profile_contacts.

begin;

create schema if not exists private;

-- 1. Закрита таблиця з контактами
create table if not exists public.profile_contacts (
  id uuid primary key references public.profiles (id) on delete cascade deferrable initially deferred,
  email text,
  phone text,
  updated_at timestamptz not null default now()
);

alter table public.profile_contacts enable row level security;
revoke all on public.profile_contacts from anon, authenticated;
grant select on public.profile_contacts to authenticated;

create policy "Owner or admin reads contacts" on public.profile_contacts
  for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

-- 2. Контакти іншої людини: тільки після входу і тільки те, що вона дозволила показувати
create or replace function public.get_profile_contacts(profile_id uuid)
returns table (email text, phone text)
language sql stable security definer set search_path = ''
as $$
  select
    case when p.privacy_settings ->> 'showEmail' = 'true' then c.email end,
    case when p.privacy_settings ->> 'showPhone' = 'true' then c.phone end
  from public.profiles p
  join public.profile_contacts c on c.id = p.id
  where p.id = get_profile_contacts.profile_id
    and (select auth.uid()) is not null;
$$;
revoke execute on function public.get_profile_contacts(uuid) from public, anon;
grant execute on function public.get_profile_contacts(uuid) to authenticated;

-- 3. Тригер на profiles: ховає контакти і не дає самому собі поставити «Перевірений роботодавець»
create or replace function private.protect_profile()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is not null or new.phone is not null then
    insert into public.profile_contacts as c (id, email, phone)
    values (new.id, nullif(btrim(new.email), ''), nullif(btrim(new.phone), ''))
    on conflict (id) do update set
      email = case when new.email is null then c.email else excluded.email end,
      phone = case when new.phone is null then c.phone else excluded.phone end,
      updated_at = now();
    new.email := null;
    new.phone := null;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_verified_employer := false;
    else
      new.is_verified_employer := old.is_verified_employer;
    end if;
  end if;

  return new;
end;
$$;
revoke execute on function private.protect_profile() from public;

create trigger protect_profile before insert or update on public.profiles
  for each row execute function private.protect_profile();

-- Переносимо те, що вже є (дата зміни профілю лишається старою)
alter table public.profiles disable trigger on_profiles_updated;
update public.profiles set email = email where email is not null or phone is not null;
set constraints all immediate;
set constraints all deferred;
alter table public.profiles enable trigger on_profiles_updated;

-- 4. Сповіщення про статус раніше шукало людину за поштою у profiles
create or replace function public.notify_status_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  applicant_user_id uuid := coalesce(new.user_id, new.applicant_id);
  job_title_text text;
  status_text text;
begin
  if old.status is distinct from new.status and applicant_user_id is not null then
    select title into job_title_text from jobs where id = new.job_id;
    status_text := case new.status
      when 'accepted' then 'прийняв'
      when 'rejected' then 'відхилив'
      when 'viewed' then 'переглянув'
      else new.status
    end;
    insert into notifications (user_id, title, message, type, related_id, metadata)
    values (
      applicant_user_id,
      'Статус вашого відгуку змінено',
      'Роботодавець ' || status_text || ' ваш відгук на вакансію "' || coalesce(job_title_text, '') || '"',
      'status_change',
      new.id,
      jsonb_build_object('old_status', old.status, 'new_status', new.status, 'job_id', new.job_id)
    );
  end if;
  return new;
end;
$$;

-- 5. Фушки міг змінити будь-хто. Правило існувало лише заради лічильника переглядів
alter function public.increment_gigs_views() security definer set search_path = public;
drop policy "Allow trigger to update gigs views" on public.gigs;

-- 6. Таблиці телеграм-бота були відкриті всім. Бот ходить службовим ключем, на нього це не впливає
alter table public.telegram_users enable row level security;
alter table public.telegram_subscriptions enable row level security;
alter table public.telegram_job_notifications enable row level security;
alter table public.telegram_processed_jobs enable row level security;
revoke all on public.telegram_users, public.telegram_subscriptions,
  public.telegram_job_notifications, public.telegram_processed_jobs from anon, authenticated;

-- 7. Фото вакансій: змінити або видалити може тільки той, хто завантажив
drop policy "Authenticated users can delete own job images" on storage.objects;
drop policy "Authenticated users can update own job images" on storage.objects;
drop policy "Authenticated users can upload job images" on storage.objects;
create policy "Authenticated users can upload job images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Authenticated users can update own job images" on storage.objects
  for update to authenticated
  using (bucket_id = 'job-images' and owner_id = (select auth.uid())::text)
  with check (bucket_id = 'job-images' and owner_id = (select auth.uid())::text);
create policy "Authenticated users can delete own job images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'job-images' and owner_id = (select auth.uid())::text);

-- 8. Сповіщення може надіслати лише роботодавець і лише людині, яка відгукнулась на його вакансію
drop policy "Authenticated users can insert notifications" on public.notifications;
create policy "Employers notify their applicants" on public.notifications
  for insert to authenticated
  with check (exists (
    select 1 from public.job_applications a
    where a.id = notifications.related_id
      and a.employer_id = (select auth.uid())
      and notifications.user_id in (a.applicant_id, a.user_id)
  ));

-- 9. Хто що переглядав: сайту досить цих стовпців, user_id більше не видно
revoke select on public.unique_views from anon, authenticated;
grant select (id, visitor_id, item_id, item_type) on public.unique_views to anon, authenticated;

-- 10. Статистика кампаній тільки для входу
revoke execute on function public.get_campaign_stats() from public, anon;
grant execute on function public.get_campaign_stats() to authenticated;

commit;

notify pgrst, 'reload schema';
