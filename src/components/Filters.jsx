import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import Icon3D from './Icon3D';
import Modal from './Modal';
import NearbyModal from './NearbyModal';
import SlideTabs from './SlideTabs';
import { useGigs } from './contexts/GigsContext';
import { useJobs } from './contexts/JobsContext';
import { useResumes } from './contexts/ResumesContext';
import {
  EMPTY_FILTERS,
  FILTERS,
  JOB_PERKS,
  chosenFilters,
  countOptions,
  filterItems,
  perkOn,
} from '../utils/jobFilters';
import { industryLook } from '../utils/industryLook';
import { plural } from '../utils/plural';

const TYPES = [
  { id: 'vacancy', label: 'Вакансії', icon: 'work', words: ['вакансію', 'вакансії', 'вакансій'] },
  { id: 'gigs', label: 'Фушки', icon: 'gig', words: ['фушку', 'фушки', 'фушок'] },
  { id: 'resume', label: 'Резюме', icon: 'cv', words: ['резюме', 'резюме', 'резюме'] },
];

const togglePerk = (filters, perk) => ({ [perk.key]: perkOn(filters, perk) ? perk.off : perk.on });
const toggleOption = (filters, key, id) => ({
  [key]: filters[key].includes(id) ? filters[key].filter((item) => item !== id) : [...filters[key], id],
});

// Найчастіші умови: один дотик замість вікна фільтрів
const QUICK = [
  {
    label: 'З житлом',
    icon: 'home',
    isOn: (filters) => filters.housing.includes('provide'),
    toggle: (filters) => toggleOption(filters, 'housing', 'provide'),
  },
  {
    label: 'Без чеської',
    icon: 'talk',
    isOn: (filters) => filters.languages.includes('bez'),
    toggle: (filters) => toggleOption(filters, 'languages', 'bez'),
  },
  ...JOB_PERKS.filter(({ key }) => ['couples', 'advances'].includes(key)).map((perk) => ({
    label: perk.key === 'couples' ? 'Для пар' : perk.label,
    icon: perk.icon,
    isOn: (filters) => perkOn(filters, perk),
    toggle: (filters) => togglePerk(filters, perk),
  })),
];

const SHOWN = new Set(['near', 'housing:provide', 'languages:bez', 'couples', 'advances']);

// «Поруч зі мною», а коли місто вибрано, то воно саме і хрестик, щоб прибрати
function NearChip({ near, onOpen, onClear }) {
  return (
    <div className="find-chip find-chip--near group" data-on={near ? '' : undefined}>
      <button type="button" aria-haspopup="dialog" onClick={onOpen} className="find-chip__open press">
        <Icon3D name="pin" className="h-[30px] w-[30px] shrink-0" />
        {near ? (
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate">{near.name}</span>
            <span className="block whitespace-nowrap text-[13px] font-medium text-[#C5F3E4]">до {near.km} км</span>
          </span>
        ) : (
          <span className="whitespace-nowrap">Поруч зі мною</span>
        )}
      </button>
      {near && (
        <button type="button" onClick={onClear} aria-label="Прибрати місто" className="find-chip__clear close-btn">
          <X size={17} />
        </button>
      )}
    </div>
  );
}

const Count = ({ children }) => <span className="choice__hint tabular-nums">{children}</span>;

function Chosen({ items, onRemove, onReset }) {
  const calm = useReducedMotion();
  return (
    <ul className="flex flex-wrap gap-2">
      <AnimatePresence mode="popLayout" initial={false}>
        {items.map(({ id, label, without }) => (
          <motion.li
            key={id}
            layout={!calm}
            initial={{ opacity: 0, scale: calm ? 1 : 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: calm ? 1 : 0.7 }}
            transition={{ type: 'spring', stiffness: 480, damping: 30 }}
          >
            <button
              type="button"
              aria-label={`Прибрати умову: ${label}`}
              onClick={() => onRemove(without)}
              className="close-btn press inline-flex min-h-11 items-center gap-2 rounded-full bg-[#065F4F] pl-4 pr-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#04483C]"
            >
              {label}
              <X size={16} className="text-[#FFD75E]" />
            </button>
          </motion.li>
        ))}
        {/* На комп'ютері для цього є кругла стрілка біля «Фільтри» */}
        <li key="reset" className="sm:hidden">
          <button
            type="button"
            onClick={onReset}
            className="press min-h-11 rounded-full px-3 text-[15px] font-semibold text-emerald-800"
          >
            Скинути все
          </button>
        </li>
      </AnimatePresence>
    </ul>
  );
}

