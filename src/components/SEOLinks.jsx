// src/components/SEOLinks.jsx
// Блок внутрішніх посилань для пошукових систем і людей:
// міста, професії, умови та популярні комбінації.
import { Link } from 'react-router-dom';
import { PROFESSIONS, CITIES, FILTERS, listingPath } from '../seo/config';
import { POPULAR } from '../seo/texts';
import { ADD_JOB_PATH } from '../data/addJob';

const chip =
  'rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

const TOP_CITIES = ['praha', 'brno', 'plzen', 'mlada', 'liberec', 'ostrava'];
const TOP_PROFESSIONS = ['sklad', 'zavod', 'budivnytstvo', 'kuhnia'];

function Group({ title, children }) {
  return (
    <div>
      <h2 className="mb-3 text-base font-black tracking-tight text-slate-900">{title}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function SEOLinks({ className = '' }) {
  return (
    <nav
      aria-label="Пошук роботи за категоріями"
      className={`mx-auto w-full max-w-7xl space-y-6 px-4 py-8 ${className}`}
    >
      <Group title="Робота по містах Чехії">
        {Object.entries(CITIES).map(([slug, c]) => (
          <Link key={slug} to={`/city/${slug}`} className={chip}>
            Робота в {c.nameLoc}
          </Link>
        ))}
      </Group>

      <Group title="Вакансії за професіями">
        {Object.entries(PROFESSIONS).map(([slug, p]) => (
          <Link key={slug} to={`/jobs/${slug}`} className={chip}>
            Робота {p.nameIn}
          </Link>
        ))}
      </Group>

      <Group title="Робота за умовами">
        {Object.entries(FILTERS).map(([slug, f]) => (
          <Link key={slug} to={`/jobs/${slug}`} className={chip}>
            {f.title}
          </Link>
        ))}
      </Group>

      <Group title="Популярні пошуки">
        {POPULAR.map(({ to, label }) => (
          <Link key={to} to={to} className={chip}>
            {label}
          </Link>
        ))}
        {TOP_CITIES.flatMap((citySlug) =>
          TOP_PROFESSIONS.map((profSlug) => (
            <Link
              key={`${profSlug}-${citySlug}`}
              to={listingPath({ profession: profSlug, city: citySlug })}
              className={chip}
            >
              {PROFESSIONS[profSlug].name} в {CITIES[citySlug].nameLoc}
            </Link>
          )),
        )}
      </Group>

      <Group title="Корисне">
        <Link to={ADD_JOB_PATH} className={chip}>Дати вакансію безкоштовно</Link>
        <Link to="/insights" className={chip}>Зарплати та ринок праці в Чехії</Link>
        <Link to="/faq" className={chip}>Часті питання</Link>
        <Link to="/rules" className={chip}>Правила розміщення</Link>
        <Link to="/support" className={chip}>Підтримка</Link>
      </Group>
    </nav>
  );
}

export default SEOLinks;
