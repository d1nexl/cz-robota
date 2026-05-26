// src/components/CityPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { MapPin, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import JobCard from './JobCard';

const CITY_NAMES = {
  praha: {
    name: 'Прага',
    nameCs: 'Praha',
    description: 'столиця Чехії з найбільшою кількістю вакансій для українців',
  },
  brno: {
    name: 'Брно',
    nameCs: 'Brno',
    description: 'друге найбільше місто Чехії, великий промисловий центр',
  },
  plzen: {
    name: 'Плзень',
    nameCs: 'Plzeň',
    description: 'центр пивоваріння та машинобудування',
  },
  ostrava: {
    name: 'Острава',
    nameCs: 'Ostrava',
    description: 'індустріальне серце Чехії',
  },
  liberec: {
    name: 'Ліберець',
    nameCs: 'Liberec',
    description: 'текстильний та машинобудівний центр',
  },
  hradec: {
    name: 'Градець-Кралове',
    nameCs: 'Hradec Králové',
    description: 'освітній та логістичний центр',
  },
  olomouc: {
    name: 'Оломоуц',
    nameCs: 'Olomouc',
    description: 'історичне місто з розвиненою економікою',
  },
  ceske: {
    name: 'Чеське Будейовіце',
    nameCs: 'České Budějovice',
    description: 'пивний та промисловий центр півдня Чехії',
  },
  mlada: {
    name: 'Млада Болеслав',
    nameCs: 'Mladá Boleslav',
    description: 'автомобільна столиця (Škoda Auto)',
  },
};

const CITY_SLUGS = [
  'praha',
  'brno',
  'plzen',
  'ostrava',
  'liberec',
  'hradec',
  'olomouc',
  'ceske',
  'mlada',
];

function CityPage() {
  const { citySlug } = useParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const cityInfo = CITY_NAMES[citySlug];
  const isValidCity = CITY_SLUGS.includes(citySlug);

  // Перевірка валідності міста
  useEffect(() => {
    if (!isValidCity) {
      navigate('/', { replace: true });
    }
  }, [isValidCity, navigate]);

  // Завантаження вакансій
  useEffect(() => {
    if (!isValidCity || !cityInfo) return;

    const fetchCityJobs = async () => {
      setLoading(true);
      try {
        const { data, error, count } = await supabase
          .from('jobs')
          .select('*', { count: 'exact' })
          .or(
            `normalized_city.ilike.%${cityInfo.nameCs}%,city.ilike.%${cityInfo.name}%`,
          )
          .order('is_vip', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50);

        if (!error && data) {
          setJobs(data);
          setTotalCount(count || 0);
        }
      } catch (error) {
        console.error('Error fetching city jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCityJobs();
  }, [citySlug, cityInfo, isValidCity]);

  // Якщо місто невалідне — нічого не рендеримо (редирект)
  if (!isValidCity || !cityInfo) {
    return null;
  }

  // Формуємо заголовок без undefined
  const pageTitle = `Робота в ${cityInfo.name} — ${totalCount}+ вакансій для українців | Robota-CZ`;
  const pageDescription = `Актуальна робота в ${cityInfo.name} (${cityInfo.nameCs}) для українців. ${totalCount}+ вакансій: склади, заводи, будівництво, логістика. З житлом та без. Офіційне працевлаштування.`;

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <link rel="canonical" href={`https://robota-cz.cz/city/${citySlug}`} />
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
                  <MapPin size={12} />
                  Вакансії в регіоні
                </div>
                <h1 className="text-3xl font-black tracking-[-0.04em] text-slate-950 sm:text-4xl">
                  Робота в {cityInfo.name}
                </h1>
                <p className="mt-2 text-slate-500">
                  {cityInfo.description} — {totalCount} актуальних вакансій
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
                  Наразі немає активних вакансій в {cityInfo.name}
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

export default CityPage;
