import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { JOB_FIELDS } from '../utils/jobFields';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import Icon3D from './Icon3D';
import Modal from './Modal';
import { Page, PageEmpty, PageError, PageLogin, PageSkeleton, SearchField, Tabs } from './page/parts';
import { mainButton, softButton } from './profile/ProfileText';
import { shortDate } from '../utils/dateUtils';
import { jobCheckedAt } from '../seo/config';
import { industryLook } from '../utils/industryLook';
import { plural } from '../utils/plural';
import { salaryParts } from '../utils/salary';
import { useDetailLink } from '../utils/useDetailLink';

const HOUR = 60 * 60 * 1000;
const TOP_DURATION = 72 * HOUR;
const PAGE = 12;
const ASK_AFTER = 30 * 24 * HOUR;

const topLeft = (job) =>
  job.is_top && job.top_at ? Math.max(0, new Date(job.top_at).getTime() + TOP_DURATION - Date.now()) : 0;

// Через місяць після публікації чи підтвердження питаємо, чи людей ще шукають
const isDue = (job) => Date.now() - jobCheckedAt(job) > ASK_AFTER;

const leftText = (ms) => {
  const hours = Math.ceil(ms / HOUR);
  if (hours <= 24) return `${hours} ${plural(hours, 'година', 'години', 'годин')}`;
  const days = Math.ceil(hours / 24);
  return `${days} ${plural(days, 'день', 'дні', 'днів')}`;
};

// Спочатку ті, що в топі, далі новіші
const byTop = (a, b) =>
  Number(topLeft(b) > 0) - Number(topLeft(a) > 0) || new Date(b.created_at) - new Date(a.created_at);

function Stat({ icon, value, label, note, to, className = '' }) {
  const Tag = to ? Link : 'div';
  return (
    <Tag
      {...(to && { to })}
      className={`group relative flex min-w-0 items-center gap-2 rounded-[20px] bg-[#F2FAF7] p-2.5 pr-2 max-[359px]:gap-1.5 max-[359px]:px-2 ${
        to ? 'press transition hover:-translate-y-0.5 hover:bg-[#DDF7EC]' : ''
      } ${className}`}
    >
      <Icon3D name={icon} className="h-10 w-10 shrink-0 max-[359px]:h-8 max-[359px]:w-8" />
      <span className="min-w-0 leading-tight">
        <span className="block text-xl font-bold tabular-nums">{value}</span>
        <span className="block text-[15px] text-[#48655C] max-[399px]:text-[14px] max-[359px]:text-[12.5px] max-[359px]:tracking-tight">{label}</span>
      </span>
      {note && (
        <span className="absolute -top-2 right-2.5 rounded-full bg-[#E93F62] px-2.5 py-0.5 text-sm font-bold text-white">
          {note}
        </span>
      )}
    </Tag>
  );
}

