import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { useJobs } from './contexts/JobsContext';
import Icon3D from './Icon3D';
import ContactLinks from './page/ContactLinks';
import { Bubble, Page, PageEmpty, PageError, PageLogin, PageSkeleton, Tabs } from './page/parts';
import { softButton } from './profile/ProfileText';
import { shortDate } from '../utils/dateUtils';
import { industryLook } from '../utils/industryLook';
import { plural } from '../utils/plural';
import { salaryParts } from '../utils/salary';
import { useDetailLink } from '../utils/useDetailLink';

// step: скільки кроків пройдено з трьох (надіслано, переглянули, відповіли)
const STATUS = {
  pending: {
    step: 1,
    icon: 'clock',
    tone: 'bg-[#EAF3FD]',
    title: 'Чекаємо на відповідь',
    text: 'Роботодавець ще не відкрив ваш відгук.',
  },
  viewed: {
    step: 2,
    icon: 'eye',
    tone: 'bg-[#E4F6F0]',
    title: 'Ваш відгук переглянули',
    text: 'Роботодавець думає над відповіддю.',
  },
  accepted: {
    step: 3,
    icon: 'ok',
    tone: 'bg-[#CFF5E4]',
    title: 'Вами зацікавились',
    text: 'Подзвоніть або напишіть роботодавцю, поки місце вільне.',
  },
  rejected: {
    step: 3,
    icon: 'no',
    tone: 'bg-[#EFF3F1]',
    title: 'Цього разу не підійшло',
    text: 'Буває. Гляньте схожі вакансії, нові додають щодня.',
  },
};
const STEPS = ['Надіслано', 'Переглянули', 'Відповіли'];

const statusOf = (app) => (STATUS[app.status] ? app.status : 'pending');

