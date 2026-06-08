import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  MapPin,
  Briefcase,
  Building2,
  FileText,
  Home,
  Laptop,
  Clock,
  BarChart3,
  Languages,
  Factory,
  Shield,
  Users,
  HeartHandshake,
  SlidersHorizontal,
  X,
  Check,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';

// Початкові масиви без count
const CITIES_BASE = [
  { id: 'praha', label: 'Praha', normalized: 'Praha' },
  { id: 'brno', label: 'Brno', normalized: 'Brno' },
  { id: 'plzen', label: 'Plzeň', normalized: 'Plzeň' },
  { id: 'ostrava', label: 'Ostrava', normalized: 'Ostrava' },
  {
    id: 'mlada',
    label: 'Mladá Boleslav',
    normalized: 'Mladá Boleslav',
  },
  { id: 'liberec', label: 'Liberec', normalized: 'Liberec' },
  { id: 'olomouc', label: 'Olomouc', normalized: 'Olomouc' },
  {
    id: 'ceske',
    label: 'České Budějovice',
    normalized: 'České Budějovice',
  },
  {
    id: 'hradec',
    label: 'Hradec Králové',
    normalized: 'Hradec Králové',
  },
  { id: 'other', label: 'Інші міста', normalized: null },
];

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

const INDUSTRIES_BASE = [
  {
    id: 'sklad',
    label: 'Склад / логістика',
    keywords: ['Склад', 'логістика', 'Складський', 'Amazon', 'DPD'],
  },
  {
    id: 'vodiy',
    label: 'Водій',
    keywords: ['Водій', 'Driver', 'Řidič', 'водій'],
  },
  {
    id: 'zavod',
    label: 'Завод / виробництво',
    keywords: ['Виробництво', 'Оператор', 'Škoda'],
  },
  { id: 'budivn', label: 'Будівництво', keywords: ['Будівництво'] },
  {
    id: 'kuhnia',
    label: 'Кухня / ресторан',
    keywords: ['Ресторан', 'Кухня', 'Кухар', 'Kozlovna'],
  },
  {
    id: 'pryb',
    label: 'Прибирання',
    keywords: ['Прибирання', 'Прибиральниця', 'Hilton'],
  },
  {
    id: 'it',
    label: 'IT / Технології',
    keywords: ['IT', 'Технології', 'Програміст', 'Розробник'],
  },
  {
    id: 'office',
    label: 'Офіс / Адміністрування',
    keywords: ['Офіс', 'Адміністрування', 'Менеджер', 'Секретар'],
  },
  {
    id: 'med',
    label: 'Медицина / Фармацевтика',
    keywords: ['Медицина', 'Фармацевтика', 'Лікар', 'Медсестра'],
  },
  {
    id: 'education',
    label: 'Освіта / Наука',
    keywords: ['Освіта', 'Наука', 'Викладач', 'Вчитель'],
  },
];

const LANGUAGES_BASE = [
  { id: 'bez', label: 'Без чеської', tag: 'Без чеської' },
  { id: 'bazova', label: 'Базова чеська', tag: 'Базова чеська' },
  { id: 'vilna', label: 'Вільна чеська', tag: 'Вільна чеська' },
];

const WORK_TYPE_BASE = [
  { id: 'direct', label: 'Прямий роботодавець', tag: 'Прямий роботодавець' },
  { id: 'agency', label: 'Через агентство', tag: 'Через агентство' },
];

const CONTRACTS_BASE = [
  { id: 'hpp', label: 'HPP (повна, офіційна)', tag: 'HPP' },
  { id: 'dpc', label: 'DPČ (основна робота через агентуру)', tag: 'DPČ' },
  { id: 'dpp', label: 'DPP (підробіток)', tag: 'DPP' },
];

const EMPLOYMENT_TYPES_BASE = [
  { id: 'full', label: 'Повна зайнятість', schedule: 'Повна зайнятість' },
  { id: 'part', label: 'Часткова зайнятість', schedule: 'Часткова зайнятість' },
  { id: 'shift', label: 'Змінний графік', schedule: 'Змінний графік' },
];

const EXPERIENCE_LEVELS_BASE = [
  { id: 'no', label: 'Без досвіду', value: 'no' },
  { id: 'junior', label: '1-3 роки', value: 'junior' },
  { id: 'senior', label: '3+ роки', value: 'senior' },
];

const HOUSING_OPTIONS_BASE = [
  { id: 'provide', label: 'Надається житло', value: 'provide' },
  { id: 'help', label: 'Допомога з пошуком', value: 'help' },
  { id: 'not', label: 'Не надається', value: 'not' },
];

const INSURANCE_OPTIONS_BASE = [
  { id: 'yes', label: 'Є медстраховка', value: true },
  { id: 'no', label: 'Без медстраховки', value: false },
];

const ADVANCES_OPTIONS_BASE = [
  { id: 'yes', label: 'Є аванси', value: true },
  { id: 'no', label: 'Без авансів', value: false },
];

const GENDER_AUDIENCE_OPTIONS = [
  { id: 'male', label: 'Для чоловіків' },
  { id: 'female', label: 'Для жінок' },
  { id: 'all', label: 'Для всіх' },
];

