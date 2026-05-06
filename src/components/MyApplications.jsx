import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Eye,
  FileSearch,
  Inbox,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext';
import { supabase } from '../lib/supabase';

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_26%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8';

const containerClass = 'mx-auto w-full max-w-[1180px]';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

const compactButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/85 px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-white hover:text-emerald-700 active:translate-y-0';

const statusConfig = {
  pending: {
    label: 'Очікує відповіді',
    shortLabel: 'Очікує',
    Icon: Clock,
    tone: 'border-amber-100 bg-amber-50 text-amber-700 ring-amber-100',
    dot: 'bg-amber-500',
    line: 'from-amber-400 to-orange-500',
    helper: 'Роботодавець ще не переглянув або не відповів.',
  },
  viewed: {
    label: 'Переглянуто',
    shortLabel: 'Переглянуто',
    Icon: Eye,
    tone: 'border-blue-100 bg-blue-50 text-blue-700 ring-blue-100',
    dot: 'bg-blue-500',
    line: 'from-blue-400 to-sky-500',
    helper: 'Ваш відгук вже бачили, чекайте рішення.',
  },
  accepted: {
    label: 'Зацікавились',
    shortLabel: 'Прийнято',
    Icon: CheckCircle,
    tone: 'border-emerald-100 bg-emerald-50 text-emerald-700 ring-emerald-100',
    dot: 'bg-emerald-500',
    line: 'from-emerald-500 to-teal-600',
    helper: 'Роботодавець відповів позитивно. Перевірте контакти нижче.',
  },
  rejected: {
    label: 'Відхилено',
    shortLabel: 'Відхилено',
    Icon: XCircle,
    tone: 'border-red-100 bg-red-50 text-red-600 ring-red-100',
    dot: 'bg-red-500',
    line: 'from-red-400 to-rose-500',
    helper: 'Цей відгук закрито. Можна спробувати інші вакансії.',
  },
};

const filters = [
  { id: 'all', label: 'Всі', Icon: Inbox },
  { id: 'pending', label: 'Очікують', Icon: Clock },
  { id: 'viewed', label: 'Переглянуті', Icon: Eye },
  { id: 'accepted', label: 'Зацікавились', Icon: CheckCircle },
  { id: 'rejected', label: 'Відхилені', Icon: XCircle },
];

