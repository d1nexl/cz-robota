import { Fragment, useState, useMemo, useEffect } from 'react';
import JobCard from './JobCard';
import { useJobs } from '../components/contexts/JobsContext';
import SalaryCalculator from './SalaryCalculator';
import TelegramBanner from './TelegramBanner';
import SortMenu from './SortMenu';
import { filterItems } from '../utils/jobFilters';
import { jobDistance } from '../utils/nearby';
import { plural } from '../utils/plural';
import { jobSource } from '../utils/jobSource';
import { salaryRank } from '../utils/salary';
import { PageError } from './page/parts';

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;
// Калькулятор займає дві клітинки сітки, тож ряди виходять повними
const FIRST_PAGE = 22;
const PAGE = 24;
const CALC_AFTER = 2;

// Вакансії самих роботодавців вище за сьогоднішні вакансії служби зайнятості
const listDate = (job) => {
  const created = job?.created_at ? new Date(job.created_at).getTime() : 0;
  return jobSource(job) ? created - 24 * 60 * 60 * 1000 : created;
};

function JobList({ filters, searchQuery = '', onReset }) {
  const { jobs, isLoading, error, refreshJobs } = useJobs();

  const [sort, setSort] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(FIRST_PAGE);
  const { near } = filters;
  const isNear = Boolean(near);

  // Коли шукають поруч, найближчі вгорі
  useEffect(() => setSort(isNear ? 'near' : 'newest'), [isNear]);

  useEffect(() => {
    setVisibleCount(FIRST_PAGE);
  }, [filters, searchQuery, sort]);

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
    return filterItems('vacancy', jobs, filters).filter((job) => isSearchMatch(job, searchQuery));
  }, [jobs, filters, searchQuery]);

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

      // Сортування за відстанню, зарплатою або датою
      if (sort === 'near' && near) return jobDistance(a, near) - jobDistance(b, near) || listDate(b) - listDate(a);
      if (sort === 'salary') return salaryRank(b?.salary) - salaryRank(a?.salary);

      return listDate(b) - listDate(a);
    });

    return sorted;
  }, [filteredJobs, sort, near]);

  const total = displayedJobs.length;
  // Список не завантажився: це не те саме, що «за вашими умовами нічого немає»
  const failed = Boolean(error) && !jobs.length;

  return (
    <div id="jobs-section" className="w-full min-w-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2
          aria-live="polite"
          className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[30px]"
        >
          {failed
            ? 'Вакансії'
            : isLoading && total === 0
              ? 'Завантажуємо вакансії'
              : `${total} ${plural(total, 'вакансія', 'вакансії', 'вакансій')}`}
        </h2>
        <SortMenu value={sort} onChange={setSort} salaryLabel="з вищою зарплатою" near={isNear} />
      </div>

      {failed && <PageError onRetry={refreshJobs} />}

      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
        {total === 0 && !isLoading && !failed && (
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
            <JobCard job={job} distance={near ? jobDistance(job, near) : null} />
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
    </div>
  );
}

export default JobList;
