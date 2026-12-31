import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, MessageCircle, Send, X, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import { Avatar } from './AccountMenu';
import Icon3D from './Icon3D';
import { field } from './detail/ApplyModal';
import ContactLinks from './page/ContactLinks';
import { Bubble, Page, PageEmpty, PageError, PageLogin, PageSkeleton, Tabs } from './page/parts';
import { mainButton, softButton } from './profile/ProfileText';
import { shortDate } from '../utils/dateUtils';
import { plural } from '../utils/plural';

const STATUS = {
  pending: { icon: 'star', label: 'Новий', tone: 'bg-[#FFF0C2] text-[#6B4100]' },
  viewed: { icon: 'eye', label: 'Переглянуто', tone: 'bg-[#E4F1FD] text-[#0B4A6F]' },
  accepted: { icon: 'ok', label: 'Підходить', tone: 'bg-[#CFF5E4] text-emerald-900' },
  rejected: { icon: 'no', label: 'Не підходить', tone: 'bg-[#EFF3F1] text-[#48655C]' },
};

const DONE = {
  viewed: 'Позначено як переглянуте',
  accepted: 'Кандидат дізнається, що підходить вам',
  rejected: 'Кандидату надійде ввічлива відмова',
};

const READY = [
  'Добрий день! Коли вам зручно поговорити по телефону?',
  'Добрий день! Коли ви можете почати працювати?',
  'Добрий день! Чи маєте документи для роботи в Чехії?',
];

const statusOf = (app) => (STATUS[app.status] ? app.status : 'pending');

