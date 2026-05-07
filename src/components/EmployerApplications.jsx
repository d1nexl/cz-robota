import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext';
import { useToast } from './ToastContainer';
import { supabase } from '../lib/supabase';

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_25%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8';

const containerClass = 'mx-auto w-full max-w-[1180px]';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

const backButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/85 px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-white hover:text-emerald-700 active:translate-y-0';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const softButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:translate-y-0';

const dangerButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 text-sm font-black text-red-600 transition hover:-translate-y-0.5 hover:bg-red-100 active:translate-y-0';

const textareaClass =
  'min-h-[118px] w-full resize-none rounded-[22px] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const statusConfig = {
  pending: {
    label: 'Новий відгук',
    shortLabel: 'Новий',
    Icon: Clock,
    tone: 'border-amber-100 bg-amber-50 text-amber-700 ring-amber-100',
    dot: 'bg-amber-500',
    line: 'from-amber-400 to-orange-500',
    helper: 'Кандидат очікує першої реакції.',
  },
  viewed: {
    label: 'Переглянуто',
    shortLabel: 'Переглянуто',
    Icon: Eye,
    tone: 'border-blue-100 bg-blue-50 text-blue-700 ring-blue-100',
    dot: 'bg-blue-500',
    line: 'from-blue-400 to-sky-500',
    helper: 'Відгук вже переглянуто.',
  },
  accepted: {
    label: 'Зацікавились',
    shortLabel: 'Прийнято',
    Icon: CheckCircle,
    tone: 'border-emerald-100 bg-emerald-50 text-emerald-700 ring-emerald-100',
    dot: 'bg-emerald-500',
    line: 'from-emerald-500 to-teal-600',
    helper: 'Ви прийняли відгук кандидата.',
  },
  rejected: {
    label: 'Відхилено',
    shortLabel: 'Відхилено',
    Icon: XCircle,
    tone: 'border-red-100 bg-red-50 text-red-600 ring-red-100',
    dot: 'bg-red-500',
    line: 'from-red-400 to-rose-500',
    helper: 'Відгук закрито.',
  },
};

const filters = [
  { id: 'all', label: 'Всі', Icon: Inbox },
  { id: 'pending', label: 'Нові', Icon: Clock },
  { id: 'viewed', label: 'Переглянуті', Icon: Eye },
  { id: 'accepted', label: 'Прийняті', Icon: CheckCircle },
  { id: 'rejected', label: 'Відхилені', Icon: XCircle },
];