function Track({ status }) {
  const { step } = STATUS[status];
  const refused = status === 'rejected';
  return (
    <ol aria-label="Де зараз ваш відгук" className="relative z-0 grid grid-cols-3">
      {STEPS.map((label, i) => {
        const done = i < step;
        const last = refused && i === 2;
        const Mark = last ? X : Check;
        return (
          <li
            key={label}
            aria-current={i === step - 1 ? 'step' : undefined}
            className={`relative grid justify-items-center gap-1.5 text-center text-sm max-[359px]:text-[12.5px] ${done ? 'font-semibold' : 'text-[#5F7A72]'}`}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-[13px] h-1 w-full ${done ? (last ? 'bg-[#B9C7C2]' : 'bg-emerald-600') : 'bg-[#DDEBE6]'}`}
              />
            )}
            <span
              className={`relative z-10 grid h-[30px] w-[30px] place-items-center rounded-full border-4 border-white ${
                done ? (last ? 'bg-[#7F938C] text-white' : 'bg-emerald-600 text-white') : 'bg-[#DDEBE6]'
              }`}
            >
              {done && <Mark size={13} strokeWidth={3.4} />}
            </span>
            {last ? 'Відмовили' : label}
          </li>
        );
      })}
    </ol>
  );
}

function Application({ app, job, closed }) {
  const { state } = useDetailLink('');
  const status = statusOf(app);
  const look = STATUS[status];
  const { icon, tone } = industryLook(job?.industry);
  const { amount, period } = salaryParts(job?.salary);
  const title = job?.title || app.job_title || 'Вакансія';

  return (
    <article className="flex h-full min-w-0 flex-col gap-5 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className={`grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[21px] ${tone} ${closed ? 'grayscale' : ''}`}>
          <Icon3D name={icon} className="h-[60px] w-[60px]" />
        </span>
        <div className="min-w-0 flex-1 leading-snug">
          <h2 className="line-clamp-2 text-[19px] font-bold leading-tight [overflow-wrap:anywhere]">
            {app.job_id && !closed ? (
              <Link to={`/job/${app.job_id}`} state={state} className="card-title">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          {amount && (
            <p className="mt-1 text-[17px]">
              <span className="font-bold text-emerald-700">{amount}</span>{' '}
              <span className="text-[15px] text-[#48655C]">{period}</span>
            </p>
          )}
          <p className="mt-0.5 text-[15px] text-[#48655C]">
            {closed ? 'Вакансію вже прибрали з сайту' : [job?.company, job?.city].filter(Boolean).join(', ')}
          </p>
        </div>
      </div>

      <Track status={status} />

      <div className={`flex items-center gap-3 rounded-[22px] p-3.5 pr-4 ${look.tone}`}>
        <Icon3D name={look.icon} className="h-[54px] w-[54px] shrink-0" />
        <div className="min-w-0 leading-snug">
          <p className="text-[17px] font-bold">{look.title}</p>
          <p className="mt-0.5 text-[15px] text-[#2F5247]">{look.text}</p>
        </div>
      </div>

      {(app.message || app.employer_reply) && (
        <div className="grid gap-3">
          {app.message && (
            <Bubble own who="Ви" date={shortDate(app.created_at)}>
              {app.message}
            </Bubble>
          )}
          {app.employer_reply && (
            <Bubble who="Роботодавець" date={shortDate(app.replied_at)}>
              {app.employer_reply}
            </Bubble>
          )}
        </div>
      )}

      {status !== 'rejected' && <ContactLinks contacts={Array.isArray(app.job_contacts) ? app.job_contacts : []} />}

      <div className="mt-auto flex items-center justify-between gap-3 text-[15px] text-[#48655C]">
        <span>{app.created_at && `Надіслано: ${shortDate(app.created_at).toLowerCase()}`}</span>
        {app.job_id && !closed && (
          <Link to={`/job/${app.job_id}`} state={state} className={`${softButton} group`}>
            Вакансія
            <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </article>
  );
}

function MyApplications() {
  const { user, isLoading: authLoading } = useAuth();
  const { jobs, isLoading: jobsLoading, error: jobsError } = useJobs();
  const navigate = useNavigate();
  const calm = useReducedMotion();
  const [apps, setApps] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('all');

  const userId = user?.id;
  const load = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    const { data, error } = await supabase
      .from('job_applications')
      .select('*')
      .eq('applicant_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('My applications load error:', error);
      setFailed(true);
    } else {
      setApps(data || []);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const total = apps?.length || 0;
  const count = (status) => (apps || []).filter((app) => statusOf(app) === status).length;
  const good = count('accepted');
  const shown = (apps || []).filter((app) => tab === 'all' || statusOf(app) === tab);
  const jobsReady = !jobsLoading && !jobsError && jobs?.length > 0;

  let text = 'Вакансії, на які ви відгукнулись';
  if (good) text = `${good} ${plural(good, 'роботодавець зацікавився', 'роботодавці зацікавились', 'роботодавців зацікавились')} вами`;
  else if (total) text = `${total} ${plural(total, 'відгук', 'відгуки', 'відгуків')} надіслано, чекаємо на відповіді`;

  let content;
  if (!user && !authLoading) {
    content = <PageLogin image="letter-big" text="Після входу тут будуть ваші відгуки й відповіді роботодавців." />;
  } else if (failed) {
    content = <PageError onRetry={load} />;
  } else if (!apps) {
    content = <PageSkeleton />;
  } else if (!total) {
    content = (
      <PageEmpty
        image="letter-big"
        title="Ви ще не відгукувались"
        text="Оберіть вакансію й натисніть «Відгукнутись». Відповідь роботодавця з'явиться тут."
        action="Знайти роботу"
        onAction={() => navigate('/')}
      />
    );
  } else {
    content = (
      <>
        <Tabs
          label="Які відгуки показати"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'all', label: 'Усі', icon: 'letter', count: total },
            { id: 'accepted', label: 'Зацікавились', icon: 'ok', count: good },
            { id: 'viewed', label: 'Переглянули', icon: 'eye', count: count('viewed') },
            { id: 'pending', label: 'Чекають', icon: 'clock', count: count('pending') },
            { id: 'rejected', label: 'Не підійшло', icon: 'no', count: count('rejected') },
          ]}
        />
        <div className="mt-4 grid gap-[18px] lg:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((app) => {
              const job = jobs?.find(({ id }) => id === app.job_id);
              return (
                <motion.div
                  key={app.id}
                  layout={!calm}
                  initial={{ opacity: 0, scale: calm ? 1 : 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: calm ? 1 : 0.92, transition: { duration: 0.16 } }}
                  transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                  className="min-w-0"
                >
                  <Application app={app} job={job} closed={jobsReady && !job} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </>
    );
  }

  return (
    <Page title="Мої відгуки" text={text} image={total > 0 && 'letter-big'}>
      {content}
    </Page>
  );
}

export default MyApplications;
