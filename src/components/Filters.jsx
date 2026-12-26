import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import Icon3D from './Icon3D';
import Modal from './Modal';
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
        {onReset && (
          <motion.li key="reset" layout={!calm}>
            <button
              type="button"
              onClick={onReset}
              className="press min-h-11 rounded-full px-3.5 text-[15px] font-semibold text-emerald-800 transition hover:bg-[#DDF3EA]"
            >
              Скинути все
            </button>
          </motion.li>
        )}
      </AnimatePresence>
    </ul>
  );
}

function OptionGroup({ group, filters, counts, onPatch }) {
  const id = `filter-${group.key}`;
  return (
    <section aria-labelledby={id} className="filter-card">
      <h3 id={id} className="flex items-center gap-2.5 text-[17px] font-bold">
        <Icon3D name={group.icon} className="h-9 w-9" />
        {group.title}
      </h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {group.options.map(([option, label, hint]) => {
          const on = filters[group.key].includes(option);
          const count = counts[`${group.key}:${option}`];
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onPatch(toggleOption(filters, group.key, option))}
              className={`choice choice--small choice--card ${!count && !on ? 'opacity-55' : ''}`}
            >
              <span>
                {label}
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
      width={groups.length > 1 ? 'sm:max-w-[860px]' : 'sm:max-w-[560px]'}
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
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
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
                className="choice group !gap-2.5 !px-2.5 !text-[15px]"
              >
                <Icon3D name={perk.icon} className="h-10 w-10 shrink-0" />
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

  const items = { vacancy: jobs, gigs, resume: resumes }[listingType] || [];
  const chosen = chosenFilters(listingType, filters);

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
    <div className="mb-7 grid gap-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Що показати" className="flex rounded-full bg-[#DDF3EA] p-1">
          {TYPES.map(({ id, label, icon }) => {
            const active = listingType === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onListingTypeChange(id)}
                className={`group relative flex min-h-[50px] flex-1 items-center justify-center gap-1.5 rounded-full pl-2.5 pr-3.5 text-base font-semibold transition-colors sm:pl-3.5 sm:pr-5 ${
                  active ? 'text-emerald-800' : 'text-[#2F5247] hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={calm ? undefined : 'listing-type'}
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_8px_18px_-10px_rgba(4,90,72,0.7)]"
                  />
                )}
                <Icon3D name={icon} className="relative h-8 w-8" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="scroll-row -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              className="brand-gradient inline-flex min-h-[50px] shrink-0 items-center gap-2 rounded-full px-5 text-[15px] font-semibold text-white transition lg:order-last"
            >
              <SlidersHorizontal size={18} />
              Усі фільтри
              {chosen.length > 0 && (
                <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#FFD75E] px-1.5 text-[13px] text-ink">
                  {chosen.length}
                </span>
              )}
            </button>
          )}
          {listingType === 'vacancy' &&
            QUICK.map(({ label, icon, isOn, toggle }) => (
              <button
                key={label}
                type="button"
                aria-pressed={isOn(filters)}
                onClick={() => patch(toggle(filters))}
                className="quick-chip group press"
              >
                <Icon3D name={icon} className="h-[30px] w-[30px]" />
                {label}
              </button>
            ))}
        </div>
      </div>

      {chosen.length > 0 && <Chosen items={chosen} onRemove={patch} onReset={reset} />}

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
    </div>
  );
}

export default Filters;