function OptionGroup({ group, filters, counts, onPatch }) {
  const id = `filter-${group.key}`;
  // Два чи три варіанти стають рівним рядом, довгий список міст лишається хмаркою
  const even = group.options.length <= 3;
  return (
    <section aria-labelledby={id} className="filter-card">
      <h3 id={id} className="flex items-center gap-2.5 text-[17px] font-bold">
        <Icon3D name={group.icon} className="h-9 w-9" />
        {group.title}
      </h3>
      <div className={`mt-3 ${even ? `filter-row filter-row--${group.options.length}` : 'flex flex-wrap gap-2'}`}>
        {group.options.map(([option, label, hint]) => {
          const on = filters[group.key].includes(option);
          const count = counts[`${group.key}:${option}`];
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              aria-label={group.short?.[option] ? `${label}: ${count}` : undefined}
              onClick={() => onPatch(toggleOption(filters, group.key, option))}
              className={`choice choice--card ${even ? 'choice--even' : 'choice--small'} ${!count && !on ? 'opacity-55' : ''}`}
            >
              <span>
                {group.short?.[option] || label}
                {hint && <span className="choice__hint"> {hint}</span>}
              </span>
              <Count>{count}</Count>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function FilterWindow({ open, onClose, type, items, filters, chosen, onPatch, onReset, onShow }) {
  const { groups, perks } = FILTERS[type];
  const counts = useMemo(() => (open ? countOptions(type, items, filters) : {}), [open, type, items, filters]);
  const total = useMemo(() => (open ? filterItems(type, items, filters).length : 0), [open, type, items, filters]);
  const { words } = TYPES.find(({ id }) => id === type);
  const industries = groups.find(({ key }) => key === 'industries');
  // Галузі, у яких немає жодної вакансії, не показуємо
  const live = industries?.options.filter(
    ([id]) => filters.industries.includes(id) || items.some((item) => industries.test(item, id)),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={SlidersHorizontal}
      title="Фільтри"
      width={groups.length > 1 ? 'sm:max-w-[920px]' : 'sm:max-w-[560px]'}
      above={chosen.length > 0 && <Chosen items={chosen} onRemove={onPatch} />}
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onReset}
            disabled={!chosen.length}
            className="press min-h-[56px] shrink-0 rounded-[20px] bg-[#EAF7F1] px-5 text-base font-semibold text-emerald-800 transition hover:bg-[#D5F6E9] disabled:opacity-45"
          >
            Скинути
          </button>
          <button
            type="button"
            onClick={onShow}
            disabled={total === 0}
            className="brand-gradient min-h-[56px] min-w-0 flex-1 rounded-[20px] px-5 text-[17px] font-semibold text-white transition disabled:opacity-55"
          >
            <span aria-live="polite">
              {total ? `Показати ${total} ${plural(total, ...words)}` : 'Нічого не підходить, приберіть умову'}
            </span>
          </button>
        </div>
      }
    >
      <div className="grid gap-4">
        {live?.length > 0 && (
          <section aria-labelledby="filter-industries">
            <h3 id="filter-industries" className="mb-3 text-[17px] font-bold">
              Яка робота
            </h3>
            <div className="grid grid-cols-3 gap-2.5 max-[379px]:grid-cols-2 sm:grid-cols-4">
              {live.map(([id, label]) => {
                const { icon, tone } = industryLook(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filters.industries.includes(id)}
                    onClick={() => onPatch(toggleOption(filters, 'industries', id))}
                    className="choice choice--tile !gap-1.5"
                  >
                    <span className={`choice__tile ${tone}`}>
                      <Icon3D name={icon} className="h-[50px] w-[50px]" />
                    </span>
                    <span className="leading-tight">
                      {label}
                      <span className="choice__hint block text-sm tabular-nums">{counts[`industries:${id}`]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {perks.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {perks.map((perk) => (
              <button
                key={perk.key}
                type="button"
                aria-pressed={perkOn(filters, perk)}
                onClick={() => onPatch(togglePerk(filters, perk))}
                className="choice group !gap-2.5 !px-2.5 !text-[15px] max-[379px]:!gap-1.5 max-[359px]:!px-1.5 max-[359px]:!text-[13px]"
              >
                <Icon3D name={perk.icon} className="h-10 w-10 shrink-0 max-[379px]:h-8 max-[379px]:w-8" />
                <span className="min-w-0 leading-tight">
                  {perk.label}
                  <span className="choice__hint block text-sm tabular-nums">{counts[perk.key]}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div>
          {groups
            .filter(({ key }) => key === 'cities')
            .map((group) => (
              <OptionGroup key={group.key} group={group} filters={filters} counts={counts} onPatch={onPatch} />
            ))}
          <div className="gap-3 sm:columns-2">
            {groups
              .filter(({ key }) => key !== 'industries' && key !== 'cities')
              .map((group) => (
                <OptionGroup key={group.key} group={group} filters={filters} counts={counts} onPatch={onPatch} />
              ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Filters({ listingType, onListingTypeChange, filters, onFilterChange }) {
  const calm = useReducedMotion();
  const { jobs } = useJobs();
  const { gigs } = useGigs();
  const { resumes } = useResumes();
  const [open, setOpen] = useState(false);
  const [nearOpen, setNearOpen] = useState(false);

  const items = { vacancy: jobs, gigs, resume: resumes }[listingType] || [];
  const jobsTab = listingType === 'vacancy';
  const chosen = chosenFilters(listingType, filters);
  // Умови, у яких є своя кнопка, другий раз не показуємо
  const more = jobsTab ? chosen.filter(({ id }) => !SHOWN.has(id)) : chosen;

  const patch = (change) => onFilterChange({ ...filters, ...change });
  const reset = () => onFilterChange(EMPTY_FILTERS);
  const show = () => {
    setOpen(false);
    // Прокрутка після того, як вікно відпустить сторінку
    setTimeout(() => {
      document.getElementById('listing')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }, 260);
  };

  return (
    <div className="mb-7">
      <section aria-label="Умови пошуку" className={`find-panel ${jobsTab ? '' : 'find-panel--short'}`}>
        <SlideTabs
          id="listing-type"
          label="Що показати"
          options={TYPES.map((type) => ({ ...type, count: { vacancy: jobs, gigs, resume: resumes }[type.id]?.length }))}
          value={listingType}
          onChange={onListingTypeChange}
          compact
        />

        {items.length > 0 && (
          <div className="find-panel__row">
            {jobsTab && <NearChip near={filters.near} onOpen={() => setNearOpen(true)} onClear={() => patch({ near: null })} />}
            {jobsTab &&
              QUICK.map(({ label, icon, isOn, toggle }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={isOn(filters)}
                  onClick={() => patch(toggle(filters))}
                  className="find-chip find-chip--quick group press"
                >
                  <Icon3D name={icon} className="h-[30px] w-[30px] shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            <div className="find-panel__all">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                className="brand-gradient inline-flex min-h-[52px] min-w-0 flex-1 items-center justify-center gap-2 rounded-[18px] px-4 text-[15px] font-semibold text-white transition lg:px-5"
              >
                <SlidersHorizontal size={18} className="shrink-0" />
                <span className="whitespace-nowrap">{chosen.length ? 'Фільтри' : 'Усі фільтри'}</span>
                {chosen.length > 0 && (
                  <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#FFD75E] px-1.5 text-[13px] text-ink">
                    {chosen.length}
                  </span>
                )}
              </button>
              {chosen.length > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Скинути всі умови"
                  title="Скинути всі умови"
                  className="press hidden min-h-[52px] w-[48px] shrink-0 sm:grid place-items-center rounded-[18px] bg-[#EAF7F1] text-emerald-800 transition hover:bg-[#D5F6E9]"
                >
                  <RotateCcw size={19} />
                </button>
              )}
            </div>
          </div>
        )}

        {more.length > 0 && <Chosen items={more} onRemove={patch} onReset={reset} />}
      </section>

      <FilterWindow
        open={open}
        onClose={() => setOpen(false)}
        type={listingType}
        items={items}
        filters={filters}
        chosen={chosen}
        onPatch={patch}
        onReset={reset}
        onShow={show}
      />
      <NearbyModal
        open={nearOpen}
        onClose={() => setNearOpen(false)}
        jobs={jobs}
        filters={filters}
        onApply={(near) => {
          patch({ near });
          setNearOpen(false);
          show();
        }}
      />
    </div>
  );
}

export default Filters;
