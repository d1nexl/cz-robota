import { Fragment, useState, useMemo, useEffect } from 'react';
import JobCard from './JobCard';
import { useJobs } from '../components/contexts/JobsContext';
import ScrollToTop from './ScrollToTop';
import SalaryCalculator from './SalaryCalculator';
import TelegramBanner from './TelegramBanner';
import { plural } from '../utils/plural';

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;
// Калькулятор займає дві клітинки сітки, тож ряди виходять повними
const FIRST_PAGE = 22;
const PAGE = 24;
const CALC_AFTER = 2;

function JobList({ filters, searchQuery = '', onReset }) {
  const { jobs, isLoading } = useJobs();

  const [sort, setSort] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(FIRST_PAGE);

  useEffect(() => {
    setVisibleCount(FIRST_PAGE);
  }, [filters, searchQuery, sort]);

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

  const total = displayedJobs.length;

  return (
    <div id="jobs-section" className="w-full min-w-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2
          aria-live="polite"
          className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[30px]"
        >
          {isLoading && total === 0
            ? 'Завантажуємо вакансії'
            : `${total} ${plural(total, 'вакансія', 'вакансії', 'вакансій')}`}
        </h2>
        <label className="flex min-h-11 items-center gap-2 text-[15px] text-[#48655C]">
          Спочатку
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="min-h-11 cursor-pointer bg-transparent font-semibold [field-sizing:content] text-emerald-700 outline-none"
          >
            <option value="newest">нові</option>
            <option value="salary">з вищою зарплатою</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
        {total === 0 && !isLoading && (
          <div className="flex flex-col items-start justify-center gap-4 rounded-[28px] bg-white p-7 xl:col-span-2">
            <p className="text-[17px] leading-normal text-ink">
              За цими умовами вакансій немає. Приберіть одну з умов або змініть
              місто.
            </p>
            <button
              type="button"
              onClick={onReset}
              className="brand-gradient min-h-12 rounded-full px-6 font-semibold text-white transition hover:brightness-110"
            >
              Скинути умови
            </button>
          </div>
        )}
        {displayedJobs.slice(0, visibleCount).map((job, index) => (
          <Fragment key={job.id}>
            {index === CALC_AFTER && <SalaryCalculator className="md:row-span-2" />}
            <JobCard job={job} />
          </Fragment>
        ))}
        {total <= CALC_AFTER && !isLoading && <SalaryCalculator />}
      </div>

      {total > visibleCount && (
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + PAGE)}
            className="min-h-14 rounded-full bg-[#D5F6E9] px-9 text-[17px] font-semibold text-emerald-800 transition hover:bg-[#BDF0DB]"
          >
            Показати ще
          </button>
        </div>
      )}

      <TelegramBanner />
      <ScrollToTop />
    </div>
  );
}

export default JobList;
