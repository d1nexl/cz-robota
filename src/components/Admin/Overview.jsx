import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Icon3D from '../Icon3D';
import { SectionTitle } from '../detail/parts';
import { plural } from '../../utils/plural';
import EmployerLetters from './EmployerLetters';
import JobsCheck from './JobsCheck';
import { TabState, dayAndTime, useAdmin, useTabData, white } from './shared';

const number = (value) => Number(value || 0).toLocaleString('uk-UA');

const midnight = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
};

const count = async (table, column, from) => {
  let query = supabase.from(table).select('id', { count: 'exact', head: true });
  if (from) query = query.gte(column, from);
  const { count: total, error } = await query;
  if (error) throw error;
  return total || 0;
};

const both = async (table, column = 'created_at') => {
  const [total, today] = await Promise.all([count(table), count(table, column, midnight())]);
  return { total, today };
};

// База рахує дні за чеським часом і пропускає ті, коли ніхто не заходив
async function lastDays(days) {
  const { data, error } = await supabase.rpc('get_daily_visits', { days });
  if (error) throw error;
  const byDay = new Map(data.map((row) => [row.day, row]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 86400000);
    const row = byDay.get(date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' }));
    return { date, visits: Number(row?.visits || 0), visitors: Number(row?.visitors || 0) };
  });
}

async function adClicks() {
  const [links, stats] = await Promise.all([
    supabase.from('campaign_links').select('campaign_code'),
    supabase.rpc('get_campaign_stats'),
  ]);
  if (links.error) throw links.error;
  if (stats.error) throw stats.error;
  const codes = new Set(links.data.map((link) => link.campaign_code));
  const rows = stats.data.filter((row) => codes.has(row.campaign_code));
  const sum = (key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);
  return { total: sum('total_clicks'), today: sum('today_clicks') };
}

async function robikQuestions() {
  const { data, error } = await supabase.rpc('get_robik_stats').single();
  if (error) throw error;
  const people = Number(data.people);
  return {
    total: Number(data.total),
    today: Number(data.today),
    note: people ? `Від ${number(people)} ${plural(people, 'людини', 'людей', 'людей')}` : 'Ще ніхто не писав',
  };
}

