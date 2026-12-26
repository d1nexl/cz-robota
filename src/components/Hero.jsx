import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  DoorOpen,
  Home,
  House,
  KeyRound,
  Map,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import HeroScene from './HeroScene';
import PickMenu from './PickMenu';
import { SnowFilters } from './Winter';
import { isWinter } from '../utils/winter';
import { useJobs } from './contexts/JobsContext';
import { jobCityId } from '../utils/cityMatch';
import Icon3D from './Icon3D';
import { industryLook } from '../utils/industryLook';

const CITIES = [
  ['praha', 'Прага', 'Praha'],
  ['brno', 'Брно', 'Brno'],
  ['plzen', 'Пльзень', 'Plzeň'],
  ['ostrava', 'Острава', 'Ostrava'],
  ['mlada', 'Млада-Болеслав', 'Mladá Boleslav'],
  ['liberec', 'Ліберець', 'Liberec'],
  ['olomouc', 'Оломоуц', 'Olomouc'],
  ['ceske', 'Чеські Будейовиці', 'České Budějovice'],
  ['hradec', 'Градець-Кралове', 'Hradec Králové'],
  ['other', 'Інші міста', 'Менші міста й села'],
];

const HOUSING = [
  ['provide', 'З житлом', 'Житло дає роботодавець', House],
  ['help', 'Допоможуть знайти', 'Підкажуть, де оселитися', KeyRound],
  ['not', 'Без житла', 'Якщо вже маєте де жити', DoorOpen],
];

const CATEGORIES = [
  ['zavod', 'Завод'],
  ['sklad', 'Склад'],
  ['budivn', 'Будівництво'],
  ['pryb', 'Прибирання'],
  ['vodiy', 'Водій'],
  ['kuhnia', 'Кухня'],
];

const segment =
  'flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-[22px] px-3 py-2 text-left transition hover:bg-[#EFFAF6] sm:px-4';

function SegmentIcon({ icon: Icon }) {
  return (
    <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] bg-[#DDF7EC] text-emerald-700">
      <Icon size={21} strokeWidth={1.9} />
    </span>
  );
}

