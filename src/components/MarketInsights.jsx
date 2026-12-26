import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Icon3D from './Icon3D';
import PickMenu from './PickMenu';
import SlideTabs from './SlideTabs';
import { Page, PageEmpty, PageError, Tabs } from './page/parts';
import { useJobs } from './contexts/JobsContext';
import { EMPTY_FILTERS, FILTERS, filterItems } from '../utils/jobFilters';
import { industryLook } from '../utils/industryLook';
import { BINS, MONTH_HOURS, compareRates, countWith, rateBins, ratesOf, usualRate } from '../utils/jobStats';
import { askRobik } from '../utils/askRobik';
import { netPay } from '../utils/netPay';
import { formatKc } from '../utils/salary';
import { plural } from '../utils/plural';

const groupOf = (key) => FILTERS.vacancy.groups.find((group) => group.key === key);
const CITIES = groupOf('cities').options;
const WORKS = groupOf('industries').options;
const jobsWord = (n) => `${n} ${plural(n, 'вакансія', 'вакансії', 'вакансій')}`;

const CONDITIONS = [
  { icon: 'home', label: 'Дають житло', patch: { housing: ['provide'] } },
  { icon: 'talk', label: 'Беруть без чеської', patch: { languages: ['bez'] } },
  { icon: 'star', label: 'Беруть без досвіду', patch: { experience: ['no'] } },
  { icon: 'coin', label: 'Дають аванси', patch: { advances: ['yes'] } },
  { icon: 'shield', label: 'Є медстраховка', patch: { insurance: ['yes'] } },
  { icon: 'heart', label: 'Беруть пари', patch: { couples: true } },
];

const CONTRACTS = [
  { id: 'hpp', name: 'HPP', text: 'основна робота', color: '#0E9C7C', ink: '#fff' },
  { id: 'dpc', name: 'DPČ', text: 'неповний день', color: '#2F7FE0', ink: '#fff' },
  { id: 'dpp', name: 'DPP', text: 'підробіток', color: '#F0A51F', ink: '#06281F' },
];

