// src/components/CategoryPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Briefcase, Home, Users, Building2, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import JobCard from './JobCard';

const CATEGORIES = {
  sklady: {
    name: 'Склади',
    icon: Building2,
    filter: { industry: 'sklad' },
    description:
      'Комплектувальники, водії навантажувачів, приймальники, сортувальники',
  },
  zavody: {
    name: 'Заводи',
    icon: Briefcase,
    filter: { industry: 'zavod' },
    description: 'Оператори ліній, різноробочі, виробництво, фасувальники',
  },
  budivnytstvo: {
    name: 'Будівництво',
    icon: Building2,
    filter: { industry: 'budivn' },
    description: 'Різноробочі, арматурники, бетонники, оздоблювальники',
  },
  dlya_par: {
    name: 'Для пар',
    icon: Users,
    filter: { couples: true },
    description: 'Вакансії, які підходять для сімейних пар',
  },
  z_zhytlom: {
    name: 'З житлом',
    icon: Home,
    filter: { housing: 'provide' },
    description: 'Вакансії з наданням житла або компенсацією',
  },
};

function CategoryPage() {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const category = CATEGORIES[categorySlug];
  const isValidCategory = !!category;

  useEffect(() => {
    if (!isValidCategory) {
      navigate('/', { replace: true });
      return;
    }

    const fetchCategoryJobs = async () => {
      setLoading(true);
      try {
        let query = supabase.from('jobs').select('*', { count: 'exact' });

        if (category.filter.industry) {
          query = query.eq('industry', category.filter.industry);
        }
        if (category.filter.couples !== undefined) {
          query = query.eq('couples', category.filter.couples);
        }
        if (category.filter.housing) {
          query = query.eq('housing', category.filter.housing);
        }

        const { data, error, count } = await query
          .order('is_vip', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50);

        if (!error && data) {
          setJobs(data);
          setTotalCount(count || 0);
        }
      } catch (error) {
        console.error('Error fetching category jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategoryJobs();
  }, [categorySlug, category, isValidCategory, navigate]);

  // Якщо категорія невалідна або ще завантажується
  if (!isValidCategory || !category) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
      </div>
    );
  }

  const Icon = category.icon;

  return (
    <>
      <Helmet>
        <title>{`${category.name} в Чехії — ${totalCount}+ вакансій для українців | Robota-CZ`}</title>
        <meta
          name="description"
          content={`Актуальні вакансії: ${category.name} в Чехії. ${category.description}. ${totalCount}+ пропозицій з офіційним працевлаштуванням.`}
        />
        <link
          rel="canonical"
          href={`https://robota-cz.cz/category/${categorySlug}`}
        />
      </Helmet>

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
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase text-emerald-600">
                  <Icon size={12} />
                  Категорія вакансій
                </div>
                <h1 className="text-3xl font-black tracking-[-0.04em] text-slate-950 sm:text-4xl">
                  {category.name} в Чехії
                </h1>
                <p className="mt-2 text-slate-500">
                  {category.description} — {totalCount} актуальних вакансій
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-slate-500">
                  Наразі немає активних вакансій в категорії "{category.name}"
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

export default CategoryPage;
