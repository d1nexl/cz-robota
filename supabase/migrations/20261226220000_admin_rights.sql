-- Адмін-панель показувала «готово», але база мовчки не давала адміну міняти чужі оголошення.
-- Тут права для адмінів, скарги на фушки, файли до звернень і повне видалення людини.

begin;

-- 1. Скарги можна подавати і на фушки
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('job', 'gig', 'resume', 'user', 'review'));

-- 2. Адмін піднімає в топ і видаляє будь-яке оголошення
create policy "Admins update any job" on public.jobs for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins update any resume" on public.resumes for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete any resume" on public.resumes for delete to authenticated
  using ((select public.is_admin()));
create policy "Admins update any gig" on public.gigs for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete any gig" on public.gigs for delete to authenticated
  using ((select public.is_admin()));
create policy "Admins delete campaign links" on public.campaign_links for delete to authenticated
  using ((select public.is_admin()));

-- 3. Повне видалення людини разом із входом. Адміна так видалити не можна
create or replace function public.admin_delete_user(target uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can delete users' using errcode = '42501';
  end if;
  if exists (select 1 from public.admins a where a.user_id = target) then
    raise exception 'Admins cannot be deleted' using errcode = '42501';
  end if;
  update public.reports set reviewed_by = null where reviewed_by = target;
  delete from public.admin_logs where admin_id = target;
  delete from public.job_applications where user_id = target;
  delete from auth.users where id = target;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- 4. Файли до звернень: закрите сховище, бачать лише автор і адмін
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-attachments', 'support-attachments', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'application/pdf',
        'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "Users upload own support files" on storage.objects for insert to authenticated
  with check (bucket_id = 'support-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owner or admin reads support files" on storage.objects for select to authenticated
  using (bucket_id = 'support-attachments'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

create policy "Users add files to own tickets" on public.support_attachments for insert to authenticated
  with check (exists (select 1 from public.support_tickets t
    where t.id = support_attachments.ticket_id and t.user_id = (select auth.uid())));
create policy "Users view files of own tickets" on public.support_attachments for select to authenticated
  using (exists (select 1 from public.support_tickets t
    where t.id = support_attachments.ticket_id and t.user_id = (select auth.uid())));

-- 5. Людина відповідає у зверненні лише від свого імені, а не як «підтримка»
drop policy "Users can insert replies on own tickets" on public.support_replies;
create policy "Users can insert replies on own tickets" on public.support_replies for insert to authenticated
  with check (author_id = (select auth.uid()) and author_type = 'user'
    and exists (select 1 from public.support_tickets t
      where t.id = support_replies.ticket_id and t.user_id = (select auth.uid())));

-- 6. Відповідь підтримки приходить у дзвіночок
create policy "Admins notify about support replies" on public.notifications for insert to authenticated
  with check (type = 'support_reply' and (select public.is_admin()));

commit;

-- 7. Перегляди й різні відвідувачі по днях за чеським часом. Права таблиці діють: бачить лише адмін
create or replace function public.get_daily_visits(days integer default 7)
returns table (day date, visits bigint, visitors bigint)
language sql stable security invoker set search_path = ''
as $$
  select (v.created_at at time zone 'Europe/Prague')::date, count(*), count(distinct v.visitor_id)
  from public.page_visits v
  where v.created_at >= ((now() at time zone 'Europe/Prague')::date - (days - 1))::timestamp at time zone 'Europe/Prague'
  group by 1
  order by 1;
$$;
revoke execute on function public.get_daily_visits(integer) from public, anon;
grant execute on function public.get_daily_visits(integer) to authenticated;
