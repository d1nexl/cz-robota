// src/components/JobsListingPage.jsx
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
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
  PROFESSIONS,
  CITIES,
  FILTERS,
  parseListingParams,
  listingPath,
  listingMeta,
  applyListingQuery,
  shouldIndexListing,
  LEGACY_REDIRECTS,
} from '../seo/config';

const chip =
  'rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-[15px] text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

function RelatedLinks({ sel }) {
  const groups = [];

  if (sel.profession && !sel.city) {
    groups.push({
      title: `${PROFESSIONS[sel.profession].name} — по містах`,
      links: Object.entries(CITIES).map(([slug, c]) => ({
        to: listingPath({ profession: sel.profession, city: slug }),
        label: `${PROFESSIONS[sel.profession].name} в ${c.nameLoc}`,
      })),
    });
  }
  if (sel.filter && !sel.city && !sel.profession) {
    groups.push({
      title: `${FILTERS[sel.filter].title} — по містах`,
      links: Object.entries(CITIES).map(([slug, c]) => ({
        to: listingPath({ filter: sel.filter, city: slug }),
        label: `${FILTERS[sel.filter].title} в ${c.nameLoc}`,
      })),
    });
  }
  if (sel.profession && sel.city && !sel.filter) {
    groups.push({
      title: 'Уточнити умови',
      links: Object.entries(FILTERS).map(([slug, f]) => ({
        to: listingPath({ profession: sel.profession, city: sel.city, filter: slug }),
        label: `${PROFESSIONS[sel.profession].name} ${f.name}`,
      })),
    });
  }
  if (sel.city) {
    groups.push({
      title: `Інші професії в ${CITIES[sel.city].nameLoc}`,
      links: Object.entries(PROFESSIONS)
        .filter(([slug]) => slug !== sel.profession)
        .map(([slug, p]) => ({
          to: listingPath({ profession: slug, city: sel.city }),
          label: `${p.name} в ${CITIES[sel.city].nameLoc}`,
        })),
    });
  }
  groups.push({
    title: 'Популярні категорії',
    links: [
      ...Object.entries(PROFESSIONS).map(([slug, p]) => ({ to: `/jobs/${slug}`, label: p.name })),
      ...Object.entries(FILTERS).map(([slug, f]) => ({ to: `/jobs/${slug}`, label: f.title })),
    ],
  });

  return (
    <nav aria-label="Схожі сторінки" className="mt-8 space-y-6 border-t border-slate-100 pt-6">
      {groups.map((g) => (
        <div key={g.title}>
          <h2 className="mb-3 text-sm font-bold text-slate-700">{g.title}</h2>
          <div className="flex flex-wrap gap-2">
            {g.links.map((l) => (
              <Link key={l.to} to={l.to} className={chip}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function JobsListingPage() {
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const sel = useMemo(
    () => parseListingParams(params.profession, params.city, params.filter),
    [params.profession, params.city, params.filter],
  );

  const text = useListingText(sel);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!sel.valid) return undefined;
    let isMounted = true;

    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const query = applyListingQuery(
          supabase.from('jobs').select(JOB_FIELDS, { count: 'exact' }),
          sel,
        );
        // На сторінках «для жінок» і «для чоловіків» спершу саме такі вакансії, потім «для всіх»
        const { data, error: dbError, count } = await query
          .order('is_vip', { ascending: false })
          .order(FILTERS[sel.filter]?.field === 'gender_audience' ? 'gender_audience' : 'created_at', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50);

        if (dbError) throw dbError;
        if (isMounted) {
          setJobs(data || []);
          setTotalCount(count || 0);
        }
      } catch (err) {
        console.error('JobsListingPage error:', err);
        if (isMounted) {
          setError(err.message);
          setJobs([]);
          setTotalCount(0);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchJobs();
    return () => {
      isMounted = false;
    };
  }, [sel]);

  if (LEGACY_REDIRECTS[location.pathname]) {
    return <Navigate to={LEGACY_REDIRECTS[location.pathname]} replace />;
  }
  if (!sel.valid) return <NotFound />;

  const path = listingPath(sel);
  const meta = listingMeta(sel, loading ? 0 : totalCount);
  const indexable = loading || shouldIndexListing(sel, totalCount);

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Головна', item: 'https://robota-cz.cz/' },
      { '@type': 'ListItem', position: 2, name: meta.h1, item: `https://robota-cz.cz${path}` },
    ],
  };

  return (
    <>
      <SEO
        title={meta.title}
        description={meta.description}
        path={path}
        noindex={!indexable}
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

              <p className="mt-3 text-[17px] text-[#1E4A3E]">
                {loading
                  ? 'Завантаження вакансій…'
                  : `${totalCount} ${plural(totalCount, 'актуальна вакансія', 'актуальні вакансії', 'актуальних вакансій')} для українців в Чехії`}
              </p>
            </div>

            {error ? (
              <div className="py-12 text-center">
                <p className="text-red-500">Помилка завантаження: {error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-4 rounded-lg bg-emerald-500 px-4 py-2 text-white"
                >
                  Спробувати знову
                </button>
              </div>
            ) : loading ? (
              <div className="flex justify-center py-12">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-slate-500">
                  Наразі немає активних вакансій за цим запитом. Перегляньте
                  схожі категорії нижче або{' '}
                  <Link to="/" className="font-bold text-emerald-700 underline">
                    усі вакансії
                  </Link>
                  .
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

            <RelatedLinks sel={sel} />
          </div>
        </div>
      </main>
    </>
  );
}

export default JobsListingPage;
