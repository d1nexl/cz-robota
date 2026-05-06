import { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Sparkles,
  MapPin,
  BriefcaseBusiness,
  UsersRound,
  ArrowRight,
  CheckCircle2,
  Home,
  Wallet,
  Clock3,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

function useCountUp(target, duration = 1800) {
  const [count, setCount] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    let startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;

      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

      setCount(Math.floor(eased * target));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    }

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return count;
}

function formatNumber(n) {
  return Number(n || 0)
    .toLocaleString('uk-UA')
    .replace(',', ' ');
}

function AnimatedStat({ target, label, delay = 0, icon: Icon }) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const count = useCountUp(started ? target : 0);

  return (
    <div className="group flex min-w-0 items-center gap-3 rounded-3xl border border-white/80 bg-white/75 px-4 py-3 shadow-[0_14px_34px_rgba(15,23,42,0.07)] backdrop-blur-2xl transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(15,23,42,0.10)]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 transition group-hover:bg-emerald-600 group-hover:text-white">
        <Icon size={18} />
      </div>

      <div className="min-w-0 text-left leading-tight">
        <div className="text-lg font-black tracking-tight text-slate-950">
          {formatNumber(count)}
        </div>
        <div className="text-xs font-bold text-slate-500">{label}</div>
      </div>
    </div>
  );
}

