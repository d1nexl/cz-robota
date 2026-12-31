import { useMemo } from 'react';
import { useJobs } from '../components/contexts/JobsContext';
import { FILTERS, jobMatches } from '../seo/config';
import { listingText } from '../seo/texts';

const SHOWN = 50;

// Вакансії сторінки міста чи категорії. Беремо їх із уже завантаженого списку, без нового запиту до бази.
// total і text рахуються за всіма вакансіями сторінки, а не лише за тими, що показані картками
export function useListing({ profession = null, city = null, filter = null }) {
  const { rows, isLoading, error, refreshJobs } = useJobs();
  // Поки список оновлюється, показуємо попередній. error лише тоді, коли показати нічого
  const loading = isLoading && !rows.length;
  const failed = Boolean(error) && !rows.length;

  return useMemo(() => {
    const sel = { profession, city, filter };
    const empty = !profession && !city && !filter;
    if (loading || failed || empty) return { jobs: [], total: 0, text: null, loading, failed, retry: refreshJobs };

    const found = rows.filter((job) => jobMatches(job, sel));
    // На сторінках «для жінок» і «для чоловіків» спершу саме такі вакансії, потім «для всіх»
    const byGender = FILTERS[filter]?.field === 'gender_audience';
    const jobs = [...found].sort(
      (a, b) =>
        Number(Boolean(b.is_vip)) - Number(Boolean(a.is_vip)) ||
        (byGender ? b.gender_audience.localeCompare(a.gender_audience) : 0) ||
        new Date(b.created_at) - new Date(a.created_at),
    );
    return { jobs: jobs.slice(0, SHOWN), total: found.length, text: listingText(sel, found), loading, failed, retry: refreshJobs };
  }, [rows, loading, failed, refreshJobs, profession, city, filter]);
}
