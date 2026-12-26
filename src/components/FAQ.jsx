import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Plus } from 'lucide-react';
import Icon3D from './Icon3D';
import RichText from './RichText';
import Robot from './Robot';
import { mainButton } from './profile/ProfileText';
import { Page, SearchField } from './page/parts';
import { FAQ_GROUPS } from '../data/faq';
import { contracts } from '../utils/jobAdvice';
import { askRobik } from '../utils/askRobik';

const softButton =
  'press group inline-flex min-h-[48px] items-center gap-2 rounded-[17px] bg-[#DDF7EC] px-5 text-base font-semibold text-[#065F4F] transition hover:bg-[#C9F0E0]';
const CONTRACT_FILTER = { HPP: 'hpp', DPČ: 'dpc', DPP: 'dpp' };

const simple = (text) => text.toLowerCase().replace(/[’'ʼ]/g, '');
const EMPTY_WORDS = /^(чи|що|як|яка|який|які|не|на|по|за|до|від|про|при|без|для|мене|мені|можна|треба|якщо|и|как|что|мне|можно|если)$/;
// Початок слова без закінчення: «зарплату» знайде «зарплата»
const stem = (word) => (word.length > 5 ? word.slice(0, Math.max(4, word.length - 3)) : word);
const matches = (item, words) => {
  const text = simple(`${item.question} ${item.answer()}`);
  return words.every((word) => text.includes(stem(word)));
};

function Question({ item, open, onToggle, onShowJobs }) {
  const { id, question, answer, link, find } = item;
  return (
    <article id={id} className="scroll-mt-28 rounded-[24px] bg-white shadow-[0_14px_34px_-28px_rgba(4,90,72,0.7)]">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`answer-${id}`}
          onClick={onToggle}
          className="group flex min-h-[68px] w-full items-center justify-between gap-4 rounded-[24px] py-4 pl-5 pr-4 text-left text-lg font-semibold leading-snug transition-colors hover:text-emerald-700 sm:pl-6"
        >
          {question}
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] transition duration-300 ${
              open ? 'rotate-45 bg-emerald-700 text-white' : 'bg-[#EAF7F1] text-emerald-700 group-hover:bg-[#C9F0E0]'
            }`}
          >
            <Plus size={20} strokeWidth={2.3} />
          </span>
        </button>
      </h3>
      <div id={`answer-${id}`} className="fold" data-open={open || undefined}>
        <div>
          <div className="px-5 pb-6 sm:px-6">
            <RichText text={answer()} className="max-w-[66ch] text-[17px] leading-relaxed text-[#1E4A3E]" />
            {(link || find) && (
              <div className="mt-4">
                {link && (
                  <Link to={link.to} className={softButton}>
                    {link.label}
                  </Link>
                )}
                {find && (
                  <button type="button" onClick={() => onShowJobs(find.filters)} className={softButton}>
                    {find.label}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function ContractCard({ name, full, tone, lines, onShow }) {
  return (
    <section className="flex flex-col rounded-[28px] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(4,90,72,0.55)]">
      <h3>
        <span className={`inline-block rounded-[18px] px-4 py-2 text-[30px] font-bold leading-none tracking-[-0.02em] ${tone}`}>
          {name}
        </span>
        <span className="mt-3 block text-[15px] font-normal leading-snug text-[#48655C]">{full}</span>
      </h3>
      <ul className="mb-5 mt-4 grid gap-2.5 text-[17px] leading-snug">
        {lines.map((line) => (
          <li key={line} className="flex gap-2.5">
            <Check size={19} strokeWidth={2.4} className="mt-0.5 shrink-0 text-emerald-700" />
            {line}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onShow} className={`${softButton} mt-auto justify-center`}>
        Вакансії з {name}
      </button>
    </section>
  );
}

function FAQ({ onShowJobs }) {
  const { hash } = useLocation();
  const [opened, setOpened] = useState(() => new Set());
  const [query, setQuery] = useState('');

  // Посилання на одне питання: /faq#unpaid
  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1));
    if (!id) return undefined;
    setQuery('');
    setOpened((list) => new Set(list).add(id));
    const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 80);
    return () => clearTimeout(timer);
  }, [hash]);

  const words = simple(query).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !EMPTY_WORDS.test(word));
  const groups = FAQ_GROUPS.map((group) => ({
    ...group,
    items: words.length ? group.items.filter((item) => matches(item, words)) : group.items,
  })).filter(({ items }) => items.length);
  const found = groups.reduce((sum, { items }) => sum + items.length, 0);

  const toggle = (id) =>
    setOpened((list) => {
      const next = new Set(list);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <Page title="Питання про роботу" text="Договори, зарплата, права й житло в Чехії простими словами." image="ask-big">
      <SearchField
        label="Пошук у питаннях"
        placeholder="Наприклад, відпустка"
        value={query}
        onChange={setQuery}
        className="mt-5"
      />

      {!words.length && (
        <>
          <nav aria-label="Теми" className="scroll-row -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {FAQ_GROUPS.map(({ id, title, icon }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="quick-chip group press"
              >
                <Icon3D name={icon} className="h-[30px] w-[30px]" />
                {title}
              </a>
            ))}
          </nav>
          <section id="contracts" className="scroll-mt-28 pt-9">
            <h2 className="text-[clamp(26px,3.4vw,34px)] font-bold leading-tight tracking-[-0.025em]">
              Три договори, які вам запропонують
            </h2>
            <p className="mb-5 mt-1 max-w-[64ch] text-[17px] leading-relaxed text-[#48655C]">
              Для постійної роботи просіть HPP: там найбільше захисту.
            </p>
            <div className="grid gap-[18px] lg:grid-cols-3">
              {contracts().map((card) => (
                <ContractCard
                  key={card.name}
                  {...card}
                  onShow={() => onShowJobs({ contracts: [CONTRACT_FILTER[card.name]] })}
                />
              ))}
            </div>
          </section>
        </>
      )}

      <p role="status" className="sr-only">
        {words.length ? `Знайдено відповідей: ${found}` : ''}
      </p>

      {groups.map(({ id, title, icon, items }) => (
        <section
          key={id}
          id={id === 'contracts' ? undefined : id}
          className="grid scroll-mt-28 gap-4 pt-9 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8"
        >
          <h2 className="flex items-center gap-3 self-start text-[24px] font-bold leading-tight tracking-[-0.02em] lg:sticky lg:top-28 lg:block">
            <Icon3D name={icon} className="h-12 w-12 lg:mb-2 lg:h-[72px] lg:w-[72px]" />
            {title}
          </h2>
          <div className="grid gap-3">
            {items.map((item) => (
              <Question
                key={item.id}
                item={item}
                open={opened.has(item.id) || (words.length > 0 && found <= 2)}
                onToggle={() => toggle(item.id)}
                onShowJobs={onShowJobs}
              />
            ))}
          </div>
        </section>
      ))}

      <section className="hero-sky relative mt-12 flex flex-col items-center gap-x-8 gap-y-2 overflow-hidden rounded-[28px] px-6 pb-8 pt-4 text-center sm:flex-row sm:rounded-[32px] sm:px-10 sm:py-4 sm:text-left">
        <div className="h-[170px] w-[170px] shrink-0">
          <Robot greet={words.length && !found ? 1 : 0} className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[clamp(26px,3.4vw,34px)] font-bold leading-tight tracking-[-0.025em]">
            {words.length && !found ? 'Тут такої відповіді немає' : 'Не знайшли відповідь?'}
          </h2>
          <p className="mt-1.5 text-[17px] leading-relaxed text-[#1E4A3E]">
            Спитайте Робіка своїми словами. Він знає про договори, права й вакансії.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
            <button type="button" onClick={() => askRobik(query.trim())} className={mainButton}>
              Запитати Робіка
              <ArrowRight size={19} />
            </button>
            <Link
              to="/support"
              className="press inline-flex min-h-[52px] items-center rounded-[18px] bg-white px-6 text-base font-semibold transition hover:bg-[#F2FAF7]"
            >
              Написати нам
            </Link>
          </div>
        </div>
      </section>
    </Page>
  );
}

export default FAQ;