function Hero({ onSearch, onReset, hasActiveFilters }) {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [stats, setStats] = useState({ jobsCount: 0, resumesCount: 0 });
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { count: jobsCount, error: jobsError } = await supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true });

        if (jobsError) console.error('Error fetching jobs count:', jobsError);

        const { count: resumesCount, error: resumesError } = await supabase
          .from('resumes')
          .select('*', { count: 'exact', head: true });

        if (resumesError) {
          console.error('Error fetching resumes count:', resumesError);
        }

        setStats({
          jobsCount: jobsCount || 0,
          resumesCount: resumesCount || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();
  }, []);

  function scrollToJobs() {
    setTimeout(() => {
      const jobsSection =
        document.getElementById('jobs-section') ||
        document.getElementById('vacancies') ||
        document.querySelector('[data-jobs-section]');

      if (jobsSection) {
        jobsSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }, 100);
  }

  function handleSearch() {
    if (onSearch) {
      onSearch(query);
      setHasSearched(true);
    }

    scrollToJobs();
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSearch();
  }

  function handleReset() {
    setQuery('');
    setHasSearched(false);
    if (onReset) onReset();
  }

  const showResetButton = hasSearched || hasActiveFilters;

  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200/80 bg-[#f6faf8] px-4 pb-7 pt-8 sm:px-6 sm:pb-9 sm:pt-10 lg:pb-10 lg:pt-14 xl:pt-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(16,185,129,0.20),transparent_28%),radial-gradient(circle_at_82%_14%,rgba(56,189,248,0.18),transparent_26%),linear-gradient(180deg,#ffffff_0%,#f7fbfa_52%,#f2f8f6_100%)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-px w-[86%] -translate-x-1/2 bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent" />
      <div className="pointer-events-none absolute -left-32 top-8 h-96 w-96 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-10 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-40 w-[70%] -translate-x-1/2 rounded-full bg-white/60 blur-3xl" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-7 lg:grid-cols-[1.08fr_0.92fr] xl:gap-10">
        <div className="text-center lg:text-left">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/75 px-4 py-2 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-700 shadow-sm backdrop-blur-xl sm:text-xs">
            <Sparkles size={15} />
            Robota-CZ
          </div>

          <h1 className="text-balance text-[34px] font-black leading-[1.02] tracking-[-0.055em] text-slate-950 sm:text-5xl md:text-6xl lg:text-[68px] xl:text-7xl">
            Робота в Чехії
            <span className="block bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500 bg-clip-text text-transparent">
              без зайвих пошуків
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm leading-7 text-slate-600 sm:text-base md:text-lg lg:mx-0">
            Знайди вакансії за містом, зарплатою, житлом, графіком та типом
            роботи. Все зручно зібрано в одному місці.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-500 sm:text-sm lg:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 shadow-sm ring-1 ring-slate-200/70">
              <CheckCircle2 size={15} className="text-emerald-600" />
              прямий контакт
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 shadow-sm ring-1 ring-slate-200/70">
              <CheckCircle2 size={15} className="text-emerald-600" />
              зручні фільтри
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 shadow-sm ring-1 ring-slate-200/70">
              <CheckCircle2 size={15} className="text-emerald-600" />
              швидкий пошук
            </span>
          </div>

          <div className="mt-6 max-w-4xl lg:max-w-2xl">
            <div className="rounded-[32px] border border-white/80 bg-white/75 p-2 shadow-[0_24px_70px_rgba(15,23,42,0.10)] backdrop-blur-2xl sm:p-3">
              <div className="flex flex-col gap-2 rounded-[24px] border border-slate-200/80 bg-white p-2 shadow-inner min-[481px]:flex-row min-[481px]:items-center">
                <div className="flex min-h-13 flex-1 items-center gap-2 rounded-2xl px-2 min-[381px]:gap-3 sm:px-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 min-[381px]:h-11 min-[381px]:w-11">
                    <Search size={20} />
                  </div>
                  <input
                    className="w-full min-w-0 bg-transparent text-[16px] font-medium text-slate-900 outline-none placeholder:text-slate-400 sm:text-base"
                    placeholder="Посада, місто або слово..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                  />
                  {showResetButton && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="hidden h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 lg:inline-flex"
                    >
                      <X size={14} />
                      Скинути
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSearch}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 text-sm font-black text-white shadow-[0_14px_32px_rgba(16,185,129,0.30)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(16,185,129,0.38)] active:translate-y-0 min-[481px]:w-auto min-[481px]:min-w-36"
                >
                  Шукати
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
            {showResetButton && (
              <div className="mt-3 flex justify-center lg:hidden">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/75 px-4 py-2 text-xs font-bold text-slate-500 shadow-sm backdrop-blur-xl transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <X size={14} />
                  Скинути пошук
                </button>
              </div>
            )}
          </div>

          {isLoadingStats ? (
            <div className="mt-4 hidden max-w-4xl grid-cols-1 gap-3 sm:grid sm:grid-cols-3 lg:max-w-3xl">
              <div className="h-[72px] animate-pulse rounded-3xl bg-white/75 shadow-sm" />
              <div className="h-[72px] animate-pulse rounded-3xl bg-white/75 shadow-sm" />
              <div className="h-[72px] animate-pulse rounded-3xl bg-white/75 shadow-sm" />
            </div>
          ) : (
            <div className="mt-4 hidden max-w-4xl grid-cols-1 gap-3 sm:grid sm:grid-cols-3 lg:max-w-3xl">
              <AnimatedStat
                target={stats.jobsCount}
                label="вакансій"
                delay={250}
                icon={BriefcaseBusiness}
              />

              <AnimatedStat
                target={stats.resumesCount}
                label="резюме"
                delay={450}
                icon={UsersRound}
              />

              <div className="group flex min-w-0 items-center gap-3 rounded-3xl border border-white/80 bg-white/75 px-3.5 py-3 shadow-[0_14px_34px_rgba(15,23,42,0.07)] backdrop-blur-2xl transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(15,23,42,0.10)]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <MapPin size={18} />
                </div>

                <div className="min-w-0 text-left leading-tight">
                  <div className="text-sm font-black leading-tight text-slate-950">
                    Praha, Brno, Plzeň
                  </div>
                  <div className="text-xs font-bold text-slate-500">
                    та інші міста
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="hidden lg:block">
          <div className="relative mx-auto max-w-[390px] xl:max-w-md">
            <div className="absolute -left-8 top-10 h-24 w-24 rounded-full bg-emerald-300/30 blur-2xl" />
            <div className="absolute -right-8 bottom-10 h-28 w-28 rounded-full bg-sky-300/30 blur-2xl" />

            <div className="relative rounded-[34px] border border-white/80 bg-white/70 p-3 shadow-[0_26px_70px_rgba(15,23,42,0.13)] backdrop-blur-2xl xl:p-4">
              <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-inner">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">
                      Підібрано для тебе
                    </p>
                    <h3 className="mt-1 text-xl font-black tracking-tight text-slate-950">
                      Вакансії з житлом
                    </h3>
                  </div>

                  <div className="rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-700 ring-1 ring-emerald-100">
                    194
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-black text-slate-950">
                          Працівник складу
                        </h4>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                          Praha · повна зайнятість
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">
                        TOP
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        <Wallet size={13} />
                        180 Kč/год
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        <Home size={13} />
                        житло
                      </span>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-black text-slate-950">
                          Пакування товарів
                        </h4>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                          Brno · денні зміни
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
                        Нове
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        <Wallet size={13} />
                        160 Kč/год
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        <Clock3 size={13} />
                        8–12 год
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white shadow-[0_16px_36px_rgba(16,185,129,0.28)]">
                  <p className="text-sm font-black">
                    Обери фільтри — і дивись тільки потрібні вакансії
                  </p>
                  <p className="mt-1 text-xs font-semibold text-white/75">
                    Місто, зарплата, житло, графік, тип договору
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
