import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import JobCard from './JobCard';

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.11),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_26%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_55%,#eef4f3_100%)] px-4 py-5 sm:px-5 sm:py-7 lg:px-8';

const shellClass = 'mx-auto w-full max-w-[1160px]';

const glassCardClass =
  'rounded-[30px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/60 backdrop-blur';

function SavedJobs({ onNavigate, onAddPostClick }) {
  console.log('✅ SavedJobs component loaded from newest code');
  console.log('✅ onNavigate in SavedJobs:', onNavigate);

  const { savedJobs = [] } = useSavedJobs();
  const [search, setSearch] = useState('');

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return savedJobs;

    return savedJobs.filter((job) => {
      const values = [
        job.title,
        job.company,
        job.city,
        job.salary,
        job.schedule,
        job.industry,
        ...(Array.isArray(job.tags) ? job.tags : []),
      ];

      return values
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [savedJobs, search]);

  const citiesCount = useMemo(() => {
    const cities = new Set(
      savedJobs
        .map((job) =>
          String(job.city || '')
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
    );

    return cities.size;
  }, [savedJobs]);

  const hasSavedJobs = savedJobs.length > 0;
  const hasSearchResults = filteredJobs.length > 0;

  const handleCreateClick = () => {
    console.log('🔥 BUTTON CLICKED');
    console.log('🔥 onNavigate:', onNavigate);

    if (onNavigate) {
      console.log('🔥 CALLING onNavigate');

      onNavigate('home', 'vacancies');

      return;
    }

    console.log('🔥 FALLBACK REDIRECT');

    window.location.href = '/';
  };

  return (
    <main className={pageClass}>
      <style>
        {`
          @keyframes savedHeartBeat {
            0%, 100% { transform: scale(1) rotate(0deg); }
            18% { transform: scale(1.12) rotate(-5deg); }
            36% { transform: scale(0.96) rotate(4deg); }
            52% { transform: scale(1.08) rotate(-2deg); }
            70% { transform: scale(1) rotate(0deg); }
          }

          @keyframes savedFloatOne {
            0% { transform: translate3d(0, 10px, 0) scale(0.7); opacity: 0; }
            18% { opacity: 1; }
            100% { transform: translate3d(-18px, -56px, 0) scale(1.08); opacity: 0; }
          }

          @keyframes savedFloatTwo {
            0% { transform: translate3d(0, 8px, 0) scale(0.65); opacity: 0; }
            22% { opacity: 1; }
            100% { transform: translate3d(20px, -50px, 0) scale(1); opacity: 0; }
          }

          @keyframes savedShine {
            0% { transform: translateX(-120%) rotate(12deg); }
            100% { transform: translateX(140%) rotate(12deg); }
          }

          @keyframes savedFadeUp {
            0% { opacity: 0; transform: translateY(14px); }
            100% { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <div className={shellClass}>
        <section
          className={`${glassCardClass} relative overflow-hidden px-4 py-5 sm:px-6 sm:py-7 lg:px-8`}
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-emerald-200/35 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-blue-200/30 blur-3xl" />

          <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="flex min-w-0 items-start gap-4 max-[380px]:gap-3">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[24px] border border-rose-100 bg-gradient-to-br from-rose-50 to-white text-rose-500 shadow-[0_16px_36px_rgba(244,63,94,0.14)] max-[380px]:h-14 max-[380px]:w-14">
                <Heart
                  size={30}
                  fill="currentColor"
                  className="drop-shadow-sm"
                  style={{
                    animation: 'savedHeartBeat 2.2s ease-in-out infinite',
                  }}
                />

                <Heart
                  size={13}
                  fill="currentColor"
                  className="pointer-events-none absolute right-1 top-2 text-rose-400"
                  style={{
                    animation: 'savedFloatOne 2.6s ease-in-out infinite',
                  }}
                />

                <Heart
                  size={10}
                  fill="currentColor"
                  className="pointer-events-none absolute left-2 top-4 text-emerald-400"
                  style={{
                    animation: 'savedFloatTwo 2.8s ease-in-out infinite',
                    animationDelay: '0.45s',
                  }}
                />
              </div>

              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                  <Sparkles size={13} />
                  Обране
                </div>

                <h1 className="mt-3 text-[28px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[23px] sm:text-[34px]">
                  Збережені вакансії
                </h1>

                <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500 max-[380px]:text-[13px]">
                  Тут зібрані вакансії, які ти відмітив сердечком. Зручно
                  повернутися, порівняти умови й швидко відгукнутися.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:min-w-[300px]">
              <StatCard
                value={savedJobs.length}
                label="в обраному"
                Icon={Heart}
                accent="rose"
              />
              <StatCard
                value={citiesCount}
                label="міст"
                Icon={MapPin}
                accent="emerald"
              />
            </div>
          </div>
        </section>

        {hasSavedJobs && (
          <section className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Пошук по назві, місту, компанії..."
                className="min-h-13 w-full rounded-[22px] border border-white/80 bg-white/90 px-11 py-3 text-sm font-bold text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.06)] outline-none ring-1 ring-slate-200/70 transition placeholder:text-slate-400 hover:border-emerald-100 focus:border-emerald-200 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
                  aria-label="Очистити пошук"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="inline-flex min-h-13 items-center justify-center gap-2 rounded-[22px] border border-white/80 bg-white/90 px-4 text-xs font-black text-slate-500 shadow-[0_14px_40px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70">
              <BriefcaseBusiness size={16} className="text-emerald-600" />
              {filteredJobs.length} з {savedJobs.length} показано
            </div>
          </section>
        )}

        {!hasSavedJobs ? (
          <EmptySavedState onCreateClick={handleCreateClick} />
        ) : !hasSearchResults ? (
          <NoSearchResults search={search} onClear={() => setSearch('')} />
        ) : (
          <section className="mt-4 grid gap-3 sm:gap-4">
            {filteredJobs.map((job, index) => (
              <div
                key={job.id}
                className="relative"
                style={{
                  animation: 'savedFadeUp 0.34s ease both',
                  animationDelay: `${Math.min(index * 45, 360)}ms`,
                }}
              >
                <div className="pointer-events-none absolute -inset-1 rounded-[30px] bg-gradient-to-r from-emerald-100/0 via-emerald-100/60 to-rose-100/0 opacity-0 blur-xl transition group-hover:opacity-100" />

                <div className="group relative pt-3">
                  <JobCard job={job} />
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function StatCard({ value, label, Icon, accent = 'emerald' }) {
  const accentClass =
    accent === 'rose'
      ? 'bg-rose-50 text-rose-500 ring-rose-100'
      : 'bg-emerald-50 text-emerald-600 ring-emerald-100';

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-[0_14px_36px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/60 max-[380px]:p-3">
      <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-slate-50 to-transparent" />

      <div
        className={`relative flex h-10 w-10 items-center justify-center rounded-2xl ring-1 ${accentClass}`}
      >
        <Icon size={18} fill={accent === 'rose' ? 'currentColor' : 'none'} />
      </div>

      <div className="relative mt-3 text-2xl font-black leading-none tracking-[-0.04em] text-slate-950 max-[380px]:text-xl">
        {value}
      </div>

      <div className="relative mt-1 text-xs font-bold text-slate-500">
        {label}
      </div>
    </div>
  );
}

function EmptySavedState({ onCreateClick }) {
  return (
    <section
      className={`${glassCardClass} relative mt-4 overflow-hidden px-5 py-10 text-center sm:px-8 sm:py-14`}
    >
      <div className="pointer-events-none absolute left-1/2 top-10 h-40 w-40 -translate-x-1/2 rounded-full bg-rose-100/60 blur-3xl" />

      <div className="relative mx-auto max-w-[480px]">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-[32px] border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-emerald-50 text-rose-500 shadow-[0_20px_50px_rgba(244,63,94,0.14)]">
          <Heart
            size={44}
            fill="currentColor"
            style={{ animation: 'savedHeartBeat 2.15s ease-in-out infinite' }}
          />

          <Star
            size={15}
            fill="currentColor"
            className="absolute right-4 top-4 text-amber-400"
            style={{ animation: 'savedFloatOne 2.5s ease-in-out infinite' }}
          />

          <Heart
            size={14}
            fill="currentColor"
            className="absolute bottom-5 left-4 text-emerald-400"
            style={{
              animation: 'savedFloatTwo 2.8s ease-in-out infinite',
              animationDelay: '0.3s',
            }}
          />
        </div>

        <h2 className="mt-6 text-2xl font-black tracking-[-0.045em] text-slate-950 max-[380px]:text-xl">
          Обраних вакансій ще немає
        </h2>

        <p className="mx-auto mt-3 max-w-sm text-sm font-semibold leading-6 text-slate-500">
          Натискай на сердечко біля вакансій, які хочеш зберегти. Вони
          з’являться тут і не загубляться серед інших оголошень.
        </p>

        <button
          type="button"
          onClick={onCreateClick}
          className="group mt-6 inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 text-sm font-black text-white shadow-[0_16px_36px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5 active:translate-y-0"
        >
          Перейти до вакансій
          <ArrowRight
            size={16}
            className="transition group-hover:translate-x-0.5"
          />
        </button>
      </div>
    </section>
  );
}

function NoSearchResults({ search, onClear }) {
  return (
    <section
      className={`${glassCardClass} mt-4 px-5 py-10 text-center sm:px-8`}
    >
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] bg-slate-50 text-slate-400 ring-1 ring-slate-100">
        <Search size={30} />
      </div>

      <h2 className="mt-5 text-xl font-black tracking-[-0.04em] text-slate-950">
        Нічого не знайдено
      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm font-semibold leading-6 text-slate-500">
        За запитом <span className="font-black text-slate-700">“{search}”</span>{' '}
        немає збережених вакансій.
      </p>

      <button
        type="button"
        onClick={onClear}
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700"
      >
        Очистити пошук
      </button>
    </section>
  );
}

export default SavedJobs;
