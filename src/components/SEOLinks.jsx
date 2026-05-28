// src/components/SEOLinks.jsx
import { Link } from 'react-router-dom';
import { PROFESSIONS, CITIES, FILTERS } from '../utils/seoFilters';

function SEOLinks({ type = 'all', className = '' }) {
  const renderProfessionLinks = () => {
    return (
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          Вакансії за професіями
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROFESSIONS).map(([slug, prof]) => (
            <Link
              key={slug}
              to={`/jobs/${slug}`}
              className="px-3 py-1.5 text-sm bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-full transition border border-slate-200"
            >
              {prof.name}
            </Link>
          ))}
        </div>
      </div>
    );
  };

  const renderCityLinks = () => {
    return (
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          Вакансії за містами
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CITIES).map(([slug, city]) => (
            <Link
              key={slug}
              to={`/city/${slug}`}
              className="px-3 py-1.5 text-sm bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-full transition border border-slate-200"
            >
              {city.name}
            </Link>
          ))}
        </div>
      </div>
    );
  };

  const renderFilterLinks = () => {
    return (
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          Популярні фільтри
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(FILTERS).map(([slug, filter]) => (
            <Link
              key={slug}
              to={`/jobs/${slug}`}
              className="px-3 py-1.5 text-sm bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-full transition border border-slate-200"
            >
              {filter.name}
            </Link>
          ))}
        </div>
      </div>
    );
  };

  const renderCityProfessionLinks = () => {
    // Показуємо топ-3 професії для топ-3 міст
    const topCities = Object.entries(CITIES).slice(0, 5);
    const topProfessions = Object.entries(PROFESSIONS).slice(0, 5);

    return (
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          Популярні комбінації
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {topCities.map(([citySlug, city]) =>
            topProfessions.map(([profSlug, prof]) => (
              <Link
                key={`${citySlug}-${profSlug}`}
                to={`/jobs/${profSlug}/${citySlug}`}
                className="px-3 py-1.5 text-xs bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg transition border border-slate-200 text-center"
              >
                {prof.name} в {city.name}
              </Link>
            )),
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`seo-links-container ${className}`}>
      {(type === 'all' || type === 'professions') && renderProfessionLinks()}
      {(type === 'all' || type === 'cities') && renderCityLinks()}
      {(type === 'all' || type === 'filters') && renderFilterLinks()}
      {(type === 'all' || type === 'combinations') &&
        renderCityProfessionLinks()}
    </div>
  );
}

export default SEOLinks;