function MyApplications() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchMyApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchMyApplications = async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('job_applications')
        .select('*')
        .eq('applicant_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching my applications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const counts = useMemo(() => {
    return applications.reduce(
      (acc, app) => {
        acc.all += 1;
        acc[app.status || 'pending'] = (acc[app.status || 'pending'] || 0) + 1;
        return acc;
      },
      {
        all: 0,
        pending: 0,
        viewed: 0,
        accepted: 0,
        rejected: 0,
      },
    );
  }, [applications]);

  const filteredApplications = useMemo(() => {
    if (filter === 'all') return applications;
    return applications.filter((app) => (app.status || 'pending') === filter);
  }, [applications, filter]);

  const acceptedCount = counts.accepted || 0;
  const waitingCount = (counts.pending || 0) + (counts.viewed || 0);

  const handleContactClick = (contact) => {
    if (!contact?.value) return;

    const rawValue = String(contact.value).trim();
    let link = '';

    switch (contact.type) {
      case 'phone':
        link = `tel:${rawValue.replace(/[^0-9+]/g, '')}`;
        break;
      case 'whatsapp':
        link = `https://wa.me/${rawValue.replace(/[^0-9]/g, '')}`;
        break;
      case 'viber':
        link = `viber://chat?number=${rawValue.replace(/[^0-9]/g, '')}`;
        break;
      case 'telegram':
        link = `https://t.me/${rawValue.replace('@', '')}`;
        break;
      case 'email':
        link = `mailto:${rawValue}`;
        break;
      default:
        break;
    }

    if (link) window.open(link, '_blank');
  };

  if (isLoading) {
    return (
      <div className={pageClass}>
        <div className="flex min-h-[62vh] flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
            <div className="absolute inset-0 rounded-full bg-emerald-400/10 blur-xl" />
          </div>
          <p className="text-sm font-black text-slate-500">
            Завантаження моїх відгуків...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={pageClass}>
        <div className={containerClass}>
          <EmptyState
            title="Спочатку увійдіть в акаунт"
            text="Після входу ви зможете бачити всі вакансії, на які відгукнулись."
            actionLabel="На головну"
            onAction={() => navigate('/')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={pageClass}>
      <div className={containerClass}>
        <button
          type="button"
          className={`${compactButtonClass} mb-4`}
          onClick={() => navigate('/')}
        >
          <ArrowLeft size={16} />
          На головну
        </button>

        <section
          className={`${glassCardClass} relative overflow-hidden p-4 sm:p-6`}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-44 w-44 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <Send size={13} />
                Відгуки на роботу
              </div>

              <h1 className="mt-3 text-[30px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[25px] sm:text-4xl">
                Мої відгуки
              </h1>

              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px]">
                Тут зібрані вакансії, на які ви відгукнулись. Перевіряйте
                статуси, відповіді роботодавців та контакти для зв’язку.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-1 sm:min-w-[420px]">
              <SummaryPill
                Icon={Briefcase}
                label="Всього"
                value={applications.length}
              />
              <SummaryPill
                Icon={Clock}
                label="В очікуванні"
                value={waitingCount}
              />
              <SummaryPill
                Icon={CheckCircle}
                label="Відповіли"
                value={acceptedCount}
                active
              />
            </div>
          </div>
        </section>

        <div className="mt-4 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
          <div className={`${glassCardClass} flex min-w-max gap-1.5 p-1.5`}>
            {filters.map(({ id, label, Icon }) => {
              const isActive = filter === id;
              const count = counts[id] || 0;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-3.5 text-xs font-black transition sm:px-4 ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <main className="mt-4">
          {filteredApplications.length === 0 ? (
            <EmptyState
              title={
                applications.length === 0
                  ? 'Ви ще не відгукувались'
                  : 'Немає відгуків у цьому статусі'
              }
              text={
                applications.length === 0
                  ? 'Коли ви відгукнетесь на вакансії, вони з’являться тут.'
                  : 'Спробуйте обрати інший фільтр або повернутись до всіх відгуків.'
              }
              actionLabel={
                applications.length === 0 ? 'Дивитись вакансії' : 'Показати всі'
              }
              onAction={() =>
                applications.length === 0 ? navigate('/') : setFilter('all')
              }
            />
          ) : (
            <div className="grid gap-3 sm:gap-4">
              {filteredApplications.map((app, index) => (
                <ApplicationCard
                  key={app.id}
                  app={app}
                  index={index}
                  onContactClick={handleContactClick}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SummaryPill({ Icon, label, value, active = false }) {
  return (
    <div
      className={`flex min-h-[74px] items-center gap-3 rounded-[22px] border px-3 py-3 ${
        active
          ? 'border-emerald-100 bg-emerald-50/90 text-emerald-700'
          : 'border-slate-200 bg-white/80 text-slate-600'
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ${
          active
            ? 'bg-white text-emerald-600 ring-emerald-100'
            : 'bg-slate-50 text-slate-500 ring-slate-100'
        }`}
      >
        <Icon size={18} />
      </div>

      <div className="min-w-0">
        <div className="text-xl font-black leading-none tracking-[-0.04em] text-slate-950">
          {value}
        </div>
        <div className="mt-1 truncate text-[11px] font-black uppercase tracking-[0.08em] text-slate-500">
          {label}
        </div>
      </div>
    </div>
  );
}

function ApplicationCard({ app, index, onContactClick }) {
  const config = statusConfig[app.status || 'pending'] || statusConfig.pending;
  const StatusIcon = config.Icon;

  const hasReply = Boolean(app.employer_reply);
  const contacts = Array.isArray(app.job_contacts) ? app.job_contacts : [];

  return (
    <article
      className={`${glassCardClass} group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(15,23,42,0.10)] sm:p-5`}
      style={{
        animation: `fadeInUp 420ms ease ${Math.min(index * 45, 360)}ms both`,
      }}
    >
      <style>
        {`
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(14px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <div
        className={`absolute left-0 top-0 h-full w-1 bg-gradient-to-b ${config.line}`}
      />
      <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-emerald-300/0 blur-3xl transition group-hover:bg-emerald-300/15" />

      <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.08em] ring-1 ${config.tone}`}
                >
                  <StatusIcon size={13} strokeWidth={2.5} />
                  {config.shortLabel}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-500">
                  <Calendar size={12} />
                  {formatDate(app.created_at)}
                </span>
              </div>

              <h2 className="mt-3 text-xl font-black leading-tight tracking-[-0.04em] text-slate-950 max-[380px]:text-[18px] sm:text-2xl">
                {app.job_title || 'Вакансія'}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-500">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Briefcase size={15} className="shrink-0 text-slate-400" />
                  <span className="truncate">
                    {app.company || 'Роботодавець'}
                  </span>
                </span>

                {app.city && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <MapPin size={15} className="shrink-0 text-slate-400" />
                      <span className="truncate">{app.city}</span>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="hidden rounded-2xl bg-slate-50 px-3 py-2 text-xs font-bold leading-5 text-slate-500 ring-1 ring-slate-100 lg:block lg:max-w-[230px]">
              {config.helper}
            </div>
          </div>

          {app.message && (
            <MessageBox
              title="Ваше повідомлення"
              text={app.message}
              Icon={MessageSquare}
            />
          )}

          {hasReply && (
            <MessageBox
              title="Відповідь роботодавця"
              text={app.employer_reply}
              Icon={CheckCircle}
              positive
            />
          )}

          {hasReply && contacts.length > 0 && (
            <div className="mt-4 rounded-[24px] border border-emerald-100 bg-emerald-50/55 p-3">
              <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-emerald-700">
                <Sparkles size={14} />
                Контакти роботодавця
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {contacts.map((contact, contactIndex) => (
                  <ContactButton
                    key={`${contact.type}-${contact.value}-${contactIndex}`}
                    contact={contact}
                    onClick={() => onContactClick(contact)}
                  />
                ))}
              </div>
            </div>
          )}

          {app.replied_at && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-xs font-bold text-slate-500 ring-1 ring-slate-100">
              <MessageSquare size={13} />
              Відповідь: {formatDate(app.replied_at)}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[22px] border border-slate-200 bg-slate-50/70 p-3 lg:w-[230px] lg:flex-col lg:items-start">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ring-1 ${config.tone}`}
            >
              <StatusIcon size={20} />
            </div>

            <div>
              <div className="text-xs font-bold text-slate-400">Статус</div>
              <div className="text-sm font-black text-slate-800">
                {config.label}
              </div>
            </div>
          </div>

          <ChevronRight
            className="hidden text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500 lg:block"
            size={20}
          />
        </div>
      </div>
    </article>
  );
}

function MessageBox({ title, text, Icon, positive = false }) {
  return (
    <div
      className={`mt-4 rounded-[22px] border p-4 ${
        positive
          ? 'border-emerald-100 bg-emerald-50/70'
          : 'border-slate-200 bg-slate-50/70'
      }`}
    >
      <div
        className={`mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] ${
          positive ? 'text-emerald-700' : 'text-slate-500'
        }`}
      >
        <Icon size={14} />
        {title}
      </div>

      <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-6 text-slate-700">
        {text}
      </p>
    </div>
  );
}

function ContactButton({ contact, onClick }) {
  const { Icon, label } = getContactMeta(contact.type);

  return (
    <button
      type="button"
      className="group/contact flex min-h-12 w-full min-w-0 items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-3 text-left text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-700"
      onClick={onClick}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 transition group-hover/contact:scale-105">
        <Icon size={16} />
      </span>

      <span className="min-w-0">
        <span className="block text-[11px] font-black uppercase tracking-[0.08em] text-slate-400">
          {label}
        </span>
        <span className="block truncate">{contact.value}</span>
      </span>
    </button>
  );
}

function EmptyState({ title, text, actionLabel, onAction }) {
  return (
    <section
      className={`${glassCardClass} relative overflow-hidden px-5 py-12 text-center sm:px-8`}
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 rounded-full bg-emerald-300/15 blur-3xl" />

      <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
        <FileSearch size={38} />
      </div>

      <h2 className="relative mt-5 text-2xl font-black tracking-[-0.045em] text-slate-950 max-[380px]:text-xl">
        {title}
      </h2>

      <p className="relative mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
        {text}
      </p>

      {actionLabel && (
        <button
          type="button"
          className="relative mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.25)] transition hover:-translate-y-0.5 active:translate-y-0"
          onClick={onAction}
        >
          {actionLabel}
          <ChevronRight size={16} />
        </button>
      )}
    </section>
  );
}

function getContactMeta(type) {
  switch (type) {
    case 'phone':
      return { Icon: Phone, label: 'Телефон' };
    case 'whatsapp':
      return { Icon: MessageCircle, label: 'WhatsApp' };
    case 'viber':
      return { Icon: MessageSquare, label: 'Viber' };
    case 'telegram':
      return { Icon: Send, label: 'Telegram' };
    case 'email':
      return { Icon: Mail, label: 'Email' };
    default:
      return { Icon: Phone, label: type || 'Контакт' };
  }
}

function formatDate(dateString) {
  if (!dateString) return 'Без дати';

  const date = new Date(dateString);
  const now = new Date();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const diffDays = Math.floor((today - itemDate) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Сьогодні';
  if (diffDays === 1) return 'Вчора';

  return date.toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export default MyApplications;