function EmployerApplications() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [replyText, setReplyText] = useState({});
  const [replyOpenId, setReplyOpenId] = useState(null);

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchApplications = async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('job_applications')
        .select('*')
        .eq('employer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching employer applications:', error);
      showToast?.('Не вдалося завантажити відгуки', 'error', 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const counts = useMemo(() => {
    return applications.reduce(
      (acc, app) => {
        const status = app.status || 'pending';

        acc.all += 1;
        acc[status] = (acc[status] || 0) + 1;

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

  const updateStatus = async (applicationId, newStatus) => {
    try {
      const { data: application, error: fetchError } = await supabase
        .from('job_applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (fetchError) throw fetchError;

      const updatePayload = { status: newStatus };

      if (newStatus === 'viewed') {
        updatePayload.viewed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('job_applications')
        .update(updatePayload)
        .eq('id', applicationId);

      if (error) throw error;

      const applicantId = application?.applicant_id || application?.user_id;

      if (applicantId && newStatus !== 'viewed') {
        const statusMessages = {
          accepted: 'зацікавився вашим відгуком',
          rejected: 'відхилив ваш відгук',
        };

        const { error: notifError } = await supabase
          .from('notifications')
          .insert({
            user_id: applicantId,
            title: 'Статус вашого відгуку змінено',
            message: `Роботодавець ${statusMessages[newStatus]} на вакансію "${application.job_title || ''}"`,
            type: 'status_change',
            related_id: applicationId,
            metadata: {
              old_status: application.status,
              new_status: newStatus,
            },
          });

        if (notifError) {
          console.error('Error creating status notification:', notifError);
        }
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: newStatus,
                viewed_at:
                  newStatus === 'viewed'
                    ? new Date().toISOString()
                    : app.viewed_at,
              }
            : app,
        ),
      );

      const statusLabels = {
        viewed: 'Позначено як переглянуто',
        accepted: 'Відгук прийнято',
        rejected: 'Відгук відхилено',
      };

      showToast(statusLabels[newStatus], 'success', 2000);
      // Надсилаємо email кандидату (тільки для accepted/rejected)
      if (newStatus === 'accepted' || newStatus === 'rejected') {
        await supabase.functions.invoke('send-status-email', {
          body: { type: newStatus, applicationId },
        });
      }
    } catch (error) {
      console.error('Error updating status:', error);
      showToast('Помилка оновлення статусу', 'error', 3000);
    }
  };

  const sendReply = async (applicationId) => {
    const text = replyText[applicationId]?.trim();

    if (!text) {
      showToast('Напишіть відповідь кандидату', 'warning', 2500);
      return;
    }

    try {
      const { data: application, error: fetchError } = await supabase
        .from('job_applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (fetchError) throw fetchError;

      const repliedAt = new Date().toISOString();

      const { error } = await supabase
        .from('job_applications')
        .update({
          employer_reply: text,
          replied_at: repliedAt,
        })
        .eq('id', applicationId);

      if (error) throw error;

      const applicantId = application?.applicant_id || application?.user_id;

      if (applicantId) {
        const { error: notifError } = await supabase
          .from('notifications')
          .insert({
            user_id: applicantId,
            title: 'Нова відповідь від роботодавця',
            message: `Роботодавець відповів на ваш відгук по вакансії "${application.job_title || ''}"`,
            type: 'employer_reply',
            related_id: applicationId,
            metadata: {
              application_id: applicationId,
              reply: text,
            },
          });

        if (notifError) {
          console.error('Notification insert error:', notifError);
        }
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                employer_reply: text,
                replied_at: repliedAt,
              }
            : app,
        ),
      );

      setReplyText((prev) => ({ ...prev, [applicationId]: '' }));
      setReplyOpenId(null);
      showToast('Відповідь надіслано', 'success', 2000);
      await supabase.functions.invoke('send-status-email', {
        body: { type: 'reply', applicationId },
      });
    } catch (error) {
      console.error('Error sending reply:', error);
      showToast('Не вдалося надіслати відповідь', 'error', 3000);
    }
  };

  const handleProfileClick = (applicantId) => {
    if (applicantId) navigate(`/profile/${applicantId}`);
  };

  const handleJobClick = (jobId) => {
    if (jobId) navigate(`/job/${jobId}`);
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
            Завантаження відгуків...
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
            text="Після входу ви зможете бачити відгуки кандидатів на ваші вакансії."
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
          className={`${backButtonClass} mb-4`}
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
                <Users size={13} />
                Кабінет роботодавця
              </div>

              <h1 className="mt-3 text-[29px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[24px] sm:text-4xl">
                Відгуки на вакансії
              </h1>

              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px]">
                Кандидати, які відгукнулись на ваші оголошення. Переглядайте
                контакти, змінюйте статус і відповідайте напряму з кабінету.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-1 sm:min-w-[420px]">
              <SummaryPill
                Icon={Inbox}
                label="Всього"
                value={applications.length}
              />
              <SummaryPill
                Icon={Clock}
                label="Нових"
                value={counts.pending || 0}
              />
              <SummaryPill
                Icon={CheckCircle}
                label="Прийнято"
                value={counts.accepted || 0}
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
                  ? 'Поки немає відгуків'
                  : 'Немає відгуків у цьому статусі'
              }
              text={
                applications.length === 0
                  ? 'Коли кандидати відгукнуться на ваші вакансії, вони з’являться тут.'
                  : 'Спробуйте інший фільтр або поверніться до всіх відгуків.'
              }
              actionLabel={
                applications.length === 0 ? 'До вакансій' : 'Показати всі'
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
                  replyOpenId={replyOpenId}
                  replyText={replyText}
                  setReplyText={setReplyText}
                  setReplyOpenId={setReplyOpenId}
                  sendReply={sendReply}
                  updateStatus={updateStatus}
                  onProfileClick={handleProfileClick}
                  onJobClick={handleJobClick}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ApplicationCard({
  app,
  index,
  replyOpenId,
  replyText,
  setReplyText,
  setReplyOpenId,
  sendReply,
  updateStatus,
  onProfileClick,
  onJobClick,
}) {
  const config = statusConfig[app.status || 'pending'] || statusConfig.pending;
  const StatusIcon = config.Icon;
  const applicantName = app.applicant_name || 'Кандидат';
  const applicantId = app.applicant_id || app.user_id;
  const jobId = app.job_id;

  const contactLabel = getContactLabel(app.contact_method);
  const ContactIcon = getContactIcon(app.contact_method);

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

      <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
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

              <button
                type="button"
                className={`mt-3 flex min-w-0 items-center gap-2 text-left ${
                  applicantId ? 'group/name cursor-pointer' : 'cursor-default'
                }`}
                onClick={() => applicantId && onProfileClick(applicantId)}
                title={applicantId ? 'Перейти до профілю кандидата' : undefined}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black text-white shadow-[0_10px_24px_rgba(16,185,129,0.18)]">
                  {getInitials(applicantName)}
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-xl font-black leading-tight tracking-[-0.04em] text-slate-950 transition group-hover/name:text-emerald-700 max-[380px]:text-[18px] sm:text-2xl">
                    {applicantName}
                  </span>

                  <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-slate-400">
                    Кандидат
                    {applicantId && (
                      <>
                        <span>•</span>
                        <ExternalLink
                          size={12}
                          className="opacity-70 transition group-hover/name:translate-x-0.5 group-hover/name:text-emerald-600"
                        />
                      </>
                    )}
                  </span>
                </span>
              </button>
            </div>

            <div className="hidden rounded-2xl bg-slate-50 px-3 py-2 text-xs font-bold leading-5 text-slate-500 ring-1 ring-slate-100 xl:block xl:max-w-[230px]">
              {config.helper}
            </div>
          </div>

          <button
            type="button"
            className={`mt-4 flex w-full min-w-0 items-center gap-3 rounded-[22px] border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/70 ${
              jobId ? 'cursor-pointer' : 'cursor-default'
            }`}
            onClick={() => jobId && onJobClick(jobId)}
            title={jobId ? 'Перейти до вакансії' : undefined}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 ring-1 ring-emerald-100">
              <Briefcase size={17} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-400">
                Вакансія
              </div>
              <div className="truncate text-sm font-black text-slate-800">
                {app.job_title || 'Вакансія'}
              </div>
            </div>

            {jobId && (
              <ExternalLink
                size={15}
                className="shrink-0 text-slate-400 transition group-hover:text-emerald-600"
              />
            )}
          </button>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {app.applicant_phone && (
              <ContactItem
                Icon={ContactIcon}
                label={contactLabel}
                value={app.applicant_phone}
                href={getContactHref(app.contact_method, app.applicant_phone)}
              />
            )}

            {app.applicant_email && (
              <ContactItem
                Icon={Mail}
                label="Email"
                value={app.applicant_email}
                href={`mailto:${app.applicant_email}`}
              />
            )}
          </div>

          {app.message && (
            <MessageBox title="Повідомлення кандидата" text={app.message} />
          )}

          {app.employer_reply && (
            <MessageBox
              title="Ваша відповідь"
              text={app.employer_reply}
              positive
            />
          )}

          {replyOpenId === app.id && (
            <div className="mt-4 rounded-[24px] border border-emerald-100 bg-emerald-50/55 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-emerald-700">
                  <MessageSquare size={14} />
                  Відповідь кандидату
                </div>

                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200 transition hover:text-slate-800"
                  onClick={() => setReplyOpenId(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <textarea
                className={textareaClass}
                placeholder="Напишіть коротку відповідь: коли передзвонити, які деталі уточнити, або що кандидат підходить..."
                value={replyText[app.id] || ''}
                onChange={(e) =>
                  setReplyText((prev) => ({
                    ...prev,
                    [app.id]: e.target.value,
                  }))
                }
              />

              <div className="mt-3 grid gap-2 sm:flex sm:justify-end">
                <button
                  type="button"
                  className={softButtonClass}
                  onClick={() => setReplyOpenId(null)}
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  className={primaryButtonClass}
                  onClick={() => sendReply(app.id)}
                >
                  <Send size={16} />
                  Надіслати відповідь
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ring-1 ${config.tone}`}
            >
              <StatusIcon size={20} />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-400">Статус</div>
              <div className="truncate text-sm font-black text-slate-800">
                {config.label}
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-200/80" />

          <div className="grid gap-2">
            {app.status === 'pending' && (
              <button
                type="button"
                className={softButtonClass}
                onClick={() => updateStatus(app.id, 'viewed')}
              >
                <Eye size={16} />
                Переглянуто
              </button>
            )}

            {app.status !== 'accepted' && app.status !== 'rejected' && (
              <>
                <button
                  type="button"
                  className={primaryButtonClass}
                  onClick={() => updateStatus(app.id, 'accepted')}
                >
                  <CheckCircle size={16} />
                  Прийняти
                </button>

                <button
                  type="button"
                  className={dangerButtonClass}
                  onClick={() => updateStatus(app.id, 'rejected')}
                >
                  <XCircle size={16} />
                  Відхилити
                </button>
              </>
            )}

            <button
              type="button"
              className={softButtonClass}
              onClick={() =>
                setReplyOpenId(replyOpenId === app.id ? null : app.id)
              }
            >
              <MessageSquare size={16} />
              {replyOpenId === app.id ? 'Закрити' : 'Відповісти'}
            </button>
          </div>

          <ChevronRight
            className="mx-auto hidden text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-500 lg:block"
            size={20}
          />
        </aside>
      </div>
    </article>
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

function ContactItem({ Icon, label, value, href }) {
  const Component = href ? 'a' : 'div';

  return (
    <Component
      href={href || undefined}
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noreferrer' : undefined}
      className="group/contact flex min-h-12 min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 text-left text-sm font-black text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-700"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 transition group-hover/contact:scale-105">
        <Icon size={16} />
      </span>

      <span className="min-w-0">
        <span className="block text-[11px] font-black uppercase tracking-[0.08em] text-slate-400">
          {label}
        </span>
        <span className="block truncate">{value}</span>
      </span>
    </Component>
  );
}

function MessageBox({ title, text, positive = false }) {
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
        {positive ? <CheckCircle size={14} /> : <MessageSquare size={14} />}
        {title}
      </div>

      <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-6 text-slate-700">
        {text}
      </p>
    </div>
  );
}

function EmptyState({ title, text, actionLabel, onAction }) {
  return (
    <section
      className={`${glassCardClass} relative overflow-hidden px-5 py-12 text-center sm:px-8`}
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 rounded-full bg-emerald-300/15 blur-3xl" />

      <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
        <UserCheck size={38} />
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

function getInitials(name) {
  if (!name) return '?';

  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getContactIcon(method) {
  switch (method) {
    case 'phone':
      return Phone;
    case 'whatsapp':
      return MessageCircle;
    case 'viber':
      return MessageSquare;
    case 'telegram':
      return Send;
    case 'email':
      return Mail;
    default:
      return Phone;
  }
}

function getContactLabel(method) {
  switch (method) {
    case 'phone':
      return 'Телефон';
    case 'whatsapp':
      return 'WhatsApp';
    case 'viber':
      return 'Viber';
    case 'telegram':
      return 'Telegram';
    case 'email':
      return 'Email';
    default:
      return 'Контакт';
  }
}

function getContactHref(method, value) {
  if (!value) return '';

  const rawValue = String(value).trim();

  switch (method) {
    case 'phone':
      return `tel:${rawValue.replace(/[^0-9+]/g, '')}`;
    case 'whatsapp':
      return `https://wa.me/${rawValue.replace(/[^0-9]/g, '')}`;
    case 'viber':
      return `viber://chat?number=${rawValue.replace(/[^0-9]/g, '')}`;
    case 'telegram':
      return `https://t.me/${rawValue.replace('@', '')}`;
    case 'email':
      return `mailto:${rawValue}`;
    default:
      return `tel:${rawValue.replace(/[^0-9+]/g, '')}`;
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

export default EmployerApplications;