// Скільки платять і де на цій шкалі ваша ставка
function RatePanel({ rates, place }) {
  const usual = Math.round(usualRate(rates));
  const [picked, setPicked] = useState(null);
  const [bar, setBar] = useState(null);
  const month = Math.round((usual * MONTH_HOURS) / 100) * 100;
  const pay = netPay(month);
  const bins = useMemo(() => rateBins(rates), [rates]);
  const tallest = Math.max(...bins.map(({ count }) => count));
  const mine = picked ?? Math.round(usual / 5) * 5;
  const better = rates.filter((rate) => rate > mine).length;
  const last = bins.length - 1;
  const range = (i) => {
    if (i === 0) return `До ${BINS.from + BINS.step} Kč`;
    if (i === last) return `Від ${bins[last].from} Kč`;
    return `${bins[i].from}–${bins[i].from + BINS.step} Kč`;
  };

  return (
    <section className="deep-panel flex flex-col rounded-[28px] p-6 text-white sm:rounded-[32px] sm:p-8">
      <h2 className="text-[17px] font-medium text-[#C5F3E4]">Звичайна ставка</h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="text-[clamp(52px,7vw,76px)] font-bold leading-none tracking-[-0.035em]">{formatKc(usual)}</span>
        <span className="text-xl">за годину</span>
      </p>
      <p className="mt-3 max-w-[46ch] text-[17px] leading-snug text-[#D9F5EC]">
        Це близько {formatKc(month)} на місяць
        {pay ? `, на руки десь ${formatKc(Math.round(pay.net / 100) * 100)}` : ' до податків'}. Половина вакансій платить
        більше, половина менше.
      </p>

      <div className="flex flex-1 flex-col pt-7">
        <p className="min-h-6 text-[15px] text-[#C5F3E4]" aria-live="off">
          {bar === null ? 'Скільки вакансій на кожну ставку' : `${range(bar)} за годину: ${jobsWord(bins[bar].count)}`}
        </p>
        <div
          role="img"
          aria-label={`Найбільше вакансій зі ставкою ${range(bins.findIndex(({ count }) => count === tallest))} за годину`}
          className="mt-2 flex min-h-[120px] flex-1 items-end gap-[3px] px-[13px]"
          onPointerLeave={() => setBar(null)}
        >
          {bins.map(({ from, count }, i) => (
            <div key={from} onPointerEnter={() => setBar(i)} className="flex flex-1 items-end self-stretch">
              <div
                className={`rate-bar ${from >= mine ? 'rate-bar--more' : ''} ${bar === i ? 'rate-bar--on' : ''}`}
                style={{ height: count ? `${Math.max(4, (count / tallest) * 100)}%` : '2px' }}
              />
            </div>
          ))}
        </div>
        <input
          type="range"
          aria-label="Ваша ставка за годину"
          aria-valuetext={`${mine} крон за годину`}
          className="calc-range -mt-1 block"
          min={BINS.from}
          max={BINS.to}
          step={5}
          value={mine}
          onChange={(event) => setPicked(Number(event.target.value))}
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <p className="text-[17px] leading-snug">
            Ваша ставка <b className="font-bold">{formatKc(mine)}</b>.{' '}
            {better ? `Більше платять у ${better} з ${rates.length} вакансій.` : 'Більше не платить ніхто з цього списку.'}
          </p>
          {better > 0 && (
            <button
              type="button"
              onClick={() => askRobik(`${place}, від ${mine + 5} Kč за годину`.replace(/^, /, ''))}
              className="press group inline-flex min-h-[52px] items-center gap-2 rounded-[18px] bg-[#FFD75E] px-6 text-base font-semibold text-ink"
            >
              Показати кращі
              <ArrowRight size={19} className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function ComparePanel({ jobs, city, work, onCity, onWork }) {
  const [by, setBy] = useState('cities');
  const [all, setAll] = useState(false);
  const works = by === 'industries';
  const rows = useMemo(
    () =>
      compareRates(
        filterItems('vacancy', jobs, {
          ...EMPTY_FILTERS,
          ...(works ? city !== 'all' && { cities: [city] } : work !== 'all' && { industries: [work] }),
        }),
        by,
      ),
    [jobs, by, works, city, work],
  );
  const best = rows[0]?.rate || 1;
  const chosen = works ? work : city;
  const pick = works ? onWork : onCity;
  const shown = all ? rows : rows.slice(0, 6);

  return (
    <section className="rounded-[28px] bg-white p-5 shadow-[0_24px_50px_-34px_rgba(4,90,72,0.55)] sm:rounded-[32px] sm:p-7">
      <h2 className="mb-4 text-[26px] font-bold leading-tight tracking-[-0.02em]">Де платять більше</h2>
      <SlideTabs
        id="rates-by"
        label="Порівняти"
        value={by}
        onChange={(id) => {
          setBy(id);
          setAll(false);
        }}
        options={[
          { id: 'cities', label: 'Міста', icon: 'pin' },
          { id: 'industries', label: 'Робота', icon: 'work' },
        ]}
      />
      {rows.length ? (
        <ul className="mt-4 grid gap-1">
          {shown.map(({ id, label, count, rate }) => {
            const active = chosen === id;
            return (
              <li key={`${by}-${id}`}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => pick(active ? 'all' : id)}
                  className={`rate-row group ${active ? 'rate-row--on' : ''}`}
                >
                  {works && <Icon3D name={industryLook(id).icon} className="h-10 w-10 shrink-0" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">
                        {label} <span className="font-normal text-[#48655C]">{count}</span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{formatKc(rate)}</span>
                    </span>
                    <span className="mt-1.5 block h-2 rounded-full bg-[#E3F3ED]">
                      <span className="rate-row__bar" style={{ width: `${(rate / best) * 100}%` }} />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 text-[17px] leading-relaxed text-[#48655C]">
          Тут замало вакансій, щоб чесно порівняти. Приберіть місто або роботу.
        </p>
      )}
      {rows.length > 6 && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="link-line mt-2 min-h-11 px-3 font-semibold text-emerald-700"
        >
          {all ? 'Згорнути' : `Показати всі ${rows.length}`}
        </button>
      )}
      <p className="mt-2 px-3 text-sm leading-snug text-[#48655C]">Ставка за годину. Поруч із назвою кількість вакансій.</p>
    </section>
  );
}

function Condition({ icon, label, count, total, onOpen }) {
  const share = Math.round((count / total) * 100);
  return (
    <button type="button" onClick={onOpen} disabled={!count} className="lift-card condition group press relative text-left">
      <span className="flex items-center gap-4">
        <Icon3D name={icon} className="h-14 w-14 shrink-0 sm:h-16 sm:w-16" />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold leading-tight">{label}</span>
          <span className="mt-1 block text-[15px] text-[#48655C]">{jobsWord(count)}</span>
        </span>
        <span className="text-[32px] font-bold leading-none tracking-[-0.03em]">{share}%</span>
      </span>
      <span className="mt-4 block h-2 rounded-full bg-[#E3F3ED]">
        <span className="rate-row__bar" style={{ width: `${share}%` }} />
      </span>
    </button>
  );
}

function ContractsPanel({ jobs, filters, onOpen }) {
  const parts = CONTRACTS.map((part) => ({ ...part, count: countWith(jobs, filters, { contracts: [part.id] }) }));
  const total = parts.reduce((sum, { count }) => sum + count, 0);
  if (!total) return null;
  return (
    <section className="rounded-[28px] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(4,90,72,0.55)] sm:rounded-[32px] sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">Які договори пропонують</h2>
        <Link to="/faq#contracts" className="link-line inline-flex min-h-11 items-center font-semibold text-emerald-700">
          Чим вони відрізняються
        </Link>
      </div>
      <div className="mt-4 flex h-7 gap-[2px]" aria-hidden="true">
        {parts
          .filter(({ count }) => count)
          .map(({ id, name, count, color, ink }) => (
            <div
              key={id}
              title={`${name}: ${jobsWord(count)}`}
              className="grid min-w-1 place-items-start content-center overflow-hidden rounded-[6px] px-2 text-sm font-semibold transition-[flex-grow] duration-500"
              style={{ flex: `${count} 1 0`, background: color, color: ink }}
            >
              {count / total > 0.12 && `${Math.round((count / total) * 100)}%`}
            </div>
          ))}
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {parts.map(({ id, name, text, count, color }) => (
          <li key={id}>
            <button
              type="button"
              disabled={!count}
              onClick={() => onOpen({ contracts: [id] })}
              className="rate-row group"
            >
              <span className="h-4 w-4 shrink-0 rounded-[5px]" style={{ background: color }} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {name} <span className="font-normal text-[#48655C]">{text}</span>
                </span>
                <span className="block text-[15px] text-[#48655C]">{jobsWord(count)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MarketInsights({ onShowJobs }) {
  const { jobs, isLoading, error, refreshJobs } = useJobs();
  const [city, setCity] = useState('all');
  const [work, setWork] = useState('all');

  const filters = useMemo(
    () => ({
      ...EMPTY_FILTERS,
      cities: city === 'all' ? [] : [city],
      industries: work === 'all' ? [] : [work],
    }),
    [city, work],
  );
  const picked = useMemo(() => filterItems('vacancy', jobs, filters), [jobs, filters]);
  const rates = useMemo(() => ratesOf(picked), [picked]);
  const { cityOptions, workOptions } = useMemo(
    () => ({
      cityOptions: [
        { id: 'all', label: 'Уся Чехія', wide: true, count: countWith(jobs, filters, { cities: [] }) },
        ...CITIES.map(([id, label]) => ({ id, label, count: countWith(jobs, filters, { cities: [id] }) })),
      ].filter(({ id, count }) => count || id === city || id === 'all'),
      workOptions: [
        { id: 'all', label: 'Будь-яка робота', icon: 'work', count: countWith(jobs, filters, { industries: [] }) },
        ...WORKS.map(([id, label]) => ({
          id,
          label,
          icon: industryLook(id).icon,
          count: countWith(jobs, filters, { industries: [id] }),
        })),
      ],
    }),
    [jobs, filters, city],
  );
  const cityName = cityOptions.find(({ id }) => id === city)?.label;
  const workName = WORKS.find(([id]) => id === work)?.[1];
  const open = (patch = {}) => onShowJobs({ ...filters, ...patch });

  let body;
  if (isLoading) {
    body = (
      <div role="status" aria-label="Завантажуємо" className="mt-6 grid gap-[18px] lg:grid-cols-2">
        <div className="skeleton h-[480px] rounded-[32px]" />
        <div className="skeleton h-[480px] rounded-[32px]" />
      </div>
    );
  } else if (error && !jobs.length) {
    body = <PageError onRetry={refreshJobs} />;
  } else {
    body = (
      <>
        <div className="mt-5 sm:flex sm:items-start sm:gap-2">
          <div className="pt-1">
            <PickMenu
              title="Місто"
              icon="pin"
              options={cityOptions}
              value={[city]}
              onPick={setCity}
              columns={2}
              width={460}
              className="quick-chip group press"
            >
              {(opened) => (
                <>
                  <Icon3D name="pin" className="h-[30px] w-[30px]" />
                  {cityName}
                  <ChevronDown size={18} className={`transition-transform duration-300 ${opened ? 'rotate-180' : ''}`} />
                </>
              )}
            </PickMenu>
          </div>
          <div className="-mt-3 min-w-0 sm:-mt-5">
            <Tabs label="Робота" options={workOptions} value={work} onChange={setWork} />
          </div>
        </div>

        {picked.length === 0 ? (
          <PageEmpty
            image="lupa"
            title="Таких вакансій зараз немає"
            text="Виберіть інше місто або роботу."
            action="Показати всю Чехію"
            onAction={() => {
              setCity('all');
              setWork('all');
            }}
          />
        ) : (
          <div className="mt-5 grid gap-[18px]">
            <div className="grid gap-[18px] lg:grid-cols-[1.15fr_1fr]">
              {rates.length >= 5 ? (
                <RatePanel
                  key={`${city}-${work}`}
                  rates={rates}
                  place={[workName, city !== 'all' && city !== 'other' && cityName].filter(Boolean).join(', ')}
                />
              ) : (
                <section className="deep-panel grid content-center justify-items-start gap-3 rounded-[32px] p-8 text-white">
                  <h2 className="text-[30px] font-bold leading-tight tracking-[-0.02em]">
                    Знайшли лише {jobsWord(picked.length)}
                  </h2>
                  <p className="max-w-[40ch] text-[17px] leading-relaxed text-[#D9F5EC]">
                    Замало, щоб чесно порахувати звичайну ставку. Краще подивіться самі оголошення.
                  </p>
                  <button
                    type="button"
                    onClick={() => open()}
                    className="press mt-2 min-h-[52px] rounded-[18px] bg-[#FFD75E] px-6 font-semibold text-ink"
                  >
                    Відкрити оголошення
                  </button>
                </section>
              )}
              <ComparePanel jobs={jobs} city={city} work={work} onCity={setCity} onWork={setWork} />
            </div>

            <section>
              <h2 className="mb-1 mt-7 text-[clamp(26px,3.4vw,34px)] font-bold leading-tight tracking-[-0.025em]">
                Що пропонують роботодавці
              </h2>
              <p className="mb-4 text-[17px] text-[#48655C]">Натисніть, щоб побачити ці вакансії.</p>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-[18px] lg:grid-cols-3">
                {CONDITIONS.map(({ patch, ...condition }) => (
                  <Condition
                    key={condition.label}
                    {...condition}
                    total={picked.length}
                    count={countWith(jobs, filters, patch)}
                    onOpen={() => open(patch)}
                  />
                ))}
              </div>
            </section>

            <ContractsPanel jobs={jobs} filters={filters} onOpen={open} />

            <p className="max-w-[72ch] text-[15px] leading-relaxed text-[#48655C]">
              Рахуємо лише за оголошеннями на Robota-CZ. Ставки до податків, «на руки» для HPP без дітей. Місячну зарплату переводимо в погодинну: ділимо
              на {MONTH_HOURS} годин.
            </p>
          </div>
        )}
      </>
    );
  }

  return (
    <Page
      title="Скільки платять у Чехії"
      text={
        jobs.length
          ? `Порахували за ${jobs.length} ${jobs.length % 10 === 1 && jobs.length % 100 !== 11 ? 'оголошенням' : 'оголошеннями'} на сайті.`
          : 'Ставки, житло й договори у вакансіях на сайті.'
      }
      image="chart-big"
    >
      {body}
    </Page>
  );
}

export default MarketInsights;