// Компоненти
function CheckboxGroup({ items, onChange, selected, isLoading }) {
  const toggle = useCallback(
    (id) => {
      const newSelected = selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id];
      onChange(newSelected);
    },
    [selected, onChange],
  );

  return (
    <div className="grid gap-2">
      {items.map((item) => {
        const isChecked = selected.includes(item.id);

        return (
          <label
            key={item.id}
            className={`group flex min-w-0 cursor-pointer items-start gap-2.5 rounded-2xl border px-3 py-2.5 transition-all duration-200 active:scale-[0.99] max-[380px]:px-2.5 max-[380px]:py-2 ${
              isChecked
                ? 'border-emerald-200 bg-emerald-50/90 shadow-[0_10px_24px_rgba(16,185,129,0.10)]'
                : 'border-slate-200 bg-white/70 hover:border-emerald-200 hover:bg-emerald-50/45'
            } ${isLoading ? 'pointer-events-none opacity-70' : ''}`}
          >
            <input
              type="checkbox"
              checked={isChecked}
              onChange={() => toggle(item.id)}
              disabled={isLoading}
              className="sr-only"
            />

            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 ${
                isChecked
                  ? 'border-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-[0_8px_18px_rgba(16,185,129,0.22)]'
                  : 'border-slate-300 bg-white text-transparent group-hover:border-emerald-400'
              }`}
            >
              <Check size={13} strokeWidth={3} />
            </span>

            <span className="min-w-0 flex-1 whitespace-normal break-normal text-left text-[13px] font-bold leading-snug text-slate-700 transition group-hover:text-emerald-700 max-[380px]:text-[12px]">
              {item.label}
            </span>

            {isLoading ? (
              <span className="h-5 w-8 shrink-0 animate-pulse rounded-full bg-slate-200" />
            ) : (
              item.count !== undefined && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${
                    isChecked
                      ? 'bg-white text-emerald-700 ring-1 ring-emerald-100'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )
            )}
          </label>
        );
      })}
    </div>
  );
}

function ToggleSwitch({ label, value, onChange, onReset }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/70 p-3 shadow-sm">
      <div className="mb-2 text-xs font-bold leading-5 text-slate-500">
        {label}
      </div>

      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            className={`min-h-10 rounded-xl text-sm font-black transition ${
              value === true
                ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100'
                : 'text-slate-500 hover:bg-white hover:text-slate-800'
            }`}
            onClick={() => onChange(true)}
          >
            Так
          </button>
          <button
            type="button"
            className={`min-h-10 rounded-xl text-sm font-black transition ${
              value === false
                ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100'
                : 'text-slate-500 hover:bg-white hover:text-slate-800'
            }`}
            onClick={() => onChange(false)}
          >
            Ні
          </button>
        </div>

        {value !== null && (
          <button
            type="button"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-100 bg-red-50 text-red-500 transition hover:bg-red-100"
            onClick={onReset}
            title="Скинути"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

function FilterSection({
  sectionKey,
  title,
  icon,
  count = 0,
  defaultOpen = false,
  children,
  openSections,
  toggleSection,
}) {
  const isOpen = openSections[sectionKey] ?? defaultOpen;
  const bodyRef = useRef(null);
  const contentRef = useRef(null);
  const cardRef = useRef(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const bodyEl = bodyRef.current;
    const contentEl = contentRef.current;
    const cardEl = cardRef.current;
    if (!bodyEl || !contentEl || !cardEl) return;

    const scrollSectionIntoView = () => {
      const scrollContainer = cardEl.closest('.desktop-filters-scroll');
      if (!scrollContainer) return;

      const containerRect = scrollContainer.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();

      const cardTopInside =
        cardRect.top - containerRect.top + scrollContainer.scrollTop;
      const cardBottomInside =
        cardRect.bottom - containerRect.top + scrollContainer.scrollTop;

      const visibleTop = scrollContainer.scrollTop;
      const visibleBottom = visibleTop + scrollContainer.clientHeight;
      const extraOffset = 12;

      if (cardBottomInside + extraOffset > visibleBottom) {
        scrollContainer.scrollTo({
          top: cardBottomInside - scrollContainer.clientHeight + extraOffset,
          behavior: 'smooth',
        });
      } else if (cardTopInside - extraOffset < visibleTop) {
        scrollContainer.scrollTo({
          top: Math.max(0, cardTopInside - extraOffset),
          behavior: 'smooth',
        });
      }
    };

    if (isOpen) {
      bodyEl.style.height = `${contentEl.scrollHeight}px`;

      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }

      requestAnimationFrame(() => {
        scrollSectionIntoView();

        setTimeout(() => {
          bodyEl.style.height = `${contentEl.scrollHeight}px`;
          scrollSectionIntoView();
        }, 220);
      });
    } else {
      bodyEl.style.height = '0px';

      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const contentEl = contentRef.current;
    const bodyEl = bodyRef.current;
    if (!contentEl || !bodyEl || !isOpen) return;

    const resizeObserver = new ResizeObserver(() => {
      bodyEl.style.height = `${contentEl.scrollHeight}px`;
    });

    resizeObserver.observe(contentEl);
    return () => resizeObserver.disconnect();
  }, [isOpen]);

  return (
    <div
      ref={cardRef}
      className={`overflow-hidden rounded-[22px] border bg-white/80 shadow-[0_12px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl transition-all ${
        isOpen
          ? 'border-emerald-200/90'
          : 'border-slate-200/80 hover:border-emerald-200'
      }`}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
        onClick={() => toggleSection(sectionKey)}
        aria-expanded={isOpen}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl transition ${
                isOpen
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                  : 'bg-slate-50 text-slate-400'
              }`}
            >
              {icon}
            </span>
          )}

          <span className="min-w-0 flex-1 whitespace-normal break-words text-[12px] font-black uppercase leading-snug tracking-[0.06em] text-slate-500">
            {title}
          </span>

          {count > 0 && (
            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 px-2 text-[11px] font-black text-emerald-700 ring-1 ring-emerald-100">
              {count}
            </span>
          )}
        </div>

        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${
            isOpen ? 'rotate-180 text-emerald-600' : ''
          }`}
        />
      </button>

      <div
        ref={bodyRef}
        className="overflow-hidden transition-[height] duration-300 ease-out"
      >
        <div ref={contentRef} className="px-4 pb-4">
          {children}
        </div>
      </div>
    </div>
  );
}

function DesktopFilters({
  listingType,
  onListingTypeChange,
  selectedCities,
  setSelectedCities,
  selectedIndustries,
  setSelectedIndustries,
  selectedLanguages,
  setSelectedLanguages,
  selectedWorkType,
  setSelectedWorkType,
  selectedContracts,
  setSelectedContracts,
  selectedEmployment,
  setSelectedEmployment,
  selectedExperience,
  setSelectedExperience,
  selectedHousing,
  setSelectedHousing,
  selectedInsurance,
  setSelectedInsurance,
  selectedAdvances,
  setSelectedAdvances,
  selectedGenderAudience,
  setSelectedGenderAudience,
  selectedCouples,
  setSelectedCouples,
  remoteWork,
  setRemoteWork,
  onFilterChange,
  citiesData,
  industriesData,
  languagesData,
  workTypeData,
  contractsData,
  employmentData,
  experienceData,
  housingData,
  insuranceData,
  advancesData,
  genderAudienceData,
  isLoadingCounts,
  onResetFilters,
  activeFiltersCount,
}) {
  const [openSections, setOpenSections] = useState({
    listingType: true,
    cities: true,
    industries: true,
    workType: false,
    contracts: false,
    housing: false,
    insurance: false,
    advances: false,
    couples: false,
    remote: false,
    employment: false,
    experience: false,
    languages: false,
  });

  const toggleSection = useCallback((key) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const handleCitiesChange = useCallback(
    (newCities) => {
      setSelectedCities(newCities);
      onFilterChange({
        cities: newCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedCities,
      onFilterChange,
    ],
  );

  const handleIndustriesChange = useCallback(
    (newIndustries) => {
      setSelectedIndustries(newIndustries);
      onFilterChange({
        cities: selectedCities,
        industries: newIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedIndustries,
      onFilterChange,
    ],
  );

  const handleLanguagesChange = useCallback(
    (newLanguages) => {
      setSelectedLanguages(newLanguages);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: newLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedLanguages,
      onFilterChange,
    ],
  );

  const handleWorkTypeChange = useCallback(
    (newWorkType) => {
      setSelectedWorkType(newWorkType);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: newWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedWorkType,
      onFilterChange,
    ],
  );

  const handleContractsChange = useCallback(
    (newContracts) => {
      setSelectedContracts(newContracts);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: newContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedContracts,
      onFilterChange,
    ],
  );

  const handleEmploymentChange = useCallback(
    (newEmployment) => {
      setSelectedEmployment(newEmployment);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: newEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedEmployment,
      onFilterChange,
    ],
  );

  const handleExperienceChange = useCallback(
    (newExperience) => {
      setSelectedExperience(newExperience);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: newExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedExperience,
      onFilterChange,
    ],
  );

  const handleHousingChange = useCallback(
    (newHousing) => {
      setSelectedHousing(newHousing);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: newHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      remoteWork,
      setSelectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      onFilterChange,
    ],
  );

  const handleInsuranceChange = useCallback(
    (newInsurance) => {
      setSelectedInsurance(newInsurance);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: newInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedInsurance,
      onFilterChange,
    ],
  );

  const handleAdvancesChange = useCallback(
    (newAdvances) => {
      setSelectedAdvances(newAdvances);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: newAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedGenderAudience,
      remoteWork,
      setSelectedAdvances,
      onFilterChange,
    ],
  );

  const handleGenderAudienceChange = useCallback(
    (newGenderAudience) => {
      setSelectedGenderAudience(newGenderAudience);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: newGenderAudience,
        couples: selectedCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      remoteWork,
      setSelectedGenderAudience,
      onFilterChange,
    ],
  );

  const handleCouplesChange = useCallback(
    (newCouples) => {
      setSelectedCouples(newCouples);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: newCouples,
        remote: remoteWork,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      setSelectedCouples,
      onFilterChange,
    ],
  );

  const handleCouplesReset = useCallback(() => {
    setSelectedCouples(null);
    onFilterChange({
      cities: selectedCities,
      industries: selectedIndustries,
      languages: selectedLanguages,
      workType: selectedWorkType,
      contracts: selectedContracts,
      employment: selectedEmployment,
      experience: selectedExperience,
      housing: selectedHousing,
      insurance: selectedInsurance,
      advances: selectedAdvances,
      genderAudience: selectedGenderAudience,
      couples: null,
      remote: remoteWork,
    });
  }, [
    selectedCities,
    selectedIndustries,
    selectedLanguages,
    selectedWorkType,
    selectedContracts,
    selectedEmployment,
    selectedExperience,
    selectedHousing,
    selectedInsurance,
    selectedAdvances,
    selectedGenderAudience,
    remoteWork,
    setSelectedCouples,
    onFilterChange,
  ]);

  const handleRemoteChange = useCallback(
    (newRemote) => {
      setRemoteWork(newRemote);
      onFilterChange({
        cities: selectedCities,
        industries: selectedIndustries,
        languages: selectedLanguages,
        workType: selectedWorkType,
        contracts: selectedContracts,
        employment: selectedEmployment,
        experience: selectedExperience,
        housing: selectedHousing,
        insurance: selectedInsurance,
        advances: selectedAdvances,
        genderAudience: selectedGenderAudience,
        couples: selectedCouples,
        remote: newRemote,
      });
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      setRemoteWork,
      onFilterChange,
    ],
  );

  const handleRemoteReset = useCallback(() => {
    setRemoteWork(null);
    onFilterChange({
      cities: selectedCities,
      industries: selectedIndustries,
      languages: selectedLanguages,
      workType: selectedWorkType,
      contracts: selectedContracts,
      employment: selectedEmployment,
      experience: selectedExperience,
      housing: selectedHousing,
      insurance: selectedInsurance,
      advances: selectedAdvances,
      genderAudience: selectedGenderAudience,
      couples: selectedCouples,
      remote: null,
    });
  }, [
    selectedCities,
    selectedIndustries,
    selectedLanguages,
    selectedWorkType,
    selectedContracts,
    selectedEmployment,
    selectedExperience,
    selectedHousing,
    selectedInsurance,
    selectedAdvances,
    selectedGenderAudience,
    selectedCouples,
    setRemoteWork,
    onFilterChange,
  ]);

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[22px] border border-slate-200/80 bg-white/85 p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">
            Фільтри
          </div>

          {activeFiltersCount > 0 && (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-50 px-2 text-xs font-black text-emerald-700 ring-1 ring-emerald-100">
              {activeFiltersCount}
            </span>
          )}
        </div>

        <button
          type="button"
          className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl border text-sm font-black transition ${activeFiltersCount === 0 ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
          onClick={onResetFilters}
          disabled={activeFiltersCount === 0}
        >
          Скинути все
        </button>
      </div>

      <FilterSection
        sectionKey="listingType"
        title="Тип оголошення"
        icon={<FileText size={16} />}
        defaultOpen={true}
        openSections={openSections}
        toggleSection={toggleSection}
      >
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            className={`min-h-10 rounded-xl text-sm font-black transition ${listingType === 'vacancy' ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => onListingTypeChange('vacancy')}
          >
            Вакансії
          </button>
          <button
            type="button"
            className={`min-h-10 rounded-xl text-sm font-black transition ${listingType === 'resume' ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => onListingTypeChange('resume')}
          >
            Резюме
          </button>
        </div>
      </FilterSection>

      <FilterSection
        sectionKey="cities"
        title="Місто"
        icon={<MapPin size={16} />}
        count={selectedCities.length}
        defaultOpen={true}
        openSections={openSections}
        toggleSection={toggleSection}
      >
        <CheckboxGroup
          items={citiesData}
          selected={selectedCities}
          onChange={handleCitiesChange}
          isLoading={isLoadingCounts}
        />
      </FilterSection>

      {listingType === 'vacancy' && (
        <>
          <FilterSection
            sectionKey="industries"
            title="Галузь"
            icon={<Briefcase size={16} />}
            count={selectedIndustries.length}
            defaultOpen={true}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={industriesData}
              selected={selectedIndustries}
              onChange={handleIndustriesChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="workType"
            title="Тип роботодавця"
            icon={<Building2 size={16} />}
            count={selectedWorkType.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={workTypeData}
              selected={selectedWorkType}
              onChange={handleWorkTypeChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="contracts"
            title="Тип контракту"
            icon={<FileText size={16} />}
            count={selectedContracts.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={contractsData}
              selected={selectedContracts}
              onChange={handleContractsChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="housing"
            title="Житло"
            icon={<Home size={16} />}
            count={selectedHousing.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={housingData}
              selected={selectedHousing}
              onChange={handleHousingChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="insurance"
            title="Медстраховка"
            icon={<Shield size={16} />}
            count={selectedInsurance.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={insuranceData}
              selected={selectedInsurance}
              onChange={handleInsuranceChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="advances"
            title="Аванси"
            icon={<Briefcase size={16} />}
            count={selectedAdvances.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={advancesData}
              selected={selectedAdvances}
              onChange={handleAdvancesChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="genderAudience"
            title="Для кого"
            icon={<Users size={16} />}
            count={selectedGenderAudience.length}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <CheckboxGroup
              items={genderAudienceData}
              selected={selectedGenderAudience}
              onChange={handleGenderAudienceChange}
              isLoading={isLoadingCounts}
            />
          </FilterSection>

          <FilterSection
            sectionKey="couples"
            title="Сімейні пари"
            icon={<HeartHandshake size={16} />}
            count={selectedCouples !== null ? 1 : 0}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <ToggleSwitch
              label="Підходить для сімейних пар"
              value={selectedCouples}
              onChange={handleCouplesChange}
              onReset={handleCouplesReset}
            />
          </FilterSection>

          <FilterSection
            sectionKey="remote"
            title="Віддалена робота"
            icon={<Laptop size={16} />}
            count={remoteWork !== null ? 1 : 0}
            openSections={openSections}
            toggleSection={toggleSection}
          >
            <ToggleSwitch
              label="Можливість працювати віддалено"
              value={remoteWork}
              onChange={handleRemoteChange}
              onReset={handleRemoteReset}
            />
          </FilterSection>
        </>
      )}

      <FilterSection
        sectionKey="employment"
        title="Тип зайнятості"
        icon={<Clock size={16} />}
        count={selectedEmployment.length}
        openSections={openSections}
        toggleSection={toggleSection}
      >
        <CheckboxGroup
          items={employmentData}
          selected={selectedEmployment}
          onChange={handleEmploymentChange}
          isLoading={isLoadingCounts}
        />
      </FilterSection>

      <FilterSection
        sectionKey="experience"
        title="Досвід роботи"
        icon={<BarChart3 size={16} />}
        count={selectedExperience.length}
        openSections={openSections}
        toggleSection={toggleSection}
      >
        <CheckboxGroup
          items={experienceData}
          selected={selectedExperience}
          onChange={handleExperienceChange}
          isLoading={isLoadingCounts}
        />
      </FilterSection>

      <FilterSection
        sectionKey="languages"
        title="Мова"
        icon={<Languages size={16} />}
        count={selectedLanguages.length}
        openSections={openSections}
        toggleSection={toggleSection}
      >
        <CheckboxGroup
          items={languagesData}
          selected={selectedLanguages}
          onChange={handleLanguagesChange}
          isLoading={isLoadingCounts}
        />
      </FilterSection>
    </div>
  );
}

// Сучасна мобільна кнопка
function MobileFilterButton({ onClick, activeFiltersCount }) {
  return (
    <button
      type="button"
      className="relative flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-4 text-[15px] font-black text-slate-900 shadow-sm backdrop-blur-xl transition active:scale-[0.98]"
      onClick={onClick}
    >
      <SlidersHorizontal size={18} className="shrink-0" />
      <span>Фільтри</span>

      {activeFiltersCount > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-2 text-[11px] font-black text-white shadow-[0_8px_18px_rgba(16,185,129,0.28)]">
          {activeFiltersCount}
        </span>
      )}
    </button>
  );
}

function MobileListingTypeSwitch({ listingType, onListingTypeChange }) {
  return (
    <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-slate-50/90 p-1 shadow-inner">
      <button
        type="button"
        className={`min-h-12 rounded-xl px-2 text-sm font-black transition max-[380px]:min-h-11 max-[380px]:text-[12px] ${
          listingType === 'vacancy'
            ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100'
            : 'text-slate-500 hover:bg-white/50 hover:text-slate-800'
        }`}
        onClick={() => onListingTypeChange('vacancy')}
      >
        Вакансії
      </button>

      <button
        type="button"
        className={`min-h-12 rounded-xl px-2 text-sm font-black transition max-[380px]:min-h-11 max-[380px]:text-[12px] ${
          listingType === 'gigs'
            ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100'
            : 'text-slate-500 hover:bg-white/50 hover:text-slate-800'
        }`}
        onClick={() => onListingTypeChange('gigs')}
      >
        Фушки
      </button>

      <button
        type="button"
        className={`min-h-12 rounded-xl px-2 text-sm font-black transition max-[380px]:min-h-11 max-[380px]:text-[12px] ${
          listingType === 'resume'
            ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100'
            : 'text-slate-500 hover:bg-white/50 hover:text-slate-800'
        }`}
        onClick={() => onListingTypeChange('resume')}
      >
        Резюме
      </button>
    </div>
  );
}

// Сучасне мобільне модальне вікно (без свайпу)
function MobileFilterModal({
  isOpen,
  onClose,
  listingType,
  onListingTypeChange,
  selectedCities,
  setSelectedCities,
  selectedIndustries,
  setSelectedIndustries,
  selectedLanguages,
  setSelectedLanguages,
  selectedWorkType,
  setSelectedWorkType,
  selectedContracts,
  setSelectedContracts,
  selectedEmployment,
  setSelectedEmployment,
  selectedExperience,
  setSelectedExperience,
  selectedHousing,
  selectedInsurance,
  setSelectedInsurance,
  selectedAdvances,
  setSelectedAdvances,
  selectedGenderAudience,
  setSelectedGenderAudience,
  selectedCouples,
  setSelectedCouples,
  setSelectedHousing,
  remoteWork,
  setRemoteWork,
  onReset,
  onApply,
  citiesData,
  industriesData,
  languagesData,
  workTypeData,
  contractsData,
  employmentData,
  experienceData,
  housingData,
  insuranceData,
  advancesData,
  genderAudienceData,
  isLoadingCounts,
}) {
  // Локальний стан для тимчасових змін у модалці
  const [localListingType, setLocalListingType] = useState(listingType);
  const [localCities, setLocalCities] = useState(selectedCities);
  const [localIndustries, setLocalIndustries] = useState(selectedIndustries);
  const [localLanguages, setLocalLanguages] = useState(selectedLanguages);
  const [localWorkType, setLocalWorkType] = useState(selectedWorkType);
  const [localContracts, setLocalContracts] = useState(selectedContracts);
  const [localEmployment, setLocalEmployment] = useState(selectedEmployment);
  const [localExperience, setLocalExperience] = useState(selectedExperience);
  const [localHousing, setLocalHousing] = useState(selectedHousing);
  const [localInsurance, setLocalInsurance] = useState(selectedInsurance);
  const [localAdvances, setLocalAdvances] = useState(selectedAdvances);
  const [localGenderAudience, setLocalGenderAudience] = useState(
    selectedGenderAudience,
  );
  const [localRemote, setLocalRemote] = useState(remoteWork);
  const [localCouples, setLocalCouples] = useState(selectedCouples);

  // Синхронізація локального стану з пропсами при відкритті модалки
  useEffect(() => {
    if (isOpen) {
      setLocalListingType(listingType);
      setLocalCities([...selectedCities]);
      setLocalIndustries([...selectedIndustries]);
      setLocalLanguages([...selectedLanguages]);
      setLocalWorkType([...selectedWorkType]);
      setLocalContracts([...selectedContracts]);
      setLocalEmployment([...selectedEmployment]);
      setLocalExperience([...selectedExperience]);
      setLocalHousing([...selectedHousing]);
      setLocalInsurance([...selectedInsurance]);
      setLocalAdvances([...selectedAdvances]);
      setLocalGenderAudience([...selectedGenderAudience]);
      setLocalCouples(selectedCouples);
      setLocalRemote(remoteWork);
    }
  }, [
    isOpen,
    listingType,
    selectedCities,
    selectedIndustries,
    selectedLanguages,
    selectedWorkType,
    selectedContracts,
    selectedEmployment,
    selectedExperience,
    selectedHousing,
    selectedInsurance,
    selectedAdvances,
    selectedGenderAudience,
    selectedCouples,
    remoteWork,
  ]);

  // Блокуємо скрол при відкритті
  useEffect(() => {
    if (!isOpen) return;

    const html = document.documentElement;
    const body = document.body;

    html.classList.add('modal-open');
    body.classList.add('modal-open');

    const preventScroll = (e) => {
      if (!e.target.closest('.mobile-filter-body')) {
        e.preventDefault();
      }
    };

    document.addEventListener('touchmove', preventScroll, { passive: false });

    return () => {
      html.classList.remove('modal-open');
      body.classList.remove('modal-open');
      document.removeEventListener('touchmove', preventScroll);
    };
  }, [isOpen]);

  // Функція для скидання локальних фільтрів
  const handleLocalReset = () => {
    setLocalCities([]);
    setLocalIndustries([]);
    setLocalLanguages([]);
    setLocalWorkType([]);
    setLocalContracts([]);
    setLocalEmployment([]);
    setLocalExperience([]);
    setLocalHousing([]);
    setLocalInsurance([]);
    setLocalAdvances([]);
    setLocalGenderAudience([]);
    setLocalCouples(null);
    setLocalRemote(null);
  };

  // Функція для застосування локальних фільтрів
  const handleLocalApply = () => {
    if (localListingType !== listingType) {
      onListingTypeChange(localListingType);
    }

    setSelectedCities(localCities);
    setSelectedIndustries(localIndustries);
    setSelectedLanguages(localLanguages);
    setSelectedWorkType(localWorkType);
    setSelectedContracts(localContracts);
    setSelectedEmployment(localEmployment);
    setSelectedExperience(localExperience);
    setSelectedHousing(localHousing);
    setSelectedInsurance(localInsurance);
    setSelectedAdvances(localAdvances);
    setSelectedGenderAudience(localGenderAudience);
    setSelectedCouples(localCouples);
    setRemoteWork(localRemote);

    onApply({
      cities: localCities,
      industries: localIndustries,
      languages: localLanguages,
      workType: localWorkType,
      contracts: localContracts,
      employment: localEmployment,
      experience: localExperience,
      housing: localHousing,
      insurance: localInsurance,
      advances: localAdvances,
      genderAudience: localGenderAudience,
      couples: localCouples,
      remote: localRemote,
      listingType: localListingType,
    });
  };

  // Підрахунок активних фільтрів для статистики
  const activeCount =
    localCities.length +
    localIndustries.length +
    localLanguages.length +
    localWorkType.length +
    localContracts.length +
    localEmployment.length +
    localExperience.length +
    localHousing.length +
    localInsurance.length +
    localAdvances.length +
    localGenderAudience.length +
    (localCouples !== null ? 1 : 0) +
    (localRemote !== null ? 1 : 0);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[30px] border border-white/70 bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.24)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center px-4 pb-1 pt-3">
          <div className="h-1 w-12 rounded-full bg-slate-200"></div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 pb-4 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="text-xl font-black tracking-[-0.03em] text-slate-950">
              Фільтри
            </h3>
            {activeCount > 0 && (
              <div className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700 ring-1 ring-emerald-100">
                Активно: {activeCount}
              </div>
            )}
          </div>

          <button
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100"
            onClick={onClose}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M15 5L5 15M5 5l10 10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="mobile-filter-body flex-1 overflow-y-auto overscroll-contain px-4 py-4 [-webkit-overflow-scrolling:touch]">
          <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <MapPin size={16} className="text-emerald-600" />
              Місто
            </div>
            <CheckboxGroup
              items={citiesData}
              selected={localCities}
              onChange={setLocalCities}
              isLoading={isLoadingCounts}
            />
          </div>

          {localListingType === 'vacancy' && (
            <>
              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Briefcase size={16} className="text-emerald-600" />
                  Галузь
                </div>
                <CheckboxGroup
                  items={industriesData}
                  selected={localIndustries}
                  onChange={setLocalIndustries}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Building2 size={16} className="text-emerald-600" />
                  Тип роботодавця
                </div>
                <CheckboxGroup
                  items={workTypeData}
                  selected={localWorkType}
                  onChange={setLocalWorkType}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <FileText size={16} className="text-emerald-600" />
                  Тип контракту
                </div>
                <CheckboxGroup
                  items={contractsData}
                  selected={localContracts}
                  onChange={setLocalContracts}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Home size={16} className="text-emerald-600" />
                  Житло
                </div>
                <CheckboxGroup
                  items={housingData}
                  selected={localHousing}
                  onChange={setLocalHousing}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Shield size={16} className="text-emerald-600" />
                  Медстраховка
                </div>
                <CheckboxGroup
                  items={insuranceData}
                  selected={localInsurance}
                  onChange={setLocalInsurance}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Briefcase size={16} className="text-emerald-600" />
                  Аванси
                </div>
                <CheckboxGroup
                  items={advancesData}
                  selected={localAdvances}
                  onChange={setLocalAdvances}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Users size={16} className="text-emerald-600" />
                  Для кого
                </div>
                <CheckboxGroup
                  items={genderAudienceData}
                  selected={localGenderAudience}
                  onChange={setLocalGenderAudience}
                  isLoading={isLoadingCounts}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <HeartHandshake size={16} className="text-emerald-600" />
                  Сімейні пари
                </div>
                <ToggleSwitch
                  label="Підходить для сімейних пар"
                  value={localCouples}
                  onChange={setLocalCouples}
                  onReset={() => setLocalCouples(null)}
                />
              </div>

              <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                  <Laptop size={16} className="text-emerald-600" />
                  Віддалена робота
                </div>
                <ToggleSwitch
                  label="Можливість працювати віддалено"
                  value={localRemote}
                  onChange={setLocalRemote}
                  onReset={() => setLocalRemote(null)}
                />
              </div>
            </>
          )}

          <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <Clock size={16} className="text-emerald-600" />
              Тип зайнятості
            </div>
            <CheckboxGroup
              items={employmentData}
              selected={localEmployment}
              onChange={setLocalEmployment}
              isLoading={isLoadingCounts}
            />
          </div>

          <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <BarChart3 size={16} className="text-emerald-600" />
              Досвід роботи
            </div>
            <CheckboxGroup
              items={experienceData}
              selected={localExperience}
              onChange={setLocalExperience}
              isLoading={isLoadingCounts}
            />
          </div>

          <div className="mb-5 rounded-[24px] border border-slate-200/80 bg-slate-50/55 p-3">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <Languages size={16} className="text-emerald-600" />
              Мова
            </div>
            <CheckboxGroup
              items={languagesData}
              selected={localLanguages}
              onChange={setLocalLanguages}
              isLoading={isLoadingCounts}
            />
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <button
            className="min-h-12 rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-600 transition hover:bg-slate-50"
            onClick={handleLocalReset}
          >
            Скинути всі
          </button>
          <button
            className="min-h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
            onClick={handleLocalApply}
          >
            Застосувати
          </button>
        </div>
      </div>
    </div>
  );
}

function Filters({
  listingType,
  onListingTypeChange,
  onFilterChange,
  resetTrigger,
  currentFilters,
}) {
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [selectedCities, setSelectedCities] = useState(
    currentFilters?.cities || [],
  );
  const [selectedIndustries, setSelectedIndustries] = useState(
    currentFilters?.industries || [],
  );
  const [selectedLanguages, setSelectedLanguages] = useState(
    currentFilters?.languages || [],
  );
  const [selectedWorkType, setSelectedWorkType] = useState(
    currentFilters?.workType || [],
  );
  const [selectedContracts, setSelectedContracts] = useState(
    currentFilters?.contracts || [],
  );
  const [selectedEmployment, setSelectedEmployment] = useState(
    currentFilters?.employment || [],
  );
  const [selectedExperience, setSelectedExperience] = useState(
    currentFilters?.experience || [],
  );
  const [selectedHousing, setSelectedHousing] = useState(
    currentFilters?.housing || [],
  );
  const [remoteWork, setRemoteWork] = useState(currentFilters?.remote ?? null);

  const [selectedInsurance, setSelectedInsurance] = useState(
    currentFilters?.insurance || [],
  );
  const [selectedAdvances, setSelectedAdvances] = useState(
    currentFilters?.advances || [],
  );
  const [selectedGenderAudience, setSelectedGenderAudience] = useState(
    currentFilters?.genderAudience || [],
  );
  const [selectedCouples, setSelectedCouples] = useState(
    currentFilters?.couples ?? null,
  );

  const [citiesData, setCitiesData] = useState(
    CITIES_BASE.map((c) => ({ ...c, count: 0 })),
  );
  const [industriesData, setIndustriesData] = useState(
    INDUSTRIES_BASE.map((i) => ({ ...i, count: 0 })),
  );
  const [languagesData, setLanguagesData] = useState(
    LANGUAGES_BASE.map((l) => ({ ...l, count: 0 })),
  );
  const [workTypeData, setWorkTypeData] = useState(
    WORK_TYPE_BASE.map((w) => ({ ...w, count: 0 })),
  );
  const [contractsData, setContractsData] = useState(
    CONTRACTS_BASE.map((c) => ({ ...c, count: 0 })),
  );
  const [employmentData, setEmploymentData] = useState(
    EMPLOYMENT_TYPES_BASE.map((e) => ({ ...e, count: 0 })),
  );
  const [experienceData, setExperienceData] = useState(
    EXPERIENCE_LEVELS_BASE.map((e) => ({ ...e, count: 0 })),
  );
  const [housingData, setHousingData] = useState(
    HOUSING_OPTIONS_BASE.map((h) => ({ ...h, count: 0 })),
  );

  const [insuranceData, setInsuranceData] = useState(
    INSURANCE_OPTIONS_BASE.map((i) => ({ ...i, count: 0 })),
  );
  const [advancesData, setAdvancesData] = useState(
    ADVANCES_OPTIONS_BASE.map((a) => ({ ...a, count: 0 })),
  );
  const [genderAudienceData, setGenderAudienceData] = useState(
    GENDER_AUDIENCE_OPTIONS.map((g) => ({ ...g, count: 0 })),
  );

  const [isLoadingCounts, setIsLoadingCounts] = useState(true);

  const normalizeFilterCity = (item) => {
    if (!item) return null;

    const raw = item.normalized_city || item.city || '';
    if (!raw) return null;

    const normalized = raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[.,/\\;:_|()[\]{}]+/g, ' ')
      .replace(/[-–—]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (
      normalized.includes('praha') ||
      normalized.includes('prague') ||
      normalized.includes('praga') ||
      normalized.includes('прага')
    ) {
      return 'Praha';
    }

    if (normalized.includes('brno') || normalized.includes('брно'))
      return 'Brno';

    if (
      normalized.includes('plzen') ||
      normalized.includes('pilsen') ||
      normalized.includes('пльзень') ||
      normalized.includes('плзень')
    ) {
      return 'Plzeň';
    }

    if (normalized.includes('ostrava') || normalized.includes('острава'))
      return 'Ostrava';

    if (normalized.includes('mlada boleslav')) return 'Mladá Boleslav';
    if (normalized.includes('liberec') || normalized.includes('ліберець'))
      return 'Liberec';
    if (normalized.includes('olomouc') || normalized.includes('оломоуц'))
      return 'Olomouc';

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

    return raw;
  };

  // Завантаження реальних count з БД (залишаємо без змін)
  useEffect(() => {
    const fetchAllCounts = async () => {
      setIsLoadingCounts(true);

      try {
        let data = [];

        if (listingType === 'vacancy') {
          const { data: jobs, error } = await supabase
            .from('jobs')
            .select(
              'city, normalized_city, tags, schedule, experience, housing, remote, work_type, contract_type, language, industry, medical_insurance, advances, gender_audience',
            );
          if (error) throw error;
          data = jobs || [];
        } else {
          const { data: resumes, error } = await supabase
            .from('resumes')
            .select('city, schedule, experience, language');

          if (error) throw error;
          data = resumes || [];
        }

        // Підрахунок для міст
        const cityCounts = {};

        const knownCities = Object.values(CITY_ID_TO_NORMALIZED);

        CITIES_BASE.forEach((city) => {
          if (city.id === 'other') {
            cityCounts.other = data.filter((item) => {
              const normalized = normalizeFilterCity(item);
              return normalized && !knownCities.includes(normalized);
            }).length;
            return;
          }

          cityCounts[city.id] = data.filter((item) => {
            const normalized = normalizeFilterCity(item);
            return normalized === city.normalized;
          }).length;
        });

        // Підрахунок для галузей
        const industryCounts = {};
        if (listingType === 'vacancy') {
          // 🔍 ЛОГ ВСІХ INDUSTRY З БД
          console.log('=== RAW INDUSTRY VALUES FROM DB ===');
          data.forEach((item) => {
            console.log(
              `Job: ${item.title}, Industry field: "${item.industry}", Type: ${typeof item.industry}`,
            );
          });

          INDUSTRIES_BASE.forEach((industry) => {
            industryCounts[industry.id] = data.filter((item) => {
              return (
                item.industry &&
                item.industry.toLowerCase() === industry.id.toLowerCase()
              );
            }).length;
          });

          console.log('Industry counts:', industryCounts);
        }

        // Підрахунок для мов
        const languageCounts = {};
        LANGUAGES_BASE.forEach((lang) => {
          if (listingType === 'vacancy') {
            languageCounts[lang.id] = data.filter((item) => {
              return (
                item.tags &&
                item.tags.some((tag) => {
                  const tagLabel = typeof tag === 'object' ? tag.label : tag;
                  return tagLabel === lang.tag;
                })
              );
            }).length;
          } else {
            languageCounts[lang.id] = data.filter((item) => {
              const languageValue = item.language;
              if (!languageValue) return false;
              if (languageValue === lang.id) return true;
              if (Array.isArray(languageValue)) {
                return languageValue.some((v) => v === lang.id);
              }
              return false;
            }).length;
          }
        });

        // Підрахунок для типу роботодавця
        const workTypeCounts = {};
        if (listingType === 'vacancy') {
          WORK_TYPE_BASE.forEach((type) => {
            workTypeCounts[type.id] = data.filter((item) => {
              return (
                item.work_type === type.id ||
                (item.tags &&
                  item.tags.some((tag) => {
                    const tagLabel = typeof tag === 'object' ? tag.label : tag;
                    return tagLabel === type.tag;
                  }))
              );
            }).length;
          });
        }

        // Підрахунок для типів контракту
        const contractCounts = {};
        if (listingType === 'vacancy') {
          CONTRACTS_BASE.forEach((contract) => {
            contractCounts[contract.id] = data.filter((item) => {
              return (
                item.contract_type === contract.id ||
                (item.tags &&
                  item.tags.some((tag) => {
                    const tagLabel = typeof tag === 'object' ? tag.label : tag;
                    return tagLabel === contract.tag;
                  }))
              );
            }).length;
          });
        }

        // Підрахунок для типів зайнятості
        const employmentCounts = {};
        EMPLOYMENT_TYPES_BASE.forEach((emp) => {
          employmentCounts[emp.id] = data.filter(
            (item) => item.schedule === emp.schedule,
          ).length;
        });

        // Підрахунок для досвіду
        const experienceCounts = {};
        EXPERIENCE_LEVELS_BASE.forEach((exp) => {
          experienceCounts[exp.id] = data.filter(
            (item) => item.experience === exp.value,
          ).length;
        });

        // Підрахунок для житла
        const housingCounts = {};
        if (listingType === 'vacancy') {
          HOUSING_OPTIONS_BASE.forEach((housing) => {
            housingCounts[housing.id] = data.filter(
              (item) => item.housing === housing.value,
            ).length;
          });
        }

        const insuranceCounts = { yes: 0, no: 0 };
        const advancesCounts = { yes: 0, no: 0 };
        const genderAudienceCounts = { male: 0, female: 0, all: 0 };

        if (listingType === 'vacancy') {
          data.forEach((item) => {
            if (item.medical_insurance === true) insuranceCounts.yes += 1;
            if (item.medical_insurance === false) insuranceCounts.no += 1;

            if (item.advances === true) advancesCounts.yes += 1;
            if (item.advances === false) advancesCounts.no += 1;

            if (
              item.gender_audience &&
              genderAudienceCounts[item.gender_audience] !== undefined
            ) {
              genderAudienceCounts[item.gender_audience] += 1;
            }
          });
        }

        setCitiesData(
          CITIES_BASE.map((city) => ({
            ...city,
            count: cityCounts[city.id] || 0,
          })),
        );

        if (listingType === 'vacancy') {
          setIndustriesData(
            INDUSTRIES_BASE.map((industry) => ({
              ...industry,
              count: industryCounts[industry.id] || 0,
            })),
          );
          setWorkTypeData(
            WORK_TYPE_BASE.map((type) => ({
              ...type,
              count: workTypeCounts[type.id] || 0,
            })),
          );
          setContractsData(
            CONTRACTS_BASE.map((contract) => ({
              ...contract,
              count: contractCounts[contract.id] || 0,
            })),
          );
          setHousingData(
            HOUSING_OPTIONS_BASE.map((housing) => ({
              ...housing,
              count: housingCounts[housing.id] || 0,
            })),
          );
          setInsuranceData(
            INSURANCE_OPTIONS_BASE.map((item) => ({
              ...item,
              count: insuranceCounts[item.id] || 0,
            })),
          );

          setAdvancesData(
            ADVANCES_OPTIONS_BASE.map((item) => ({
              ...item,
              count: advancesCounts[item.id] || 0,
            })),
          );

          setGenderAudienceData(
            GENDER_AUDIENCE_OPTIONS.map((item) => ({
              ...item,
              count: genderAudienceCounts[item.id] || 0,
            })),
          );
        } else {
          setIndustriesData(
            INDUSTRIES_BASE.map((industry) => ({ ...industry, count: 0 })),
          );
          setWorkTypeData(
            WORK_TYPE_BASE.map((type) => ({ ...type, count: 0 })),
          );
          setContractsData(
            CONTRACTS_BASE.map((contract) => ({ ...contract, count: 0 })),
          );
          setHousingData(
            HOUSING_OPTIONS_BASE.map((housing) => ({ ...housing, count: 0 })),
          );
          setInsuranceData(
            INSURANCE_OPTIONS_BASE.map((item) => ({ ...item, count: 0 })),
          );
          setAdvancesData(
            ADVANCES_OPTIONS_BASE.map((item) => ({ ...item, count: 0 })),
          );
          setGenderAudienceData(
            GENDER_AUDIENCE_OPTIONS.map((item) => ({ ...item, count: 0 })),
          );
        }

        setLanguagesData(
          LANGUAGES_BASE.map((lang) => ({
            ...lang,
            count: languageCounts[lang.id] || 0,
          })),
        );
        setEmploymentData(
          EMPLOYMENT_TYPES_BASE.map((emp) => ({
            ...emp,
            count: employmentCounts[emp.id] || 0,
          })),
        );
        setExperienceData(
          EXPERIENCE_LEVELS_BASE.map((exp) => ({
            ...exp,
            count: experienceCounts[exp.id] || 0,
          })),
        );
      } catch (error) {
        console.error('Error fetching filter counts:', error);
      } finally {
        setIsLoadingCounts(false);
      }
    };

    fetchAllCounts();
  }, [listingType]);

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (resetTrigger && resetTrigger > 0) {
      setSelectedCities([]);
      setSelectedIndustries([]);
      setSelectedLanguages([]);
      setSelectedWorkType([]);
      setSelectedContracts([]);
      setSelectedEmployment([]);
      setSelectedExperience([]);
      setSelectedHousing([]);
      setSelectedInsurance([]);
      setSelectedAdvances([]);
      setSelectedGenderAudience([]);
      setSelectedCouples(null);
      setRemoteWork(null);

      onFilterChange({
        cities: [],
        industries: [],
        languages: [],
        workType: [],
        contracts: [],
        employment: [],
        experience: [],
        housing: [],
        insurance: [],
        advances: [],
        genderAudience: [],
        couples: null,
        remote: null,
      });
    }
  }, [resetTrigger, onFilterChange]);

  useEffect(() => {
    if (!currentFilters) return;

    setSelectedCities(currentFilters.cities || []);
    setSelectedIndustries(currentFilters.industries || []);
    setSelectedLanguages(currentFilters.languages || []);
    setSelectedWorkType(currentFilters.workType || []);
    setSelectedContracts(currentFilters.contracts || []);
    setSelectedEmployment(currentFilters.employment || []);
    setSelectedExperience(currentFilters.experience || []);
    setSelectedHousing(currentFilters.housing || []);
    setSelectedInsurance(currentFilters.insurance || []);
    setSelectedAdvances(currentFilters.advances || []);
    setSelectedGenderAudience(currentFilters.genderAudience || []);
    setSelectedCouples(currentFilters.couples ?? null);
    setRemoteWork(currentFilters.remote ?? null);
  }, [currentFilters]);

  const activeFiltersCount =
    selectedCities.length +
    selectedIndustries.length +
    selectedLanguages.length +
    selectedWorkType.length +
    selectedContracts.length +
    selectedEmployment.length +
    selectedExperience.length +
    selectedHousing.length +
    selectedInsurance.length +
    selectedAdvances.length +
    selectedGenderAudience.length +
    (selectedCouples !== null ? 1 : 0) +
    (remoteWork !== null ? 1 : 0);

  const handleApplyFilters = useCallback(
    (appliedFilters) => {
      // Якщо фільтри передані з модалки, використовуємо їх
      if (appliedFilters) {
        // Оновлюємо стан, якщо потрібно (стан вже оновлений через setSelected... в модалці)
        // Але викликаємо onFilterChange з отриманими фільтрами
        onFilterChange({
          cities: appliedFilters.cities,
          industries: appliedFilters.industries,
          languages: appliedFilters.languages,
          workType: appliedFilters.workType,
          contracts: appliedFilters.contracts,
          employment: appliedFilters.employment,
          experience: appliedFilters.experience,
          housing: appliedFilters.housing,
          insurance: appliedFilters.insurance,
          advances: appliedFilters.advances,
          genderAudience: appliedFilters.genderAudience,
          couples: appliedFilters.couples,
          remote: appliedFilters.remote,
        });
      } else {
        // Для десктопної версії або якщо фільтри не передані
        onFilterChange({
          cities: selectedCities,
          industries: selectedIndustries,
          languages: selectedLanguages,
          workType: selectedWorkType,
          contracts: selectedContracts,
          employment: selectedEmployment,
          experience: selectedExperience,
          housing: selectedHousing,
          insurance: selectedInsurance,
          advances: selectedAdvances,
          genderAudience: selectedGenderAudience,
          couples: selectedCouples,
          remote: remoteWork,
        });
      }
      setIsMobileFilterOpen(false);
    },
    [
      selectedCities,
      selectedIndustries,
      selectedLanguages,
      selectedWorkType,
      selectedContracts,
      selectedEmployment,
      selectedExperience,
      selectedHousing,
      selectedInsurance,
      selectedAdvances,
      selectedGenderAudience,
      remoteWork,
      onFilterChange,
    ],
  );

  const handleResetFilters = useCallback(() => {
    setSelectedCities([]);
    setSelectedIndustries([]);
    setSelectedLanguages([]);
    setSelectedWorkType([]);
    setSelectedContracts([]);
    setSelectedEmployment([]);
    setSelectedExperience([]);
    setSelectedHousing([]);
    setSelectedInsurance([]);
    setSelectedAdvances([]);
    setSelectedGenderAudience([]);
    setSelectedCouples(null);
    setRemoteWork(null);

    onFilterChange({
      cities: [],
      industries: [],
      languages: [],
      workType: [],
      contracts: [],
      employment: [],
      experience: [],
      housing: [],
      insurance: [],
      advances: [],
      genderAudience: [],
      couples: null,
      remote: null,
    });

    setIsMobileFilterOpen(false);
  }, [onFilterChange]);

  return (
    <>
      <aside className="desktop-filters-scroll sticky top-24 hidden max-h-[calc(100dvh-112px)] w-[280px] shrink-0 overflow-y-auto pr-2 lg:block xl:w-[300px]">
        <DesktopFilters
          listingType={listingType}
          onListingTypeChange={onListingTypeChange}
          selectedCities={selectedCities}
          setSelectedCities={setSelectedCities}
          selectedIndustries={selectedIndustries}
          setSelectedIndustries={setSelectedIndustries}
          selectedLanguages={selectedLanguages}
          setSelectedLanguages={setSelectedLanguages}
          selectedWorkType={selectedWorkType}
          setSelectedWorkType={setSelectedWorkType}
          selectedContracts={selectedContracts}
          setSelectedContracts={setSelectedContracts}
          selectedEmployment={selectedEmployment}
          setSelectedEmployment={setSelectedEmployment}
          selectedExperience={selectedExperience}
          setSelectedExperience={setSelectedExperience}
          selectedHousing={selectedHousing}
          setSelectedHousing={setSelectedHousing}
          selectedInsurance={selectedInsurance}
          setSelectedInsurance={setSelectedInsurance}
          selectedAdvances={selectedAdvances}
          setSelectedAdvances={setSelectedAdvances}
          selectedGenderAudience={selectedGenderAudience}
          setSelectedGenderAudience={setSelectedGenderAudience}
          selectedCouples={selectedCouples}
          setSelectedCouples={setSelectedCouples}
          remoteWork={remoteWork}
          setRemoteWork={setRemoteWork}
          onFilterChange={onFilterChange}
          citiesData={citiesData}
          industriesData={industriesData}
          languagesData={languagesData}
          workTypeData={workTypeData}
          contractsData={contractsData}
          employmentData={employmentData}
          experienceData={experienceData}
          housingData={housingData}
          insuranceData={insuranceData}
          advancesData={advancesData}
          genderAudienceData={genderAudienceData}
          isLoadingCounts={isLoadingCounts}
          onResetFilters={handleResetFilters}
          activeFiltersCount={activeFiltersCount}
        />
      </aside>

     <div className="mb-3 flex w-full flex-col items-center gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 p-3 shadow-[0_14px_34px_rgba(15,23,42,0.06)] backdrop-blur-xl lg:hidden max-[380px]:rounded-[20px]">
  <div className="w-full max-w-[520px]">
    <MobileListingTypeSwitch
      listingType={listingType}
      onListingTypeChange={onListingTypeChange}
    />
  </div>

  <div className="w-full max-w-[520px]">
    <MobileFilterButton
      onClick={() => setIsMobileFilterOpen(true)}
      activeFiltersCount={activeFiltersCount}
    />
  </div>
</div>

      <MobileFilterModal
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        listingType={listingType}
        onListingTypeChange={onListingTypeChange}
        selectedCities={selectedCities}
        setSelectedCities={setSelectedCities}
        selectedIndustries={selectedIndustries}
        setSelectedIndustries={setSelectedIndustries}
        selectedLanguages={selectedLanguages}
        setSelectedLanguages={setSelectedLanguages}
        selectedWorkType={selectedWorkType}
        setSelectedWorkType={setSelectedWorkType}
        selectedContracts={selectedContracts}
        setSelectedContracts={setSelectedContracts}
        selectedEmployment={selectedEmployment}
        setSelectedEmployment={setSelectedEmployment}
        selectedExperience={selectedExperience}
        setSelectedExperience={setSelectedExperience}
        selectedHousing={selectedHousing}
        setSelectedHousing={setSelectedHousing}
        selectedInsurance={selectedInsurance}
        setSelectedInsurance={setSelectedInsurance}
        selectedAdvances={selectedAdvances}
        setSelectedAdvances={setSelectedAdvances}
        selectedGenderAudience={selectedGenderAudience}
        setSelectedGenderAudience={setSelectedGenderAudience}
        selectedCouples={selectedCouples}
        setSelectedCouples={setSelectedCouples}
        remoteWork={remoteWork}
        setRemoteWork={setRemoteWork}
        onReset={handleResetFilters}
        onApply={handleApplyFilters}
        citiesData={citiesData}
        industriesData={industriesData}
        languagesData={languagesData}
        workTypeData={workTypeData}
        contractsData={contractsData}
        employmentData={employmentData}
        experienceData={experienceData}
        housingData={housingData}
        insuranceData={insuranceData}
        advancesData={advancesData}
        genderAudienceData={genderAudienceData}
        isLoadingCounts={isLoadingCounts}
      />
    </>
  );
}

export default Filters;
