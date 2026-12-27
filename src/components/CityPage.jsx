// src/components/CityPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { JOB_FIELDS } from '../utils/jobFields';
import { plural } from '../utils/plural';
import JobCard from './JobCard';
import SEO from './SEO';
import NotFound from './NotFound';
import PageText from './PageText';
import { useListingText } from '../utils/useListingText';
import {
  CITIES,
  PROFESSIONS,
  FILTERS,
  cityMeta,
  applyListingQuery,
  listingPath,
} from '../seo/config';

const chip =
  'rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-[15px] text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

function CityPage() {
  const { citySlug } = useParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const city = CITIES[citySlug];
  const text = useListingText({ city: city ? citySlug : null });

  useEffect(() => {
    if (!city) return undefined;
    let isMounted = true;

    const fetchCityJobs = async () => {
      setLoading(true);
      try {
        const { data, error, count } = await applyListingQuery(
          supabase.from('jobs').select(JOB_FIELDS, { count: 'exact' }),
          { city: citySlug },
        )
          .order('is_vip', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50);

        if (!error && data && isMounted) {
          setJobs(data);
          setTotalCount(count || 0);
        }
      } catch (error) {
        console.error('Error fetching city jobs:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCityJobs();
    return () => {
      isMounted = false;
    };
  }, [citySlug, city]);

  if (!city) return <NotFound />;

  const meta = cityMeta(citySlug, loading ? 0 : totalCount);
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Головна', item: 'https://robota-cz.cz/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: `Робота в ${city.nameLoc}`,
        item: `https://robota-cz.cz/city/${citySlug}`,
      },
    ],
  };

  return (
    <>
      <SEO
        title={meta.title}
        description={meta.description}
        path={`/city/${citySlug}`}
        noindex={!loading && totalCount === 0}
        jsonLd={breadcrumbs}
      />

      <main className="under-header min-h-screen bg-[linear-gradient(180deg,#BDF3E0_0,#F2FAF7_420px)] px-3 pb-12 pt-24 sm:px-6 sm:pt-28">
        <div className="mx-auto max-w-[1184px]">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-bold text-slate-500 transition hover:-translate-x-1 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Назад
          </button>

          <div className="px-1">
            <div className="mb-6">
              <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[40px]">
                {meta.h1}
              </h1>
              <p className="mt-3 max-w-3xl text-[17px] leading-normal text-[#1E4A3E]">
                {city.name} ({city.nameCs}): {city.desc}.{' '}
                {loading
                  ? 'Завантаження вакансій…'
                  : `${totalCount} ${plural(totalCount, 'актуальна вакансія', 'актуальні вакансії', 'актуальних вакансій')} для українців, з житлом і без нього, напряму й через агентства.`}
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-slate-500">
                  Наразі немає активних вакансій в {city.nameLoc}.{' '}
                  <Link to="/" className="font-bold text-emerald-700 underline">
                    Переглянути всі вакансії
                  </Link>
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}

            {!loading && <PageText text={text} className="mt-12" />}

            <nav aria-label="Категорії в місті" className="mt-8 space-y-6 border-t border-slate-100 pt-6">
              <div>
                <h2 className="mb-3 text-sm font-bold text-slate-700">
                  Робота в {city.nameLoc} за професіями
                </h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(PROFESSIONS).map(([slug, p]) => (
                    <Link key={slug} to={listingPath({ profession: slug, city: citySlug })} className={chip}>
                      {p.name} в {city.nameLoc}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="mb-3 text-sm font-bold text-slate-700">
                  Робота в {city.nameLoc} за умовами
                </h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(FILTERS).map(([slug, f]) => (
                    <Link key={slug} to={listingPath({ filter: slug, city: citySlug })} className={chip}>
                      {f.title} в {city.nameLoc}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="mb-3 text-sm font-bold text-slate-700">Інші міста</h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(CITIES)
                    .filter(([slug]) => slug !== citySlug)
                    .map(([slug, c]) => (
                      <Link key={slug} to={`/city/${slug}`} className={chip}>
                        Робота в {c.nameLoc}
                      </Link>
                    ))}
                </div>
              </div>
            </nav>
          </div>
        </div>
      </main>
    </>
  );
}

export default CityPage;
