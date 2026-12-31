// src/components/Gigs/GigList.jsx
import { useState, useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import GigCard from './GigCard';
import { useGigs } from './contexts/GigsContext';
import ListHeader from './ListHeader';
import TelegramBanner from './TelegramBanner';
import { filterItems } from '../utils/jobFilters';
import { plural } from '../utils/plural';
import { PageError } from './page/parts';

function GigList({ filters, searchQuery = '', onAddPostClick }) {
  const { gigs, loading, error, refreshGigs } = useGigs();

  const [sort, setSort] = useState('newest');

  const isSearchMatch = (gig, searchQueryValue) => {
    if (!searchQueryValue || searchQueryValue.trim() === '') return true;

    const query = searchQueryValue.toLowerCase().trim();
    const titleMatch = gig.title?.toLowerCase().includes(query) || false;
    const companyMatch = gig.company?.toLowerCase().includes(query) || false;
    const cityMatch = gig.city?.toLowerCase().includes(query) || false;

    let tagsMatch = false;
    if (gig.tags && Array.isArray(gig.tags)) {
      tagsMatch = gig.tags.some((tag) => {
        if (!tag) return false;
        return String(tag.label ?? tag).toLowerCase().includes(query);
      });
    }

    return titleMatch || companyMatch || cityMatch || tagsMatch;
  };

  const filteredGigs = useMemo(() => {
    return filterItems('gigs', gigs, filters).filter((gig) => isSearchMatch(gig, searchQuery));
  }, [gigs, filters, searchQuery]);

  const displayedGigs = useMemo(() => {
    if (!filteredGigs || !Array.isArray(filteredGigs)) return [];

    const sorted = [...filteredGigs];

    sorted.sort((a, b) => {
      // VIP статус - найвищий пріоритет
      const aIsVip = a?.is_vip === true;
      const bIsVip = b?.is_vip === true;

      // TOP статус (дійсний 3 дні)
      const aTopValid = a?.is_top === true;
      const bTopValid = b?.is_top === true;

      // VIP завжди вище за TOP і звичайні
      if (aIsVip && !bIsVip) return -1;
      if (!aIsVip && bIsVip) return 1;

      // Якщо обидва VIP або обидва не VIP, порівнюємо TOP
      if (aTopValid && !bTopValid) return -1;
      if (!aTopValid && bTopValid) return 1;

      // Сортування за зарплатою або датою
      if (sort === 'salary') {
        // «500–800» це два числа, беремо більше
        const getNumber = (str) =>
          Math.max(0, ...(String(str ?? '').replace(/\s/g, '').match(/\d+/g) || []).map(Number));
        return getNumber(b?.salary) - getNumber(a?.salary);
      }

      const aCreated = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const bCreated = b?.created_at ? new Date(b.created_at).getTime() : 0;
      return bCreated - aCreated;
    });

    return sorted;
  }, [filteredGigs, sort]);

  const total = displayedGigs.length;
  const noGigsAtAll = !gigs?.length;
  const failed = Boolean(error) && noGigsAtAll;

  return (
    <div id="gigs-section" className="w-full min-w-0">
      <ListHeader
        title={
          failed
            ? 'Фушки'
            : loading && total === 0
            ? 'Завантажуємо фушки'
            : `${total} ${plural(total, 'фушка', 'фушки', 'фушок')}`
        }
        sort={sort}
        onSortChange={setSort}
        salaryLabel="з вищою оплатою"
        addLabel="Додати фушку"
        onAdd={onAddPostClick}
      />

      {failed ? (
        <PageError onRetry={refreshGigs} />
      ) : total === 0 && !loading ? (
        <div className="flex flex-col items-start gap-6 rounded-[28px] bg-white p-7 sm:flex-row sm:items-center sm:p-9">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-[#FFF1D6] text-[#9A3412]">
            <CalendarDays size={38} strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="text-xl font-semibold text-ink">
              {noGigsAtAll ? 'Зараз відкритих фушок немає' : 'За цими умовами фушок немає'}
            </p>
            <p className="mb-5 mt-1.5 max-w-[560px] text-[17px] leading-normal text-[#48655C]">
              {noGigsAtAll
                ? 'Фушка це підробіток на день або кілька. Потрібні люди? Додайте свою.'
                : 'Змініть місто або приберіть слово з пошуку.'}
            </p>
            <button
              type="button"
              onClick={onAddPostClick}
              className="brand-gradient min-h-12 rounded-full px-6 font-semibold text-white transition"
            >
              Додати фушку
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
          {displayedGigs.map((gig) => (
            <GigCard key={gig.id} gig={gig} />
          ))}
        </div>
      )}

      <TelegramBanner />
    </div>
  );
}

export default GigList;