function Reply({ name, onSend, onClose }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  useEffect(() => ref.current?.focus(), []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const sent = await onSend(text.trim());
    if (!sent) setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid gap-2.5 rounded-[24px] bg-[#F2FAF7] p-3">
      {!text && (
        <div className="scroll-row -mx-3 flex gap-2 overflow-x-auto px-3">
          {READY.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => {
                setText(line);
                ref.current?.focus();
              }}
              className="choice choice--small choice--card shrink-0"
            >
              {line.replace('Добрий день! ', '')}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={ref}
        rows={3}
        aria-label={`Повідомлення для ${name}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Напишіть кандидату"
        className={`${field} resize-y !bg-white py-3 !text-base !font-normal leading-relaxed`}
      />
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !text.trim()} className={`${mainButton} flex-1`}>
          <Send size={18} />
          {busy ? 'Надсилаємо' : 'Надіслати'}
        </button>
        <button type="button" onClick={onClose} className={`${softButton} !min-h-[52px] !rounded-[18px] !bg-white`}>
          Скасувати
        </button>
      </div>
    </form>
  );
}

function Candidate({ app, avatar, busy, onStatus, onReply }) {
  const [writing, setWriting] = useState(false);
  const status = statusOf(app);
  const { icon, label, tone } = STATUS[status];
  const name = app.applicant_name || 'Кандидат';
  const profileId = app.applicant_id || app.user_id;

  const contacts = [
    app.applicant_phone && { type: app.contact_method || 'phone', value: app.applicant_phone },
    app.applicant_email && { type: 'email', value: app.applicant_email },
  ].filter(Boolean);

  return (
    <article className="flex h-full min-w-0 flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-6">
      <div className="flex items-start gap-3.5">
        <Avatar name={name} src={avatar} className="h-16 w-16 text-[21px]" />
        <div className="min-w-0 flex-1 leading-snug">
          <h2 className="text-[20px] font-bold leading-tight [overflow-wrap:anywhere]">
            {profileId ? (
              <Link to={`/profile/${profileId}`} className="card-title">
                {name}
              </Link>
            ) : (
              name
            )}
          </h2>
          <p className="mt-1 line-clamp-2 text-[15px] text-[#48655C]">
            {shortDate(app.created_at)}, на вакансію{' '}
            {app.job_id ? (
              <Link to={`/job/${app.job_id}`} className="font-semibold text-emerald-700 hover:underline">
                {app.job_title}
              </Link>
            ) : (
              app.job_title
            )}
          </p>
        </div>
      </div>

      <span className={`-mt-1 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full py-0.5 pl-1.5 pr-3.5 text-[15px] font-bold ${tone}`}>
        <Icon3D name={icon} className="h-7 w-7" />
        {label}
      </span>

      {(app.message || app.employer_reply) && (
        <div className="grid gap-3">
          {app.message && <Bubble who={name.split(' ')[0]}>{app.message}</Bubble>}
          {app.employer_reply && (
            <Bubble own who="Ви" date={shortDate(app.replied_at)}>
              {app.employer_reply}
            </Bubble>
          )}
        </div>
      )}

      <ContactLinks contacts={contacts} onOpen={() => status === 'pending' && onStatus(app, 'viewed', true)} />

      <div className="mt-auto grid gap-2.5">
        {writing ? (
          <Reply
            name={name}
            onClose={() => setWriting(false)}
            onSend={async (text) => {
              const sent = await onReply(app, text);
              if (sent) setWriting(false);
              return sent;
            }}
          />
        ) : (
          <button type="button" onClick={() => setWriting(true)} className={`${softButton} !min-h-[52px] !rounded-[18px]`}>
            <MessageCircle size={19} />
            {app.employer_reply ? 'Написати ще раз' : 'Написати кандидату'}
          </button>
        )}
        <div role="group" aria-label="Ваше рішення" className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy}
            aria-pressed={status === 'accepted'}
            onClick={() => status !== 'accepted' && onStatus(app, 'accepted')}
            className="choice choice--decide justify-center"
          >
            <Check size={19} strokeWidth={2.6} className="choice__icon" />
            Підходить
          </button>
          <button
            type="button"
            disabled={busy}
            aria-pressed={status === 'rejected'}
            onClick={() => status !== 'rejected' && onStatus(app, 'rejected')}
            className="choice choice--decide choice--no justify-center"
          >
            <X size={19} strokeWidth={2.6} className="choice__icon" />
            Не підходить
          </button>
        </div>
        {status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(app, 'viewed')}
            className="press min-h-11 rounded-full text-[15px] font-semibold text-[#48655C] transition hover:text-emerald-700"
          >
            Вирішу пізніше, позначити переглянутим
          </button>
        )}
      </div>
    </article>
  );
}

function EmployerApplications() {
  const { user, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const calm = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const [apps, setApps] = useState(null);
  const [avatars, setAvatars] = useState({});
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const userId = user?.id;
  const load = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    const { data, error } = await supabase
      .from('job_applications')
      .select('*')
      .eq('employer_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Candidates load error:', error);
      setFailed(true);
      return;
    }
    setApps(data || []);
    const ids = [...new Set((data || []).map((app) => app.applicant_id).filter(Boolean))];
    if (!ids.length) return;
    const { data: people } = await supabase.from('profiles').select('id, avatar_url').in('id', ids);
    setAvatars(Object.fromEntries((people || []).map((person) => [person.id, person.avatar_url])));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const change = (id, patch) =>
    setApps((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  // Лист кандидату. Якщо не дійшов, рішення на сайті вже збережене
  const mail = async (type, applicationId) => {
    const { error } = await supabase.functions.invoke('send-status-email', { body: { type, applicationId } });
    if (error) console.error('Status email error:', error);
  };

  // Сповіщення кандидату в дзвіночку
  const notify = async (app, notice) => {
    const person = app.applicant_id || app.user_id;
    if (!person) return;
    const { error } = await supabase.from('notifications').insert({ user_id: person, related_id: app.id, ...notice });
    if (error) console.error('Notification error:', error);
  };

  const setStatus = async (app, status, quiet = false) => {
    if (!quiet) setBusyId(app.id);
    const patch = { status, ...(status === 'viewed' && { viewed_at: new Date().toISOString() }) };
    const { error } = await supabase.from('job_applications').update(patch).eq('id', app.id);
    setBusyId(null);
    if (error) {
      console.error('Status update error:', error);
      if (!quiet) showToast('Не вдалося змінити. Спробуйте ще раз', 'error', 3500);
      return;
    }
    change(app.id, patch);
    if (!quiet) showToast(DONE[status], status === 'rejected' ? 'info' : 'success', 3000);
    if (status === 'viewed') return;
    // Сповіщення в дзвіночок про новий статус створює сама база
    mail(status, app.id);
  };

  const reply = async (app, text) => {
    const patch = { employer_reply: text, replied_at: new Date().toISOString() };
    const { error } = await supabase.from('job_applications').update(patch).eq('id', app.id);
    if (error) {
      console.error('Reply error:', error);
      showToast('Не вдалося надіслати. Спробуйте ще раз', 'error', 3500);
      return false;
    }
    change(app.id, patch);
    showToast('Повідомлення надіслано', 'mail', 2500);
    notify(app, {
      title: 'Нова відповідь від роботодавця',
      message: `Роботодавець відповів на ваш відгук по вакансії "${app.job_title || ''}"`,
      type: 'employer_reply',
      metadata: { application_id: app.id, reply: text },
    });
    mail('reply', app.id);
    return true;
  };

  const jobId = params.get('job');
  const ofJob = (apps || []).filter((app) => !jobId || String(app.job_id) === jobId);
  const jobTitle = jobId && ofJob[0]?.job_title;
  const total = apps?.length || 0;
  const count = (status) => ofJob.filter((app) => statusOf(app) === status).length;
  const fresh = (apps || []).filter((app) => statusOf(app) === 'pending').length;
  const shown = ofJob.filter((app) => tab === 'all' || statusOf(app) === tab);

  let text = 'Люди, які відгукнулись на ваші вакансії';
  if (fresh) text = `${fresh} ${plural(fresh, 'новий відгук чекає', 'нові відгуки чекають', 'нових відгуків чекають')} на вашу відповідь`;
  else if (total) text = `${total} ${plural(total, 'людина відгукнулась', 'людини відгукнулись', 'людей відгукнулись')}, нових відгуків немає`;

  let content;
  if (!user && !authLoading) {
    content = <PageLogin image="people-big" text="Після входу тут будуть люди, які відгукнулись на ваші вакансії." />;
  } else if (failed) {
    content = <PageError onRetry={load} />;
  } else if (!apps) {
    content = <PageSkeleton />;
  } else if (!total) {
    content = (
      <PageEmpty
        image="people-big"
        title="Кандидатів поки немає"
        text="Щойно хтось відгукнеться на вашу вакансію, ви побачите його тут. Вакансії в топі знаходять швидше."
        action="Мої вакансії"
        onAction={() => navigate('/my-jobs')}
      />
    );
  } else {
    content = (
      <>
        {jobTitle && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[22px] bg-white py-2.5 pl-5 pr-2.5 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)]">
            <p className="line-clamp-2 min-w-0 flex-[1_1_220px] text-base leading-snug">
              Лише на вакансію <span className="font-bold">{jobTitle}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setParams({}, { replace: true });
              }}
              className={softButton}
            >
              Показати всіх
            </button>
          </div>
        )}
        {fresh > 0 && (
          <p className="mt-5 flex items-center gap-3 rounded-[22px] bg-[#E0F0FD] px-4 py-3 text-base leading-snug text-[#0B4A6F]">
            <Zap size={20} className="shrink-0" />
            Відповідайте протягом доби. Після трьох швидких відповідей біля вакансій з’явиться позначка «Відповідає швидко».
          </p>
        )}
        <Tabs
          label="Яких кандидатів показати"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'all', label: 'Усі', icon: 'people', count: ofJob.length },
            { id: 'pending', label: 'Нові', icon: 'star', count: count('pending') },
            { id: 'viewed', label: 'Переглянуті', icon: 'eye', count: count('viewed') },
            { id: 'accepted', label: 'Підходять', icon: 'ok', count: count('accepted') },
            { id: 'rejected', label: 'Не підходять', icon: 'no', count: count('rejected') },
          ]}
        />
        {shown.length === 0 && <p className="py-14 text-center text-lg font-semibold">Тут поки порожньо</p>}
        <div className="mt-4 grid gap-[18px] lg:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((app) => (
              <motion.div
                key={app.id}
                layout={calm ? false : 'position'}
                initial={{ opacity: 0, scale: calm ? 1 : 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: calm ? 1 : 0.92, transition: { duration: 0.16 } }}
                transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                className="min-w-0"
              >
                <Candidate
                  app={app}
                  avatar={avatars[app.applicant_id]}
                  busy={busyId === app.id}
                  onStatus={setStatus}
                  onReply={reply}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </>
    );
  }

  return (
    <Page title="Кандидати" text={text} image={total > 0 && 'people-big'}>
      {content}
    </Page>
  );
}

export default EmployerApplications;
