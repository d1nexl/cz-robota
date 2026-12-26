// src/components/Gigs/GigList.jsx
import { useState, useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import GigCard from './GigCard';
import { useGigs } from './contexts/GigsContext';
import ScrollToTop from './ScrollToTop';
import ListHeader from './ListHeader';
import TelegramBanner from './TelegramBanner';
import { plural } from '../utils/plural';

function GigList({ filters, searchQuery = '', onAddPostClick }) {
  const { gigs, loading } = useGigs();

  const [sort, setSort] = useState('newest');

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

  const isCityMatch = (gig, selectedCities) => {
    if (!selectedCities || selectedCities.length === 0) return true;

    const normalizedJobCity = fallbackNormalizeToCanonical(gig?.city || '');

    if (!normalizedJobCity) return false;

    return selectedCities.some((cityId) => {
      if (cityId === 'other') {
        return !KNOWN_NORMALIZED_CITIES.includes(normalizedJobCity);
      }
      return CITY_ID_TO_NORMALIZED[cityId] === normalizedJobCity;
    });
  };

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
        return tag?.toLowerCase().includes(query) || false;
      });
    }

    return titleMatch || companyMatch || cityMatch || tagsMatch;
  };

  const filteredGigs = useMemo(() => {
    if (!gigs || !Array.isArray(gigs)) return [];

    let result = [...gigs];

    if (filters.cities && filters.cities.length > 0) {
      result = result.filter((gig) => isCityMatch(gig, filters.cities));
    }

    result = result.filter((gig) => isSearchMatch(gig, searchQuery));

    return result;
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

  return (
    <div id="gigs-section" className="w-full min-w-0">
      <ListHeader
        title={
          loading && total === 0
            ? 'Завантажуємо фушки'
            : `${total} ${plural(total, 'фушка', 'фушки', 'фушок')}`
        }
        sort={sort}
        onSortChange={setSort}
        salaryLabel="з вищою оплатою"
        addLabel="Додати фушку"
        onAdd={onAddPostClick}
      />

      {total === 0 && !loading ? (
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
      <ScrollToTop />
    </div>
  );
}

export default GigList;
