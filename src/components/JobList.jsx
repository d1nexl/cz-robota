import { useState, useMemo, useEffect, useRef } from 'react';
import {
  LayoutList,
  LayoutGrid,
  TrendingUp,
  DollarSign,
  Search,
  Plus,
  ChevronDown,
  BellRing,
  Send,
  CheckCircle2,
} from 'lucide-react';
import JobCard from './JobCard';
import { useJobs } from '../components/contexts/JobsContext';
import ScrollToTop from './ScrollToTop';

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

function JobList({ filters, searchQuery = '', onAddPostClick }) {
  const { jobs } = useJobs();

  const [sort, setSort] = useState('newest');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);

  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem('jobsViewMode');
    return saved === 'grid' ? 'grid' : 'list';
  });

  useEffect(() => {
    localStorage.setItem('jobsViewMode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setIsSortOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setIsSortOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const CITY_ID_TO_NORMALIZED = {
    praha: 'Praha',
    brno: 'Brno',
    plzen: 'Plzeň',
    ostrava: 'Ostrava',
    mlada: 'Mladá Boleslav',
    liberec: 'Liberec',
    olomouc: 'Olomouc',
    ceske: 'České Budějovice',
    hradec: 'Hradec Králové',
  };

  const KNOWN_NORMALIZED_CITIES = Object.values(CITY_ID_TO_NORMALIZED);

  const normalizeFallbackCity = (value = '') =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[.,/\\;:_|()[\]{}]+/g, ' ')
      .replace(/[-–—]+/g, ' ')
      .replace(/\bčr\b/g, 'cesko')
      .replace(/\bcz\b/g, 'cesko')
      .replace(/\bceska republika\b/g, 'cesko')
      .replace(/\bchehiya\b/g, 'cesko')
      .replace(/\bchexiya\b/g, 'cesko')
      .replace(/\bokres\b/g, ' ')
      .replace(/\bokoli\b/g, ' ')
      .replace(/\bokolice\b/g, ' ')
      .replace(/\bbilya\b/g, ' ')
      .replace(/\bnear\b/g, ' ')
      .replace(/\bmesto\b/g, ' mesto ')
      .replace(/\s+/g, ' ')
      .trim();

  const fallbackNormalizeToCanonical = (city) => {
    const normalized = normalizeFallbackCity(city);
    if (!normalized) return null;

    if (
      normalized.includes('praha') ||
      normalized.includes('prague') ||
      normalized.includes('praga') ||
      normalized.includes('прага')
    ) {
      return 'Praha';
    }

    if (normalized.includes('brno') || normalized.includes('брно')) {
      return 'Brno';
    }

    if (
      normalized.includes('plzen') ||
      normalized.includes('pilsen') ||
      normalized.includes('plzen mesto') ||
      normalized.includes('пльзень') ||
      normalized.includes('плзень')
    ) {
      return 'Plzeň';
    }

    if (normalized.includes('ostrava') || normalized.includes('острава')) {
      return 'Ostrava';
    }

    if (
      normalized.includes('mlada boleslav') ||
      normalized.includes('млада болеслав')
    ) {
      return 'Mladá Boleslav';
    }

    if (normalized.includes('liberec') || normalized.includes('ліберець')) {
      return 'Liberec';
    }

    if (normalized.includes('olomouc') || normalized.includes('оломоуц')) {
      return 'Olomouc';
    }

    if (
      normalized.includes('ceske budejovice') ||
      normalized.includes('budejovice') ||
      normalized.includes('будейовіце')
    ) {
      return 'České Budějovice';
    }

    if (
      normalized.includes('hradec kralove') ||
      normalized.includes('градец')
    ) {
      return 'Hradec Králové';
    }

    return normalized || null;
  };

  const isCityMatch = (job, selectedCities) => {
    if (!selectedCities || selectedCities.length === 0) return true;

    const normalizedJobCity = fallbackNormalizeToCanonical(
      job?.normalized_city || job?.city || '',
    );

    if (!normalizedJobCity) return false;

    return selectedCities.some((cityId) => {
      if (cityId === 'other') {
        return !KNOWN_NORMALIZED_CITIES.includes(normalizedJobCity);
      }

      return CITY_ID_TO_NORMALIZED[cityId] === normalizedJobCity;
    });
  };

  const isSearchMatch = (job, searchQueryValue) => {
    if (!searchQueryValue || searchQueryValue.trim() === '') return true;

    const query = searchQueryValue.toLowerCase().trim();

    const titleMatch = job.title?.toLowerCase().includes(query) || false;
    const companyMatch = job.company?.toLowerCase().includes(query) || false;
    const cityMatch =
      job.city?.toLowerCase().includes(query) ||
      job.normalized_city?.toLowerCase().includes(query) ||
      false;

    let tagsMatch = false;

    if (job.tags && Array.isArray(job.tags)) {
      tagsMatch = job.tags.some((tag) => {
        if (!tag) return false;

        const tagLabel = typeof tag === 'object' ? tag.label : tag;
        return tagLabel?.toLowerCase().includes(query) || false;
      });
    }

    return titleMatch || companyMatch || cityMatch || tagsMatch;
  };

  const filteredJobs = useMemo(() => {
    if (!jobs || !Array.isArray(jobs)) return [];

    let result = [...jobs];

    if (filters.cities && filters.cities.length > 0) {
      result = result.filter((job) => isCityMatch(job, filters.cities));
    }

    if (filters.industries && filters.industries.length > 0) {
      result = result.filter((job) => {
        if (!job.industry) return false;
        return filters.industries.includes(job.industry.toLowerCase());
      });
    }

    if (filters.languages && filters.languages.length > 0) {
      result = result.filter((job) => {
        if (!job.tags || !Array.isArray(job.tags)) return false;

        const languageMap = {
          bez: ['Без чеської', 'bez'],
          bazova: ['Базова чеська', 'bazova'],
          vilna: ['Вільна чеська', 'vilna'],
        };

        return filters.languages.some((langId) => {
          const possibleValues = languageMap[langId] || [langId];

          return job.tags.some((tag) => {
            const tagLabel = typeof tag === 'object' ? tag.label : tag;

            return (
              tagLabel &&
              possibleValues.some((val) =>
                tagLabel.toLowerCase().includes(val.toLowerCase()),
              )
            );
          });
        });
      });
    }

    if (filters.contracts && filters.contracts.length > 0) {
      result = result.filter((job) => {
        if (!job.tags || !Array.isArray(job.tags)) return false;

        const contractMap = {
          hpp: ['HPP', 'HPP (повна офіційна)', 'HPP (повна, офіційна)'],
          dpc: [
            'DPČ',
            'DPČ (основна робота через агентуру)',
            'DPC',
            'DPC (основна робота через агентуру)',
          ],
          dpp: ['DPP', 'DPP (підробіток)'],
        };

        return filters.contracts.some((contractId) => {
          const possibleValues = contractMap[contractId] || [
            contractId.toUpperCase(),
          ];

          const hasInTags = job.tags.some((tag) => {
            const tagLabel = typeof tag === 'object' ? tag.label : tag;

            return (
              tagLabel &&
              possibleValues.some((val) =>
                tagLabel.toUpperCase().includes(val.toUpperCase()),
              )
            );
          });

          const hasInField =
            job.contractType &&
            possibleValues.some((val) =>
              job.contractType.toUpperCase().includes(val.toUpperCase()),
            );

          return hasInTags || hasInField;
        });
      });
    }

    if (filters.workType && filters.workType.length > 0) {
      result = result.filter((job) => {
        const workTypeMap = {
          direct: ['Прямий роботодавець', 'direct', 'Direct'],
          agency: ['Через агентство', 'agency', 'Agency'],
        };

        return filters.workType.some((workTypeId) => {
          const possibleValues = workTypeMap[workTypeId] || [workTypeId];

          const hasInTags =
            job.tags &&
            job.tags.some((tag) => {
              const tagLabel = typeof tag === 'object' ? tag.label : tag;

              return (
                tagLabel &&
                possibleValues.some((val) =>
                  tagLabel.toLowerCase().includes(val.toLowerCase()),
                )
              );
            });

          const hasInField =
            job.workType &&
            possibleValues.some((val) =>
              job.workType.toLowerCase().includes(val.toLowerCase()),
            );

          return hasInTags || hasInField;
        });
      });
    }

    if (filters.employment && filters.employment.length > 0) {
      result = result.filter((job) => {
        return filters.employment.some((employmentId) => {
          if (employmentId === 'full')
            return job.schedule === 'Повна зайнятість';
          if (employmentId === 'part')
            return job.schedule === 'Часткова зайнятість';
          if (employmentId === 'shift')
            return job.schedule === 'Змінний графік';
          return false;
        });
      });
    }

    if (filters.experience && filters.experience.length > 0) {
      result = result.filter((job) => {
        return filters.experience.some((expId) => {
          if (expId === 'no') return job.experience === 'no';
          if (expId === 'junior') return job.experience === 'junior';
          if (expId === 'senior') return job.experience === 'senior';
          return false;
        });
      });
    }

    if (filters.housing && filters.housing.length > 0) {
      result = result.filter((job) => {
        return filters.housing.some((housingId) => {
          if (housingId === 'provide') return job.housing === 'provide';
          if (housingId === 'help') return job.housing === 'help';
          if (housingId === 'not') return job.housing === 'not';
          return false;
        });
      });
    }

    if (filters.insurance && filters.insurance.length > 0) {
      result = result.filter((job) => {
        return filters.insurance.some((insuranceId) => {
          if (insuranceId === 'yes') return job.medical_insurance === true;
          if (insuranceId === 'no') return job.medical_insurance === false;
          return false;
        });
      });
    }

    if (filters.advances && filters.advances.length > 0) {
      result = result.filter((job) => {
        return filters.advances.some((advancesId) => {
          if (advancesId === 'yes') return job.advances === true;
          if (advancesId === 'no') return job.advances === false;
          return false;
        });
      });
    }

    if (filters.genderAudience && filters.genderAudience.length > 0) {
      result = result.filter((job) => {
        return filters.genderAudience.includes(job.gender_audience);
      });
    }

    if (filters.couples !== null && filters.couples !== undefined) {
      result = result.filter((job) => job.couples === filters.couples);
    }

    if (filters.remote !== null && filters.remote !== undefined) {
      result = result.filter((job) => job.remote === filters.remote);
    }

    result = result.filter((job) => isSearchMatch(job, searchQuery));

    return result;
  }, [jobs, filters, searchQuery]);

  // src/components/JobList.jsx - змінити функцію displayedJobs

  const displayedJobs = useMemo(() => {
    if (!filteredJobs || !Array.isArray(filteredJobs)) return [];

    const sorted = [...filteredJobs];

    sorted.sort((a, b) => {
      const now = Date.now();

      // VIP статус - найвищий пріоритет
      const aIsVip = a?.isVip === true || a?.is_vip === true;
      const bIsVip = b?.isVip === true || b?.is_vip === true;

      // TOP статус (дійсний 3 дні)
      const aTopValid =
        (a?.is_top === true || a?.is_top === 'true') &&
        a?.top_at &&
        now - new Date(a.top_at).getTime() < TOP_DURATION;

      const bTopValid =
        (b?.is_top === true || b?.is_top === 'true') &&
        b?.top_at &&
        now - new Date(b.top_at).getTime() < TOP_DURATION;

      // VIP завжди вище за TOP і звичайні
      if (aIsVip && !bIsVip) return -1;
      if (!aIsVip && bIsVip) return 1;

      // Якщо обидва VIP або обидва не VIP, порівнюємо TOP
      if (aTopValid && !bTopValid) return -1;
      if (!aTopValid && bTopValid) return 1;

      // Якщо обидва TOP, сортуємо за датою top_at (новіші вище)
      if (aTopValid && bTopValid) {
        const aTopAt = a?.top_at ? new Date(a.top_at).getTime() : 0;
        const bTopAt = b?.top_at ? new Date(b.top_at).getTime() : 0;
        if (aTopAt !== bTopAt) return bTopAt - aTopAt;
      }

      // Сортування за зарплатою або датою
      if (sort === 'salary') {
        const getNumber = (str) =>
          parseInt(str?.replace(/[^0-9]/g, ''), 10) || 0;
        return getNumber(b?.salary) - getNumber(a?.salary);
      }

      const aCreated = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const bCreated = b?.created_at ? new Date(b.created_at).getTime() : 0;
      return bCreated - aCreated;
    });

    return sorted;
  }, [filteredJobs, sort]);

  const sortOptions = [
    {
      value: 'newest',
      label: 'Новіші спочатку',
      icon: <TrendingUp size={15} />,
    },
    {
      value: 'salary',
      label: 'За зарплатою',
      icon: <DollarSign size={15} />,
    },
  ];

  const currentSort =
    sortOptions.find((option) => option.value === sort) || sortOptions[0];

  const handleSortSelect = (value) => {
    setSort(value);
    setIsSortOpen(false);
  };

  return (
    <div
      id="jobs-section"
      className="mx-auto w-full max-w-full min-w-0 flex-1 overflow-hidden px-2 sm:px-0"
    >
      <section className="mb-3 overflow-hidden rounded-[22px] border border-sky-200/70 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_34%),linear-gradient(135deg,rgba(239,246,255,0.96),rgba(248,250,252,0.98))] p-4 shadow-[0_16px_42px_rgba(14,165,233,0.10)] max-[380px]:rounded-[20px] max-[380px]:p-3 sm:mb-4 sm:rounded-[28px] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4 max-[380px]:gap-2">
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-[0_14px_28px_rgba(14,165,233,0.24)] sm:flex">
              <BellRing size={24} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 inline-flex max-w-full items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-sky-700 max-[380px]:text-[10px]">
                Telegram бот
              </div>

              <h2 className="max-w-full break-words text-[19px] font-black leading-tight tracking-[-0.03em] text-slate-950 max-[380px]:text-[17px] sm:text-2xl">
                Не пропускай нові вакансії
              </h2>

              <p className="mt-2 max-w-full break-words text-[13px] leading-6 text-slate-600 max-[380px]:text-[12px] max-[380px]:leading-5 sm:text-sm">
                Отримуй вакансії прямо в Telegram по своїх фільтрах: місто,
                зарплата, житло, для пар і т.д.
              </p>

              <div className="mt-3 hidden flex-wrap gap-2 sm:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-white/75 px-3 py-1 text-xs font-bold text-sky-700">
                  <CheckCircle2 size={14} />
                  по місту
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-white/75 px-3 py-1 text-xs font-bold text-sky-700">
                  <CheckCircle2 size={14} />
                  по зарплаті
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-white/75 px-3 py-1 text-xs font-bold text-sky-700">
                  <CheckCircle2 size={14} />з житлом
                </span>
              </div>
            </div>
          </div>

          <a
            href="https://t.me/robotaczcz_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-sky-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(14,165,233,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(14,165,233,0.34)] max-[380px]:min-h-11 max-[380px]:text-[13px] sm:w-auto sm:px-5 lg:min-w-[230px] lg:rounded-full"
          >
            <Send size={18} fill="currentColor" className="shrink-0" />
            <span className="min-w-0 truncate">Увімкнути в Telegram</span>
          </a>
        </div>
      </section>

      <div className="relative z-20 mb-3 flex items-center justify-between gap-2 rounded-[22px] border border-slate-200/80 bg-white/80 p-2.5 shadow-[0_14px_34px_rgba(15,23,42,0.06)] backdrop-blur-2xl max-[380px]:rounded-[20px] max-[380px]:p-2 sm:mb-4 sm:rounded-[26px] sm:p-4">
        <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-2.5 py-2 text-[11px] font-bold text-slate-600 max-[380px]:gap-1 max-[380px]:px-2 sm:gap-2 sm:px-4 sm:text-sm">
          <LayoutList
            size={16}
            className="shrink-0 text-emerald-600 max-[380px]:h-4 max-[380px]:w-4"
          />
          <span className="hidden xs:inline">Знайдено</span>
          <span className="max-[380px]:hidden">Знайдено</span>
          <strong className="text-sm font-black text-emerald-600 sm:text-base">
            {displayedJobs.length}
          </strong>
          <span className="max-[360px]:hidden">вакансій</span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2 max-[380px]:gap-1.5">
          <div className="hidden rounded-full border border-slate-200 bg-slate-50/80 p-1 shadow-inner sm:flex">
            <button
              type="button"
              className={[
                'flex h-10 w-10 items-center justify-center rounded-full transition',
                viewMode === 'list'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_22px_rgba(16,185,129,0.25)]'
                  : 'text-slate-500 hover:bg-white hover:text-emerald-600',
              ].join(' ')}
              onClick={() => setViewMode('list')}
              title="Список"
            >
              <LayoutList size={17} />
            </button>

            <button
              type="button"
              className={[
                'flex h-10 w-10 items-center justify-center rounded-full transition',
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_22px_rgba(16,185,129,0.25)]'
                  : 'text-slate-500 hover:bg-white hover:text-emerald-600',
              ].join(' ')}
              onClick={() => setViewMode('grid')}
              title="Плитка"
            >
              <LayoutGrid size={17} />
            </button>
          </div>

          <div className="relative shrink-0" ref={sortRef}>
            <button
              type="button"
              className={[
                'inline-flex h-10 w-10 items-center justify-center gap-1 rounded-full border bg-white px-0 text-sm font-bold shadow-sm transition sm:h-11 sm:w-auto sm:min-w-[188px] sm:justify-between sm:gap-2 sm:px-4',
                isSortOpen
                  ? 'border-emerald-300 text-emerald-700 shadow-[0_12px_28px_rgba(16,185,129,0.14)]'
                  : 'border-slate-200 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700',
              ].join(' ')}
              onClick={() => setIsSortOpen((prev) => !prev)}
              aria-expanded={isSortOpen}
              aria-haspopup="menu"
            >
              <span className="flex items-center text-slate-500">
                {currentSort.icon}
              </span>
              <span className="hidden sm:inline">{currentSort.label}</span>
              <ChevronDown
                size={14}
                className={`hidden transition sm:block ${
                  isSortOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isSortOpen && (
              <div
                className="absolute right-0 top-[calc(100%+10px)] z-[9999] w-[205px] max-w-[calc(100vw-32px)] rounded-3xl border border-slate-200 bg-white/95 p-2 shadow-[0_24px_60px_rgba(15,23,42,0.18)] backdrop-blur-2xl max-[380px]:right-[-4px] max-[380px]:w-[190px] max-[380px]:rounded-2xl"
                role="menu"
              >
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={[
                      'flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-bold transition max-[380px]:text-[13px]',
                      sort === option.value
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-700 hover:bg-slate-50',
                    ].join(' ')}
                    onClick={() => handleSortSelect(option.value)}
                    role="menuitem"
                  >
                    <span className="shrink-0">{option.icon}</span>
                    <span className="truncate">{option.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mb-3 sm:mb-4">
        <button
          type="button"
          onClick={onAddPostClick}
          className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white/80 px-3 text-sm font-black text-emerald-700 shadow-[0_12px_28px_rgba(15,23,42,0.05)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 max-[380px]:min-h-11 max-[380px]:text-[13px]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
            <Plus size={16} />
          </span>
          <span className="truncate">Додати оголошення</span>
        </button>
      </div>

      {displayedJobs.length === 0 ? (
        <div className="rounded-[26px] border border-slate-200 bg-white/80 px-4 py-12 text-center shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-xl sm:rounded-[30px] sm:px-5 sm:py-14">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-50 text-slate-400 ring-1 ring-slate-100 sm:h-16 sm:w-16">
            <Search size={30} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-black text-slate-950 sm:text-lg">
            Нічого не знайдено
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Спробуйте змінити параметри фільтрації або пошуку.
          </p>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'overflow-visible flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-4'
              : 'overflow-visible flex flex-col gap-3'
          }
        >
          {displayedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      <ScrollToTop />
    </div>
  );
}

export default JobList;
