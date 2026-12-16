// src/components/JobsListingPage.jsx
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { Briefcase, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import JobCard from './JobCard';
import SEO from './SEO';
import NotFound from './NotFound';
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
  'rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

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
          supabase.from('jobs').select('*', { count: 'exact' }),
          sel,
        );
        const { data, error: dbError, count } = await query
          .order('is_vip', { ascending: false })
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

      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.06),transparent_28%)] px-2 pb-12 pt-24 sm:px-4 sm:pt-28">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-bold text-slate-500 transition hover:-translate-x-1 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Назад
          </button>

          <div className="rounded-[28px] border border-slate-200/80 bg-white/90 p-6 shadow-[0_20px_50px_rgba(15,23,42,0.08)] backdrop-blur-sm">
            <div className="mb-6">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase text-emerald-600">
                <Briefcase size={12} />
                {sel.filter
                  ? 'Робота з умовами'
                  : sel.city
                    ? 'Вакансії в регіоні'
                    : 'Категорія вакансій'}
              </div>

              <h1 className="text-2xl font-black tracking-[-0.04em] text-slate-950 sm:text-4xl">
                {meta.h1}
              </h1>

              <p className="mt-2 text-slate-500">
                {loading
                  ? 'Завантаження вакансій…'
                  : `${totalCount} актуальних вакансій для українців в Чехії`}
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
              <div className="flex flex-col gap-4">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}

            <RelatedLinks sel={sel} />
          </div>
        </div>
      </main>
    </>
  );
}

export default JobsListingPage;