// Вибір одного значення поверх фільтра, у якому може бути й кілька
function FilterMenu({ icon, label, title, value, options, onChange, ...menu }) {
  const current = options.find((option) => option.id === (value[0] || ''));
  return (
    <PickMenu
      title={title}
      icon={icon}
      options={options}
      value={value.length ? value : ['']}
      onPick={(id) => onChange(id ? [id] : [])}
      className={`${segment} aria-expanded:bg-[#E3F8EF] aria-expanded:shadow-[inset_0_0_0_2px_#7FDDBB]`}
      {...menu}
    >
      {(open) => (
        <>
          <SegmentIcon icon={icon} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm leading-tight text-[#48655C]">{label}</span>
            <span className="block truncate text-[17px] font-semibold text-ink">
              {value.length > 1 ? `Обрано: ${value.length}` : current?.label}
            </span>
          </span>
          <ChevronDown
            size={19}
            className={`shrink-0 text-emerald-700 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          />
        </>
      )}
    </PickMenu>
  );
}

function Hero({ filters, searchQuery, onFiltersPatch, onSearch, onReset, hasActiveFilters }) {
  const { jobs } = useJobs();
  const [query, setQuery] = useState(searchQuery || '');

  // Пошук можуть скинути і зі списку вакансій
  useEffect(() => {
    setQuery(searchQuery || '');
  }, [searchQuery]);

  const stats = useMemo(() => {
    const byIndustry = {};
    const byCity = {};
    const byHousing = {};
    for (const job of jobs || []) {
      const key = job.industry?.toLowerCase();
      if (key) byIndustry[key] = (byIndustry[key] || 0) + 1;
      const city = jobCityId(job);
      if (city) byCity[city] = (byCity[city] || 0) + 1;
      if (job.housing) byHousing[job.housing] = (byHousing[job.housing] || 0) + 1;
    }
    return { total: jobs?.length || 0, byIndustry, byCity, byHousing };
  }, [jobs]);

  // Поки вакансії не завантажились, кількість не показуємо
  const count = (value) => (stats.total > 0 ? value || 0 : undefined);
  const cityOptions = [
    { id: '', label: 'Вся Чехія', icon: Map, count: count(stats.total), wide: true },
    ...CITIES.map(([id, label, hint]) => ({ id, label, hint, count: count(stats.byCity[id]) })),
  ];
  const housingOptions = [
    { id: '', label: 'Не важливо', hint: 'Показати всі вакансії', icon: Sparkles },
    ...HOUSING.map(([id, label, hint, icon]) => ({
      id,
      label,
      hint,
      icon,
      count: count(stats.byHousing[id]),
    })),
  ];

  const scrollToJobs = () => {
    setTimeout(() => {
      document
        .getElementById('listing')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
    scrollToJobs();
  };

  const handleReset = () => {
    setQuery('');
    onReset();
  };

  const toggleIndustry = (id) => {
    const active = filters.industries.includes(id);
    onFiltersPatch({
      industries: active
        ? filters.industries.filter((item) => item !== id)
        : [...filters.industries, id],
    });
  };

  return (
    <section className="hero-sky under-header relative isolate overflow-hidden">
      <HeroScene />
      <SnowFilters />

      <div className="mx-auto flex max-w-[1232px] flex-col items-center px-4 pt-[104px] text-center sm:px-6 sm:pt-[142px]">
        <h1 className={`${isWinter ? 'snow-text' : ''} font-display text-[clamp(38px,6vw,78px)] font-bold leading-[1.03] tracking-[-0.045em] text-ink`}>
          Робота в Чехії{' '}
          <br />
          для українців
        </h1>
        <p className="mb-6 mt-4 max-w-[660px] text-[17px] leading-normal text-[#1E4A3E] sm:mb-8 sm:text-[19px]">
          {stats.total > 0
            ? `${stats.total} вакансій від заводів, складів і будівництв. У ${stats.byHousing.provide || 0} одразу є житло.`
            : 'Свіжі вакансії від заводів, складів і будівництв, багато з житлом.'}
        </p>

        <form
          onSubmit={handleSubmit}
          role="search"
          className="grid w-full max-w-[1000px] grid-cols-1 items-center gap-1 rounded-[32px] bg-white p-2.5 text-left shadow-[0_30px_60px_-30px_rgba(4,80,80,0.6)] sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_auto]"
        >
          <label className={`${segment} focus-within:bg-[#EFFAF6]`}>
            <SegmentIcon icon={Search} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-tight text-[#48655C]">Робота</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Посада або слово"
                className="w-full min-w-0 bg-transparent text-[17px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-[#5F7A72]"
              />
            </span>
          </label>
          <FilterMenu
            icon={MapPin}
            label="Місто"
            title="Де шукати роботу"
            value={filters.cities}
            options={cityOptions}
            onChange={(cities) => onFiltersPatch({ cities })}
            columns={2}
            width={560}
          />
          <FilterMenu
            icon={Home}
            label="Житло"
            title="Чи потрібне житло"
            value={filters.housing}
            options={housingOptions}
            onChange={(housing) => onFiltersPatch({ housing })}
            width={360}
          />
          <button
            type="submit"
            className="brand-gradient flex h-14 items-center justify-center gap-2.5 rounded-[22px] px-7 text-lg font-semibold text-white transition hover:brightness-110 sm:h-16"
          >
            <Search size={21} strokeWidth={2.2} />
            Шукати
          </button>
        </form>

        {(searchQuery || hasActiveFilters) && (
          <button
            type="button"
            onClick={handleReset}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/90 px-5 text-[15px] font-semibold text-emerald-800 transition hover:bg-white"
          >
            <X size={17} />
            Скинути пошук і фільтри
          </button>
        )}
      </div>

      <div className="h-[218px] sm:h-[clamp(300px,24vw,470px)]" />

      <div className="scroll-row mx-auto flex max-w-[1232px] snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-6 pt-1 sm:scroll-px-6 sm:px-6 xl:grid xl:grid-cols-6">
        {CATEGORIES.map(([id, label]) => {
          const { icon, tone } = industryLook(id);
          const active = filters.industries.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleIndustry(id)}
              className={`group flex shrink-0 snap-start items-center gap-3 rounded-3xl border-2 bg-white/95 p-3 pr-5 text-left shadow-[0_16px_34px_-20px_rgba(4,60,60,0.6)] transition duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-[0_26px_40px_-20px_rgba(4,60,60,0.75)] active:scale-[0.97] xl:pr-3 ${
                active ? 'border-[#FFD75E]' : 'border-transparent'
              }`}
            >
              <span className={`grid h-[54px] w-[54px] shrink-0 place-items-center rounded-[18px] ${tone}`}>
                <Icon3D name={icon} className="h-[50px] w-[50px]" />
              </span>
              <span className="min-w-0 leading-snug">
                <span className="block text-[15px] font-semibold text-ink">{label}</span>
                <span className="block text-sm text-[#48655C]">
                  {stats.total > 0 ? stats.byIndustry[id] || 0 : '\u00a0'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default Hero;