function JobRow({ job, replies, contacts, busy, onTop, onConfirm, onDelete }) {
  const { state } = useDetailLink('');
  const { icon, tone } = industryLook(job.industry);
  const { amount, period } = salaryParts(job.salary);
  const left = topLeft(job);
  const count = replies?.all || 0;

  return (
    <article className="flex h-full min-w-0 flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className={`grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[21px] ${tone}`}>
          <Icon3D name={icon} className="h-[60px] w-[60px]" />
        </span>
        <div className="min-w-0 flex-1 leading-snug">
          <h2 className="line-clamp-2 text-[19px] font-bold leading-tight [overflow-wrap:anywhere]">
            <Link to={`/job/${job.id}`} state={state} className="card-title">
              {job.title}
            </Link>
          </h2>
          <p className="mt-1 text-[17px]">
            <span className="font-bold text-emerald-700">{amount || 'За домовленістю'}</span>{' '}
            <span className="text-[15px] text-[#48655C]">{period}</span>
          </p>
          <p className="mt-0.5 text-[15px] text-[#48655C]">
            {[job.city, shortDate(job.created_at).toLowerCase()].filter(Boolean).join(', ')}
          </p>
          {job.confirmed_at && !isDue(job) && (
            <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-emerald-700">
              <Check size={17} strokeWidth={2.6} className="shrink-0" />
              Актуальна, {shortDate(job.confirmed_at).toLowerCase()}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDelete(job)}
          aria-label={`Видалити «${job.title}»`}
          title="Видалити"
          className="press -mr-1.5 -mt-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#48655C] transition hover:bg-[#FFF1F3] hover:text-[#B4233B]"
        >
          <Trash2 size={19} />
        </button>
      </div>

      <div className="mt-auto grid grid-cols-2 gap-2.5">
        <Stat
          icon="eye"
          value={job.views || 0}
          label={plural(job.views || 0, 'перегляд', 'перегляди', 'переглядів')}
        />
        <Stat
          icon="people"
          value={count}
          label={plural(count, 'відгук', 'відгуки', 'відгуків')}
          note={replies?.pending > 0 && `${replies.pending} ${plural(replies.pending, 'новий', 'нові', 'нових')}`}
          to={count > 0 ? `/applications/inbox?job=${job.id}` : undefined}
        />
        {contacts > 0 && (
          <Stat
            icon="talk"
            value={contacts}
            label={`${plural(contacts, 'людина натиснула', 'людини натиснули', 'людей натиснули')} ваш контакт`}
            className="col-span-2"
          />
        )}
      </div>

      {isDue(job) && (
        <div role="group" aria-label={`Чи актуальна «${job.title}»`} className="rounded-[20px] bg-[#DDF7EC] p-3.5">
          <p className="px-1 text-[17px] font-bold leading-tight">Ще шукаєте людей?</p>
          <div className="mt-3 grid grid-cols-[1.25fr_1fr] gap-2 max-[359px]:grid-cols-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(job)}
              className="press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[16px] bg-emerald-700 px-2 text-base font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Check size={18} strokeWidth={2.6} className="shrink-0" />
              Ще актуальна
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(job)}
              className="press min-h-12 rounded-[16px] bg-white px-2 text-base font-semibold transition hover:bg-[#F2FAF7] disabled:opacity-60"
            >
              Уже ні
            </button>
          </div>
        </div>
      )}

      {left > 0 ? (
        <div className="relative overflow-hidden rounded-[20px] bg-[#FFE9B0]">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-[#FFD75E]"
            style={{ width: `${(left / TOP_DURATION) * 100}%` }}
          />
          <div className="relative flex min-h-[56px] items-center gap-2.5 py-1.5 pl-3 pr-2">
            <Icon3D name="crown" className="h-10 w-10 shrink-0" />
            <span className="min-w-0 flex-1 text-base font-bold leading-tight">В топі ще {leftText(left)}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => onTop(job, false)}
              className="press min-h-11 rounded-full bg-white/75 px-4 text-[15px] font-semibold transition hover:bg-white disabled:opacity-60"
            >
              Прибрати
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => onTop(job, true)}
          className="press group flex min-h-[56px] items-center justify-center gap-2 rounded-[20px] bg-[#EAF7F1] px-4 text-base font-semibold text-emerald-800 transition hover:bg-[#FFE9B0] hover:text-[#5B3A00] disabled:opacity-60"
        >
          <Icon3D name="rocket" className="h-10 w-10" />
          {busy ? 'Піднімаємо' : 'Підняти в топ на 3 дні'}
        </button>
      )}
    </article>
  );
}

