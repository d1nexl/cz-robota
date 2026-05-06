import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeDollarSign,
  Briefcase,
  Calendar,
  ChevronUp,
  Clock3,
  Eye,
  Flame,
  MapPin,
  Plus,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../components/contexts/AuthContext';
import { useToast } from '../components/ToastContainer';
import ScrollToTop from './ScrollToTop';

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

const isTopActive = (job) =>
  job?.is_top === true &&
  job?.top_at &&
  Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_28%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_24%),linear-gradient(180deg,#f8fafc_0%,#f1f5f9_52%,#eef4f3_100%)] px-3 pb-8 pt-24 sm:px-5 sm:pt-28 lg:px-8';

const containerClass = 'mx-auto w-full max-w-[1120px]';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_50px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(16,185,129,0.30)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const softButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const dangerButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 text-sm font-black text-red-600 transition hover:-translate-y-0.5 hover:bg-red-100 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

function MyJobs() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [deleteJob, setDeleteJob] = useState(null);

  const fetchMyJobs = async () => {
    if (!user?.id) {
      setJobs([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', user.id)
      .order('is_top', { ascending: false })
      .order('top_at', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error(error);
      showToast('Не вдалося завантажити ваші вакансії', 'error', 3000);
      setJobs([]);
    } else {
      setJobs(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchMyJobs();
  }, [user?.id]);

  useEffect(() => {
    if (deleteJob) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [deleteJob]);

  const handleDelete = async () => {
    if (!deleteJob) return;

    setProcessingId(deleteJob.id);

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', deleteJob.id);

    if (error) {
      console.error(error);
      showToast('Помилка при видаленні вакансії', 'error', 3000);
    } else {
      setJobs((prev) => prev.filter((job) => job.id !== deleteJob.id));
      showToast('Вакансію видалено', 'success', 2500);
      setDeleteJob(null);
    }

    setProcessingId(null);
  };

  const handlePromote = async (jobId, currentTop) => {
    setProcessingId(jobId);

    const payload = currentTop
      ? { is_top: false, top_at: null }
      : { is_top: true, top_at: new Date().toISOString() };

    const { error } = await supabase
      .from('jobs')
      .update(payload)
      .eq('id', jobId);

    if (error) {
      console.error(error);
      showToast('Не вдалося оновити статус вакансії', 'error', 3000);
    } else {
      setJobs((prev) =>
        prev
          .map((job) =>
            job.id === jobId
              ? { ...job, is_top: payload.is_top, top_at: payload.top_at }
              : job,
          )
          .sort((a, b) => {
            const aTop = isTopActive(a) ? 1 : 0;
            const bTop = isTopActive(b) ? 1 : 0;

            if (aTop !== bTop) return bTop - aTop;

            if (aTop === 1 && bTop === 1) {
              const aTopAt = a.top_at ? new Date(a.top_at).getTime() : 0;
              const bTopAt = b.top_at ? new Date(b.top_at).getTime() : 0;
              if (aTopAt !== bTopAt) return bTopAt - aTopAt;
            }

            return new Date(b.created_at) - new Date(a.created_at);
          }),
      );

      window.dispatchEvent(new CustomEvent('refresh-jobs'));

      if (!currentTop) {
        showToast(
          '🚀 Вакансія в ТОП на 3 дні. Більше переглядів гарантовано',
          'success',
          4500,
        );
      } else {
        showToast('Вакансію прибрано з топу', 'success', 2500);
      }
    }

    setProcessingId(null);
  };

  const topCount = useMemo(
    () => jobs.filter((job) => isTopActive(job)).length,
    [jobs],
  );

  const totalViews = useMemo(
    () => jobs.reduce((sum, job) => sum + (Number(job.views) || 0), 0),
    [jobs],
  );

  const freshCount = useMemo(() => {
    const now = Date.now();
    return jobs.filter((job) => {
      if (!job.created_at) return false;
      return now - new Date(job.created_at).getTime() < 7 * 24 * 60 * 60 * 1000;
    }).length;
  }, [jobs]);

  const formatDate = (dateString) => {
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
      month: 'long',
    });
  };

  const getTopTimeLeft = (job) => {
    if (!isTopActive(job)) return null;

    const endsAt = new Date(job.top_at).getTime() + TOP_DURATION;
    const diff = Math.max(0, endsAt - Date.now());
    const hours = Math.ceil(diff / (1000 * 60 * 60));

    if (hours >= 24) return `${Math.ceil(hours / 24)} дн.`;
    return `${hours} год.`;
  };

  if (!user) {
    return (
      <div className={pageClass}>
        <div className={containerClass}>
          <EmptyState
            title="Спочатку увійдіть в акаунт"
            text="Щоб переглядати і керувати своїми вакансіями"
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
          onClick={() => navigate('/')}
          className="mb-4 inline-flex items-center gap-2 rounded-full px-1 text-sm font-black text-slate-500 transition hover:-translate-x-1 hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Назад
        </button>

        <section
          className={`${glassCardClass} relative overflow-hidden p-4 sm:p-5 lg:p-6`}
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-emerald-200/30 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-10 h-28 w-28 rounded-full bg-blue-200/20 blur-3xl" />

          <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <ShieldCheck size={14} />
                Кабінет роботодавця
              </div>

              <h1 className="text-[30px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[25px] sm:text-4xl">
                Мої вакансії
              </h1>

              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px]">
                Керуйте своїми оголошеннями: переглядайте статистику, піднімайте
                вакансії в ТОП і видаляйте неактуальні пропозиції.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-1 sm:min-w-[420px]">
              <SummaryCard
                Icon={Briefcase}
                label="Всього"
                value={jobs.length}
              />
              <SummaryCard
                Icon={Sparkles}
                label="В топі"
                value={topCount}
                accent
              />
              <SummaryCard Icon={Eye} label="Переглядів" value={totalViews} />
            </div>
          </div>
        </section>

        <section className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MiniInsight
              Icon={TrendingUp}
              title="Нові за 7 днів"
              value={freshCount}
            />
            <MiniInsight Icon={Rocket} title="ТОП на 3 дні" value={topCount} />
            <MiniInsight
              Icon={Clock3}
              title="Середньо переглядів"
              value={jobs.length ? Math.round(totalViews / jobs.length) : 0}
              className="max-sm:col-span-2"
            />
          </div>

          <button
            type="button"
            onClick={fetchMyJobs}
            disabled={loading}
            className={`${softButtonClass} md:min-w-[150px]`}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Оновити
          </button>
        </section>

        <main className="mt-4">
          {loading ? (
            <LoadingState />
          ) : jobs.length === 0 ? (
            <EmptyState
              title="У вас поки немає вакансій"
              text="Створіть перше оголошення, щоб кандидати могли знайти вашу пропозицію."
              actionLabel="Створити вакансію"
              onAction={() => navigate('/?post=job')}
            />
          ) : (
            <div className="grid gap-4">
              {jobs.map((job, index) => (
                <JobCard
                  key={job.id}
                  job={job}
                  index={index}
                  topActive={isTopActive(job)}
                  timeLeft={getTopTimeLeft(job)}
                  processing={processingId === job.id}
                  formatDate={formatDate}
                  onOpen={() => navigate(`/job/${job.id}`)}
                  onPromote={() => handlePromote(job.id, isTopActive(job))}
                  onDelete={() => setDeleteJob(job)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {deleteJob && (
        <DeleteModal
          job={deleteJob}
          loading={processingId === deleteJob.id}
          onClose={() => setDeleteJob(null)}
          onConfirm={handleDelete}
        />
      )}

      <ScrollToTop />
    </div>
  );
}

function SummaryCard({ Icon, label, value, accent = false }) {
  return (
    <div
      className={`rounded-[22px] border p-3 shadow-sm max-[380px]:p-3 ${
        accent
          ? 'border-emerald-100 bg-emerald-50/80 text-emerald-700'
          : 'border-slate-200 bg-white/80 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-black text-slate-500">
        <Icon
          size={15}
          className={accent ? 'text-emerald-600' : 'text-slate-400'}
        />
        <span>{label}</span>
      </div>
      <div
        className={`mt-2 text-2xl font-black leading-none tracking-[-0.04em] ${
          accent ? 'text-emerald-700' : 'text-slate-950'
        }`}
      >
        {value.toLocaleString('cs-CZ')}
      </div>
    </div>
  );
}

function MiniInsight({ Icon, title, value, className = '' }) {
  return (
    <div
      className={`${glassCardClass} flex items-center gap-3 p-3 ${className}`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <div className="text-lg font-black leading-none text-slate-950">
          {Number(value || 0).toLocaleString('cs-CZ')}
        </div>
        <div className="mt-1 truncate text-[11px] font-bold text-slate-500">
          {title}
        </div>
      </div>
    </div>
  );
}

function JobCard({
  job,
  index,
  topActive,
  timeLeft,
  processing,
  formatDate,
  onOpen,
  onPromote,
  onDelete,
}) {
  return (
    <article
      className={`group relative overflow-hidden rounded-[28px] border bg-white/92 p-4 shadow-[0_14px_40px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/50 backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_60px_rgba(15,23,42,0.10)] sm:p-5 ${
        topActive
          ? 'border-emerald-200 shadow-[0_18px_55px_rgba(16,185,129,0.10)]'
          : 'border-white/80'
      }`}
      style={{
        animation: `jobCardIn 0.35s ease ${Math.min(index * 45, 300)}ms both`,
      }}
    >
      <style>{`
        @keyframes jobCardIn {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes topGlow {
          0%, 100% { transform: translateX(-20%) scale(1); opacity: .45; }
          50% { transform: translateX(18%) scale(1.08); opacity: .7; }
        }
        @keyframes flameFloat {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50% { transform: translateY(-3px) rotate(5deg); }
        }
      `}</style>

      {topActive && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
      )}

      {topActive && (
        <div className="pointer-events-none absolute -right-24 -top-24 h-52 w-52 rounded-full bg-emerald-200/35 blur-3xl [animation:topGlow_5s_ease-in-out_infinite]" />
      )}

      <div className="relative">
        <button
          type="button"
          className="block w-full text-left"
          onClick={onOpen}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {topActive && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.10em] text-white shadow-[0_10px_24px_rgba(16,185,129,0.22)]">
                    <Flame
                      size={13}
                      className="[animation:flameFloat_1.6s_ease-in-out_infinite]"
                    />
                    В ТОП
                  </span>
                )}

                {topActive && timeLeft && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-700">
                    <Clock3 size={13} />
                    ще {timeLeft}
                  </span>
                )}
              </div>

              <h2 className="mt-2 line-clamp-2 text-[20px] font-black leading-tight tracking-[-0.035em] text-slate-950 transition group-hover:text-emerald-700 max-[380px]:text-[18px] sm:text-[22px]">
                {job.title || 'Без назви'}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-500">
                <span className="truncate">
                  {job.company || 'Роботодавець'}
                </span>
                <span className="text-slate-300">•</span>
                <span>{job.city || 'Не вказано'}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-black text-slate-500">
              <Eye size={15} />
              {Number(job.views || 0).toLocaleString('cs-CZ')}
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <MetaPill
              Icon={Eye}
              label="Перегляди"
              value={`${job.views || 0}`}
            />
            <MetaPill
              Icon={Calendar}
              label="Опубліковано"
              value={formatDate(job.created_at)}
            />
            <MetaPill
              Icon={MapPin}
              label="Місто"
              value={job.city || 'Без міста'}
            />
            <MetaPill
              Icon={BadgeDollarSign}
              label="Зарплата"
              value={job.salary || 'Без зарплати'}
              accent
            />
          </div>
        </button>

        <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:flex sm:flex-wrap">
          <button
            type="button"
            className={`${topActive ? softButtonClass : primaryButtonClass} sm:min-w-[180px]`}
            disabled={processing}
            onClick={onPromote}
          >
            {processing ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : topActive ? (
              <ChevronUp size={16} />
            ) : (
              <Rocket size={16} />
            )}
            {topActive ? 'Прибрати з ТОП' : 'Підняти в ТОП'}
          </button>

          <button
            type="button"
            className={`${dangerButtonClass} sm:min-w-[135px]`}
            disabled={processing}
            onClick={onDelete}
          >
            <Trash2 size={16} />
            Видалити
          </button>
        </div>
      </div>
    </article>
  );
}

function MetaPill({ Icon, label, value, accent = false }) {
  return (
    <div
      className={`min-w-0 rounded-[20px] border px-3 py-2.5 ${
        accent
          ? 'border-emerald-100 bg-emerald-50/80 text-emerald-700'
          : 'border-slate-200 bg-white/80 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-400">
        <Icon
          size={13}
          className={accent ? 'text-emerald-600' : 'text-slate-400'}
        />
        {label}
      </div>
      <div
        className={`mt-1 truncate text-sm font-black ${
          accent ? 'text-emerald-700' : 'text-slate-800'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div
      className={`${glassCardClass} flex min-h-[260px] flex-col items-center justify-center gap-4 p-8 text-center`}
    >
      <div className="relative">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
        <div className="absolute inset-0 rounded-full bg-emerald-400/10 blur-xl" />
      </div>
      <p className="text-sm font-black text-slate-500">
        Завантаження вакансій...
      </p>
    </div>
  );
}

function EmptyState({ title, text, actionLabel, onAction }) {
  return (
    <div
      className={`${glassCardClass} relative overflow-hidden p-8 text-center sm:p-10`}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-200/30 blur-3xl" />
      <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
        <Briefcase size={38} />
      </div>

      <h2 className="relative mt-5 text-2xl font-black tracking-[-0.04em] text-slate-950 max-[380px]:text-xl">
        {title}
      </h2>
      <p className="relative mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
        {text}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          className={`${primaryButtonClass} relative mt-5`}
          onClick={onAction}
        >
          <Plus size={16} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function DeleteModal({ job, loading, onClose, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-md max-[640px]:items-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:rounded-b-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-red-100 bg-red-50 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-red-600 ring-1 ring-red-100">
              <Trash2 size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-black text-red-700">
                Видалити вакансію?
              </h3>
              <p className="mt-0.5 truncate text-xs font-bold text-red-400">
                Дію неможливо скасувати
              </p>
            </div>
          </div>

          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 transition hover:rotate-90 hover:text-slate-900"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-sm font-semibold leading-6 text-slate-600">
            Ви точно хочете видалити вакансію{' '}
            <strong className="text-slate-950">
              “{job.title || 'Без назви'}”
            </strong>
            ?
          </p>
        </div>

        <div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-2 sm:p-5">
          <button
            type="button"
            className={softButtonClass}
            onClick={onClose}
            disabled={loading}
          >
            Скасувати
          </button>
          <button
            type="button"
            className={dangerButtonClass}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            Видалити
          </button>
        </div>
      </div>
    </div>
  );
}

export default MyJobs;
