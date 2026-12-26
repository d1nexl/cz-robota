import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon3D from './Icon3D';
import { Links } from './RichText';
import { mainButton } from './profile/ProfileText';
import { Page } from './page/parts';
import { LEGAL } from '../data/legal';
import { SUPPORT_EMAIL, useSiteSettings } from '../utils/siteSettings';

const PAGES = [
  { id: 'rules', label: 'Правила', icon: 'rules' },
  { id: 'terms', label: 'Умови', icon: 'doc' },
  { id: 'privacy', label: 'Конфіденційність', icon: 'lock' },
  { id: 'cookies', label: 'Cookies', icon: 'cookie' },
];

// Який розділ зараз читають: підсвічуємо його у змісті
function useReading(count) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const update = () => {
      const top = Array.from({ length: count }, (_, i) => document.getElementById(`part-${i}`)?.getBoundingClientRect().top);
      const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setAt(bottom ? count - 1 : Math.max(0, top.filter((y) => y < 180).length - 1));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [count]);
  return at;
}

function LegalPages({ page, onAddPost }) {
  const { title, subtitle, image, summary, summaryIcons, updated, sections } = LEGAL[page] || LEGAL.terms;
  const reading = useReading(sections.length);
  const { email } = useSiteSettings();

  return (
    <Page title={title} text={subtitle} image={image}>
      <nav
        aria-label="Документи сайту"
        className="scroll-row -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {PAGES.map(({ id, label, icon }) => (
          <Link key={id} to={`/${id}`} aria-current={id === page ? 'page' : undefined} className="quick-chip group press">
            <Icon3D name={icon} className="h-[30px] w-[30px]" />
            {label}
          </Link>
        ))}
      </nav>

      <h2 className="mb-4 mt-9 text-[clamp(26px,3.4vw,34px)] font-bold leading-tight tracking-[-0.025em]">Найважливіше</h2>
      <ul className="grid gap-3 sm:gap-[18px] md:grid-cols-3">
        {summary.map((text, i) => (
          <li
            key={text}
            className="flex items-center gap-4 rounded-[26px] bg-[#DDF7EC] p-5 text-[17px] font-semibold leading-snug md:flex-col md:items-start md:p-6"
          >
            <Icon3D name={summaryIcons[i]} className="h-14 w-14 shrink-0 md:h-[72px] md:w-[72px]" />
            {text}
          </li>
        ))}
      </ul>

      <div className="mt-9 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Зміст" className="hidden self-start lg:sticky lg:top-28 lg:block">
          {sections.map((section, i) => (
            <a
              key={section.title}
              href={`#part-${i}`}
              aria-current={reading === i ? 'true' : undefined}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(`part-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="toc-link"
            >
              {section.title}
            </a>
          ))}
        </nav>

        <div className="rounded-[28px] bg-white px-5 py-7 shadow-[0_24px_50px_-34px_rgba(4,90,72,0.55)] sm:rounded-[32px] sm:px-10 sm:py-10">
          {sections.map((section, i) => (
            <section key={section.title} id={`part-${i}`} className="scroll-mt-28 [&+section]:mt-10">
              <h2 className="flex items-center gap-3 text-[22px] font-bold leading-tight tracking-[-0.015em] sm:text-[26px]">
                <Icon3D name={section.icon} className="h-11 w-11 shrink-0" />
                {section.title}
              </h2>
              <ul className="mt-3 grid gap-2.5 text-[17px] leading-relaxed text-[#1E4A3E] sm:pl-14">
                {section.items.map((item) => (
                  <li key={item} className="legal-item max-w-[68ch]">
                    <Links text={item.replace(SUPPORT_EMAIL, email)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="mt-10 text-[15px] text-[#48655C] sm:pl-14">Оновлено {updated}.</p>
        </div>
      </div>

      <section className="account-head mt-[18px] flex flex-wrap items-center justify-between gap-5 rounded-[28px] p-6 sm:rounded-[32px] sm:p-8">
        <div>
          <h2 className="text-[24px] font-bold leading-tight tracking-[-0.02em]">
            {page === 'rules' ? 'Усе зрозуміло?' : 'Щось незрозуміло?'}
          </h2>
          <p className="mt-1 text-[17px] text-[#1E4A3E]">
            <Links text={`Питання пишіть на ${email}`} />
          </p>
        </div>
        {page === 'rules' ? (
          <button type="button" onClick={onAddPost} className={mainButton}>
            Дати оголошення
          </button>
        ) : (
          <Link to="/support" className={mainButton}>
            Написати нам
          </Link>
        )}
      </section>
    </Page>
  );
}

export default LegalPages;
