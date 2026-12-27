-- «Готова вакансія»: адмін готує її з присланого тексту, роботодавець відкриває за посиланням і публікує у своєму акаунті.
-- Усередині є телефон людини, тому список бачить лише адмін, а за посиланням відкривається тільки одна вакансія.

begin;

create table public.job_offers (
  code text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  form jsonb not null check (jsonb_typeof(form) = 'object' and length(form::text) < 20000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  published_at timestamptz,
  job_id uuid references public.jobs (id) on delete set null
);
create index job_offers_job_id_idx on public.job_offers (job_id);
create index job_offers_created_by_idx on public.job_offers (created_by);

alter table public.job_offers enable row level security;
revoke all on public.job_offers from anon, authenticated;
grant select, insert (form), delete on public.job_offers to authenticated;

create policy "Admins read job offers" on public.job_offers for select to authenticated
  using ((select public.is_admin()));
create policy "Admins add job offers" on public.job_offers for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins delete job offers" on public.job_offers for delete to authenticated
  using ((select public.is_admin()));

-- Відкрити вакансію може лише той, хто має її посилання. Воно діє 60 днів
create function public.open_job_offer(offer text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  found_offer public.job_offers;
begin
  select * into found_offer from public.job_offers o
  where o.code = offer and o.created_at > now() - interval '60 days';
  if not found then
    return null;
  end if;
  if found_offer.published_at is not null then
    return jsonb_build_object('published', true, 'job_id', found_offer.job_id);
  end if;
  -- Адмін перевіряє посилання сам: це не рахуємо
  if found_offer.opened_at is null and not coalesce(public.is_admin(), false) then
    update public.job_offers o set opened_at = now() where o.code = offer;
  end if;
  return jsonb_build_object('form', found_offer.form);
end;
$$;

-- Вакансію опубліковано: запам'ятовуємо яку, а телефон і решту тексту тут більше не тримаємо
create function public.finish_job_offer(offer text, job uuid)
returns void
language sql security definer set search_path = ''
as $$
  update public.job_offers o
  set published_at = now(),
      job_id = job,
      form = jsonb_build_object('title', o.form -> 'title', 'city', o.form -> 'city')
  where o.code = offer
    and o.published_at is null
    and exists (select 1 from public.jobs j where j.id = job and j.user_id = (select auth.uid()));
$$;

revoke execute on function public.open_job_offer(text) from public;
revoke execute on function public.finish_job_offer(text, uuid) from public, anon;
grant execute on function public.open_job_offer(text) to anon, authenticated;
grant execute on function public.finish_job_offer(text, uuid) to authenticated;

commit;
