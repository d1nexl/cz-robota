import { Link } from 'react-router-dom';
import { CalendarDays, Crown, Flame, Truck, Wallet } from 'lucide-react';
import CardFooter from './CardFooter';
import { gigPay } from '../utils/salary';
import { useDetailLink } from '../utils/useDetailLink';

const PAYMENT = {
  immediate: 'Гроші одразу',
  next_day: 'Гроші наступного дня',
  within_3_days: 'Гроші за 3 дні',
  weekly: 'Виплата щотижня',
  negotiable: 'Виплата за домовленістю',
};

const TRANSPORT = {
  none: 'Без довозу',
  provided: 'Довезуть',
  compensation: 'Оплатять дорогу',
};

const pill =
  'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-[7px] text-sm font-medium leading-none';

const toDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const dayMonth = (date) =>
  date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });

const dateRange = (start, end) => {
  if (!start && !end) return 'Дата не вказана';
  if (!start || !end) return dayMonth(start || end);
  if (start.toDateString() === end.toDateString()) return `${dayMonth(start)}, один день`;
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()}–${dayMonth(end)}`;
  }
  return `${dayMonth(start)} – ${dayMonth(end)}`;
};

function GigCard({ gig }) {
  const to = `/gig/${gig.id}`;
  const { state, open } = useDetailLink(to);

  const isVip = gig.is_vip === true;
  const isTop = gig.is_top === true;
  const isHot = (gig.views || 0) >= 350;

  const start = toDate(gig.start_date);
  const end = toDate(gig.end_date);
  const badge = start || end;
  const { amount, period } = gigPay(gig);
  const tags = gig.tags || [];
  const hiddenTags = tags.slice(3);

  const handleCardClick = (e) => {
    if (e.target.closest('[data-card-action="true"]') || e.target.closest('a')) return;
    open();
  };

  return (
    <article
      onClick={handleCardClick}
      className={`lift-card relative flex w-full min-w-0 cursor-pointer flex-col gap-3.5 rounded-[28px] p-5 text-ink sm:p-[22px] ${
        isVip ? 'lift-card--vip bg-[#FFF8E1] ring-2 ring-[#FFD75E]' : 'bg-white'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Для підробітку головне день, тому замість іконки листок календаря */}
        <span className="card-tile w-[54px] shrink-0 overflow-hidden rounded-2xl bg-[#FFF1D6] text-center leading-none">
          {badge ? (
            <>
              <span className="block bg-[#E8743C] py-1 text-[12px] font-semibold text-white">
                {badge.toLocaleDateString('uk-UA', { month: 'short' }).replace('.', '')}
              </span>
              <span className="block py-1.5 text-[22px] font-bold text-[#7A2E0B]">
                {badge.getDate()}
              </span>
            </>
          ) : (
            <span className="grid h-[50px] place-items-center text-[#9A3412]">
              <CalendarDays size={26} strokeWidth={1.8} />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1 text-[15px] leading-snug">
          <div className="truncate font-semibold">{gig.city || 'Чехія'}</div>
          <div className="truncate text-[#48655C]">{gig.company || 'Роботодавець'}</div>
        </div>
      </div>

      {(isVip || isTop || isHot) && (
        <div className="flex flex-wrap gap-1.5">
          {isVip && (
            <span className={`${pill} bg-[#FFD75E] font-semibold`}>
              <Crown size={15} />
              Преміум
            </span>
          )}
          {!isVip && isTop && (
            <span className={`${pill} bg-emerald-700 font-semibold text-white`}>
              <Crown size={15} />В топі
            </span>
          )}
          {!isVip && isHot && (
            <span className={`${pill} bg-[#FFE7D6] font-semibold text-[#9A3412]`}>
              <Flame size={15} />
              Популярна
            </span>
          )}
        </div>
      )}

      <h3 className="line-clamp-3 break-words text-[19px] font-semibold leading-[1.3]">
        <Link to={to} state={state} className="card-title text-inherit no-underline">
          {gig.title}
        </Link>
      </h3>

      {amount && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[25px] font-bold leading-tight tracking-[-0.015em] text-emerald-700 [word-spacing:0.08em]">
            {amount}
          </span>
          <span className="text-[15px] text-[#48655C]">{period}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        <span className={`${pill} bg-[#FFF1D6]`}>
          <CalendarDays size={16} className="shrink-0" />
          <span className="truncate leading-tight">{dateRange(start, end)}</span>
        </span>
        {gig.payment_timing && (
          <span className={`${pill} bg-[#DDF7EC]`}>
            <Wallet size={16} className="shrink-0" />
            <span className="truncate leading-tight">
              {PAYMENT[gig.payment_timing] || gig.payment_timing}
            </span>
          </span>
        )}
        {gig.transport && (
          <span
            className={`${pill} ${
              gig.transport === 'none' ? 'bg-[#EEF4F2] text-[#48655C]' : 'bg-[#DDF7EC]'
            }`}
          >
            <Truck size={16} className="shrink-0" />
            <span className="truncate leading-tight">
              {TRANSPORT[gig.transport] || gig.transport}
            </span>
          </span>
        )}
        {tags.slice(0, 3).map((tag) => (
          <span key={tag} className={`${pill} bg-[#EEF4F2]`}>
            <span className="truncate leading-tight">{tag}</span>
          </span>
        ))}
        {hiddenTags.length > 0 && (
          <span
            className={`${pill} bg-[#EEF4F2] text-[#48655C]`}
            title={hiddenTags.join(', ')}
          >
            +{hiddenTags.length}
          </span>
        )}
      </div>

      <CardFooter
        date={gig.created_at}
        views={gig.views ?? 0}
        contacts={gig.contacts}
        to={to}
        linkState={state}
        title={gig.title}
        whose="автора"
      />
    </article>
  );
}

export default GigCard;