function MyJobs({ onAddPost }) {
  const { user, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const calm = useReducedMotion();

  const [jobs, setJobs] = useState(null);
  const [failed, setFailed] = useState(false);
  const [replies, setReplies] = useState({});
  const [contacts, setContacts] = useState({});
  const [params, setParams] = useSearchParams();
  const wantsDue = params.get('show') === 'due';
  const [tab, setTab] = useState(wantsDue ? 'due' : 'all');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [busyId, setBusyId] = useState(null);
  const [asked, setAsked] = useState(null);
  const [asking, setAsking] = useState(false);
  const [askingAll, setAskingAll] = useState(false);
  // Число в заголовку не стає нулем, поки вікно закривається
  const [allCount, setAllCount] = useState(0);

  const userId = user?.id;
  const load = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    const [own, sent, taps] = await Promise.all([
      supabase.from('jobs').select(JOB_FIELDS).eq('user_id', userId),
      supabase.from('job_applications').select('job_id, status').eq('employer_id', userId),
      supabase.rpc('get_my_contact_counts'),
    ]);
    if (own.error) {
      console.error('My jobs load error:', own.error);
      setFailed(true);
      return;
    }
    const byJob = {};
    (sent.data || []).forEach(({ job_id: id, status }) => {
      byJob[id] ??= { all: 0, pending: 0 };
      byJob[id].all += 1;
      if (!status || status === 'pending') byJob[id].pending += 1;
    });
    setReplies(byJob);
    if (taps.error) console.error('Contact counts error:', taps.error);
    setContacts(Object.fromEntries((taps.data || []).map(({ job_id: id, people }) => [id, people])));
    setJobs((own.data || []).sort(byTop));
  }, [userId]);

  useEffect(() => {
    load();
    // Нова вакансія з вікна публікації з'являється одразу
    window.addEventListener('refresh-jobs', load);
    return () => window.removeEventListener('refresh-jobs', load);
  }, [load]);

  // Зі сповіщення сюди ведуть одразу на вакансії, які треба підтвердити
  useEffect(() => {
    if (!jobs || !wantsDue) return;
    setTab(jobs.some(isDue) ? 'due' : 'all');
    setSearch('');
    setParams({}, { replace: true });
  }, [jobs, wantsDue, setParams]);

  const setTop = async (job, on) => {
    setBusyId(job.id);
    const change = on ? { is_top: true, top_at: new Date().toISOString() } : { is_top: false, top_at: null };
    const { error } = await supabase.from('jobs').update(change).eq('id', job.id);
    setBusyId(null);
    if (error) {
      console.error('Top update error:', error);
      showToast('Не вдалося змінити. Спробуйте ще раз', 'error', 3500);
      return;
    }
    setJobs((list) => list.map((item) => (item.id === job.id ? { ...item, ...change } : item)).sort(byTop));
    window.dispatchEvent(new CustomEvent('refresh-jobs'));
    showToast(on ? `«${job.title}» у топі на 3 дні` : 'Вакансію прибрано з топу', 'success', on ? 4000 : 2500);
  };

  // Дату ставить база, а не сайт, тож беремо ту, що вона повернула
  const confirmJobs = async (list) => {
    setBusyId(list.length > 1 ? 'all' : list[0].id);
    const { data, error } = await supabase
      .from('jobs')
      .update({ confirmed_at: new Date().toISOString() })
      .eq('user_id', userId)
      .in('id', list.map(({ id }) => id))
      .select('id, confirmed_at');
    setBusyId(null);
    if (error || !data.length) {
      console.error('Job confirm error:', error || 'Nothing changed');
      showToast('Не вдалося підтвердити. Спробуйте ще раз', 'error', 3500);
      return;
    }
    setAskingAll(false);
    if (due.length === data.length) setTab((now) => (now === 'due' ? 'all' : now));
    const dates = new Map(data.map((row) => [row.id, row.confirmed_at]));
    setJobs((old) =>
      old.map((item) => (dates.has(item.id) ? { ...item, confirmed_at: dates.get(item.id) } : item)),
    );
    showToast(
      data.length > 1
        ? `Дякуємо! Підтверджено ${data.length} ${plural(data.length, 'вакансію', 'вакансії', 'вакансій')}`
        : 'Дякуємо! Люди побачать, що вакансія актуальна',
      'success',
      3500,
    );
  };

  const remove = async () => {
    setBusyId(asked.id);
    const { error } = await supabase.from('jobs').delete().eq('id', asked.id);
    setBusyId(null);
    if (error) {
      console.error('Job delete error:', error);
      showToast('Не вдалося видалити. Спробуйте ще раз', 'error', 3500);
      return;
    }
    setAsking(false);
    setJobs((list) => list.filter((item) => item.id !== asked.id));
    window.dispatchEvent(new CustomEvent('refresh-jobs'));
    showToast('Вакансію видалено', 'success', 2500);
  };

  const total = jobs?.length || 0;
  const views = (jobs || []).reduce((sum, job) => sum + (Number(job.views) || 0), 0);
  const inTop = (jobs || []).filter((job) => topLeft(job) > 0);
  const answered = (jobs || []).filter((job) => replies[job.id]);
  // Найдавніші першими: про них питаємо насамперед
  const due = (jobs || []).filter(isDue).sort((a, b) => jobCheckedAt(a) - jobCheckedAt(b));
  const query = search.trim().toLowerCase();
  const found = ({ all: jobs || [], due, top: inTop, replies: answered }[tab] || []).filter(
    (job) => !query || [job.title, job.city, job.company].some((text) => text?.toLowerCase().includes(query)),
  );

  const text = total
    ? `${total} ${plural(total, 'вакансія', 'вакансії', 'вакансій')}, ${views} ${plural(views, 'перегляд', 'перегляди', 'переглядів')}`
    : 'Ваші оголошення про роботу';

  let content;
  if (!user && !authLoading) {
    content = <PageLogin image="work-big" text="Після входу тут будуть ваші вакансії, перегляди й відгуки." />;
  } else if (failed) {
    content = <PageError onRetry={load} />;
  } else if (!jobs) {
    content = <PageSkeleton />;
  } else if (!total) {
    content = (
      <PageEmpty
        image="work-big"
        title="Вакансій ще немає"
        text="Додайте першу. Це займе кілька хвилин, і люди одразу побачать її на сайті."
        action="Дати вакансію"
        onAction={onAddPost}
      />
    );
  } else {
    content = (
      <>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {total > 5 && (
            <SearchField
              label="Пошук у моїх вакансіях"
              placeholder="Посада або місто"
              value={search}
              onChange={setSearch}
              className="flex-[1_1_240px]"
            />
          )}
          <button
            type="button"
            onClick={onAddPost}
            className={`${mainButton} !min-h-[54px] !rounded-full max-sm:w-full`}
          >
            <Plus size={19} strokeWidth={2.3} />
            Нова вакансія
          </button>
        </div>
        {(due.length > 0 || inTop.length > 0 || answered.length > 0) && (
          <Tabs
            label="Які вакансії показати"
            value={tab}
            onChange={setTab}
            options={[
              { id: 'all', label: 'Усі', icon: 'work', count: total },
              { id: 'due', label: 'Чи ще актуальні', icon: 'clock', count: due.length },
              { id: 'replies', label: 'З відгуками', icon: 'people', count: answered.length },
              { id: 'top', label: 'У топі', icon: 'crown', count: inTop.length },
            ]}
          />
        )}
        {tab === 'due' && due.length > 1 && !query && (
          <section className="deep-panel mt-5 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[28px] p-5 text-white sm:px-7">
            <Icon3D name="clock" className="h-16 w-16 shrink-0" />
            <div className="min-w-0 flex-[1_1_220px]">
              <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em]">Ще шукаєте людей?</h2>
              <p className="mt-1.5 text-base leading-snug text-[#D9F5EC]">
                Видаліть зайві вакансії, а решту підтвердьте одним натисканням.
              </p>
            </div>
            <button
              type="button"
              disabled={busyId === 'all'}
              onClick={() => {
                setAllCount(due.length);
                setAskingAll(true);
              }}
              className="press inline-flex min-h-[54px] items-center justify-center gap-2 rounded-[18px] bg-[#FFD75E] px-6 text-base font-bold text-ink transition hover:bg-[#FFE28A] disabled:opacity-60 max-sm:w-full"
            >
              <Check size={19} strokeWidth={2.6} className="shrink-0" />
              Підтвердити всі {due.length}
            </button>
          </section>
        )}
        {found.length === 0 && (
          <p className="py-14 text-center text-lg font-semibold">
            {query ? `Нічого не знайшли за «${search}»` : 'Тут поки порожньо'}
          </p>
        )}
        <div className="mt-5 grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {found.slice(0, shown).map((job) => (
              <motion.div
                key={job.id}
                layout={!calm}
                initial={{ opacity: 0, scale: calm ? 1 : 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: calm ? 1 : 0.86, transition: { duration: 0.2 } }}
                transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                className="min-w-0"
              >
                <JobRow
                  job={job}
                  replies={replies[job.id]}
                  contacts={contacts[job.id] || 0}
                  busy={busyId === job.id || busyId === 'all'}
                  onTop={setTop}
                  onConfirm={(item) => confirmJobs([item])}
                  onDelete={(item) => {
                    setAsked(item);
                    setAsking(true);
                  }}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {found.length > shown && (
          <button
            type="button"
            onClick={() => setShown((count) => count + PAGE)}
            className={`${softButton} mx-auto mt-6 !flex !min-h-[54px] !px-7`}
          >
            Показати ще {Math.min(PAGE, found.length - shown)}
          </button>
        )}
      </>
    );
  }

  return (
    <Page title="Мої вакансії" text={text} image={total > 0 && 'work-big'}>
      {content}
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        icon={Trash2}
        tone="bg-[#FFE4E9] text-[#B4233B]"
        title="Видалити вакансію?"
        width="sm:max-w-[460px]"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAsking(false)}
              className={`${softButton} !min-h-[54px] !rounded-[18px]`}
            >
              Залишити
            </button>
            <button
              type="button"
              disabled={busyId === asked?.id}
              onClick={remove}
              className="press min-h-[54px] rounded-[18px] bg-[#C22F49] px-4 text-base font-semibold text-white transition hover:bg-[#A8233C] disabled:opacity-60"
            >
              {busyId && busyId === asked?.id ? 'Видаляємо' : 'Видалити'}
            </button>
          </div>
        }
      >
        <p className="text-[17px] leading-relaxed">
          «{asked?.title}» зникне з сайту. Повернути її не вийде.
        </p>
      </Modal>
      <Modal
        open={askingAll}
        onClose={() => busyId !== 'all' && setAskingAll(false)}
        icon={Check}
        title={`Підтвердити ${allCount} ${plural(allCount, 'вакансію', 'вакансії', 'вакансій')}?`}
        width="sm:max-w-[460px]"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busyId === 'all'}
              onClick={() => setAskingAll(false)}
              className={`${softButton} !min-h-[54px] !rounded-[18px]`}
            >
              Ще перегляну
            </button>
            <button
              type="button"
              disabled={busyId === 'all'}
              onClick={() => confirmJobs(due)}
              className={`${mainButton} press !min-h-[54px] !px-3`}
            >
              {busyId === 'all' ? 'Підтверджуємо' : 'Підтвердити'}
            </button>
          </div>
        }
      >
        <p className="text-[17px] leading-relaxed">
          Люди побачать на них позначку «Актуальна». Підтверджуйте, лише якщо справді шукаєте працівників на кожну.
        </p>
      </Modal>
    </Page>
  );
}

export default MyJobs;