async function fetchOverview() {
  const [people, jobs, resumes, gigs, visits, unique, days, ads, robik, logs] = await Promise.all([
    both('profiles', 'joined_date'),
    both('jobs'),
    both('resumes'),
    both('gigs'),
    count('page_visits'),
    supabase.rpc('get_unique_visitors_count'),
    lastDays(7),
    adClicks(),
    robikQuestions(),
    supabase
      .from('admin_logs')
      .select('id, action, created_at, admin:admin_id(name)')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);
  if (unique.error) throw unique.error;
  if (logs.error) console.error('Admin logs error:', logs.error);
  const today = days.at(-1);
  return {
    main: [
      { icon: 'people', label: 'Користувачі', ...people, tab: 'people' },
      {
        icon: 'work',
        label: 'Оголошення',
        total: jobs.total + resumes.total + gigs.total,
        today: jobs.today + resumes.today + gigs.today,
        tab: 'posts',
      },
      { icon: 'eye', label: 'Перегляди', total: visits, today: today.visits },
      { icon: 'cv', label: 'Унікальні відвідувачі', total: Number(unique.data || 0), today: today.visitors },
      { icon: 'rocket', label: 'Кліки з реклами', ...ads, tab: 'campaigns' },
      { icon: 'talk', label: 'Запитання до Робіка', ...robik },
    ],
    posts: [
      { icon: 'work', label: 'Вакансії', ...jobs },
      { icon: 'cv', label: 'Резюме', ...resumes },
      { icon: 'gig', label: 'Фушки', ...gigs },
    ],
    days,
    logs: logs.data || [],
  };
}

const todayText = (today) => (today ? `+${number(today)} сьогодні` : 'Сьогодні 0');

function Stat({ icon, label, total, today, note, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      {...(onClick && { type: 'button', onClick })}
      className={`${white} group flex min-w-0 flex-col items-start gap-3 p-4 text-left sm:p-5 ${
        onClick ? 'press transition duration-300 hover:-translate-y-1' : ''
      }`}
    >
      <Icon3D name={icon} className="h-11 w-11 sm:h-[52px] sm:w-[52px]" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="block text-[15px] font-semibold leading-tight text-[#48655C]">{label}</span>
        <span className="mb-2.5 mt-1 block text-[clamp(27px,3vw,34px)] font-bold leading-none tracking-[-0.03em]">
          {number(total)}
        </span>
        {note && <span className="-mt-1 mb-2.5 block text-[15px] leading-tight text-[#48655C]">{note}</span>}
        <span
          className={`mt-auto w-fit whitespace-nowrap rounded-full px-3 py-1 text-[14px] font-bold ${
            today ? 'bg-[#CFF5E4] text-emerald-900' : 'bg-[#EFF3F1] text-[#48655C]'
          }`}
        >
          {todayText(today)}
        </span>
      </span>
    </Tag>
  );
}

function Visits({ days }) {
  const [picked, setPicked] = useState(days.length - 1);
  const tallest = Math.max(1, ...days.map((day) => day.visits));
  const day = days[picked];
  const name =
    picked === days.length - 1
      ? 'Сьогодні'
      : day.date.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <section className="deep-panel flex min-w-0 flex-col rounded-[28px] p-5 text-white sm:rounded-[32px] sm:p-8">
      <h2 className="text-[17px] font-medium text-[#C5F3E4]">
        <span className="inline-block first-letter:uppercase">{name}</span>
      </h2>
      <dl className="mt-2 flex flex-wrap gap-x-9 gap-y-3" aria-live="polite">
        {[
          ['Переглядів', day.visits, '#FFD75E'],
          ['Унікальних відвідувачів', day.visitors, '#4FC3A5'],
        ].map(([label, value, color]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="flex items-center gap-2 text-[16px] text-[#D9F5EC]">
              <span aria-hidden="true" className="h-3 w-3 rounded-[4px]" style={{ background: color }} />
              {label}
            </dt>
            <dd className="text-[clamp(38px,5vw,56px)] font-bold leading-none tracking-[-0.035em]">{number(value)}</dd>
          </div>
        ))}
      </dl>
      <div role="group" aria-label="Відвідування за 7 днів" className="mt-6 flex h-[200px] items-stretch gap-1 sm:gap-2">
        {days.map(({ date, visits, visitors }, i) => (
          <button
            key={date.getTime()}
            type="button"
            aria-pressed={picked === i}
            aria-label={`${date.toLocaleDateString('uk-UA', { weekday: 'long' })}: переглядів ${number(visits)}, унікальних ${number(visitors)}`}
            onClick={() => setPicked(i)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setPicked(i)}
            className={`flex min-w-0 flex-1 flex-col gap-1.5 rounded-[14px] px-1 pb-1.5 pt-2 transition-colors duration-200 sm:px-2 ${
              picked === i ? 'bg-white/[0.14]' : 'hover:bg-white/[0.07]'
            }`}
          >
            <span className="flex min-h-0 w-full flex-1 items-end justify-center gap-[2px]">
              {[
                [visits, 'bg-[#FFD75E]'],
                [visitors, 'bg-[#4FC3A5]'],
              ].map(([value, color]) => (
                <span
                  key={color}
                  className={`w-1/2 max-w-[24px] rounded-t-[4px] ${color}`}
                  style={{ height: `${Math.max(2, (value / tallest) * 100)}%` }}
                />
              ))}
            </span>
            <span className={`text-center text-[15px] ${picked === i ? 'font-bold' : 'text-[#C5F3E4]'}`}>
              {date.toLocaleDateString('uk-UA', { weekday: 'short' })}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Overview() {
  const { open } = useAdmin();
  const { data, failed, load } = useTabData('overview', fetchOverview);
  return (
    <TabState data={data} failed={failed} onRetry={load}>
      {data && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
            {data.main.map(({ tab, ...stat }) => (
              <Stat key={stat.label} {...stat} onClick={tab && (() => open(tab))} />
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <Visits days={data.days} />
            <section className={`${white} flex min-w-0 flex-col p-5 sm:p-7`}>
              <SectionTitle>Що є на сайті</SectionTitle>
              <ul className="grid flex-1 content-around gap-3">
                {data.posts.map(({ icon, label, total, today }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => open('posts')}
                      className="press group flex w-full items-center gap-3.5 rounded-[20px] bg-[#F2FAF7] p-3.5 text-left transition hover:bg-[#DDF7EC]"
                    >
                      <Icon3D name={icon} className="h-12 w-12 shrink-0" />
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block text-[17px] font-bold">{label}</span>
                        <span className="block text-[15px] text-[#48655C]">{todayText(today)}</span>
                      </span>
                      <span className="text-[26px] font-bold tracking-[-0.03em]">{number(total)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <EmployerLetters />
          <JobsCheck />

          <section className={`${white} mt-4 p-5 sm:p-7`}>
            <SectionTitle>Останні дії команди</SectionTitle>
            {data.logs.length ? (
              <ul className="grid gap-1">
                {data.logs.map(({ id, action, created_at: date, admin }) => (
                  <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-[14px] py-2 text-base leading-snug">
                    <span className="min-w-0 flex-[1_1_260px] [overflow-wrap:anywhere]">{action}</span>
                    <span className="text-[15px] text-[#48655C]">
                      {admin?.name || 'Адмін'}, {dayAndTime(date)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[17px] text-[#48655C]">Тут з’являтимуться зміни, які зробила команда.</p>
            )}
          </section>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { tab: 'support', icon: 'help', label: 'Відповісти на звернення' },
              { tab: 'campaigns', icon: 'rocket', label: 'Створити рекламне посилання' },
            ].map(({ tab, icon, label }) => (
              <button
                key={tab}
                type="button"
                onClick={() => open(tab)}
                className={`${white} press group flex min-h-[84px] items-center gap-4 px-5 text-left text-[17px] font-semibold transition hover:bg-[#F2FAF7]`}
              >
                <Icon3D name={icon} className="h-12 w-12" />
                <span className="min-w-0 flex-1">{label}</span>
                <ChevronRight size={21} className="text-emerald-700 transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        </>
      )}
    </TabState>
  );
}

export default Overview;
