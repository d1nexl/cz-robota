// src/components/JobsListingPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Briefcase, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import JobCard from './JobCard';

// ========== ПРОФЕСІЇ ==========
const PROFESSIONS = {
  sklad: {
    name: 'Склад',
    filter: { industry: 'sklad' },
    desc: 'Комплектувальники, водії навантажувачів, приймальники',
  },
  zavod: {
    name: 'Завод',
    filter: { industry: 'zavod' },
    desc: 'Оператори ліній, різноробочі, виробництво',
  },
  budivnytstvo: {
    name: 'Будівництво',
    filter: { industry: 'budivn' },
    desc: 'Різноробочі, арматурники, бетонники',
  },
  logistika: {
    name: 'Логістика',
    filter: { industry: 'logist' },
    desc: 'Водії, комірники, логісти',
  },
  virobnictvo: {
    name: 'Виробництво',
    filter: { industry: 'vyrob' },
    desc: 'Оператори верстатів, виробництво',
  },
  prybylnyky: {
    name: 'Прибиральники',
    filter: { industry: 'pryb' },
    desc: 'Прибирання, клінінг',
  },
  kuhnia: {
    name: 'Кухня',
    filter: { industry: 'kuhnia' },
    desc: 'Кухарі, помічники, пекарі',
  },
  vodiy: {
    name: 'Водії',
    filter: { industry: 'vodiy' },
    desc: 'Водії, курʼєри',
  },
  office: {
    name: 'Офіс',
    filter: { industry: 'office' },
    desc: 'Адміністративна робота',
  },
};

// ========== МІСТА ==========
const CITIES = {
  praha: { name: 'Прага', nameCs: 'Praha' },
  brno: { name: 'Брно', nameCs: 'Brno' },
  plzen: { name: 'Плзень', nameCs: 'Plzeň' },
  ostrava: { name: 'Острава', nameCs: 'Ostrava' },
  liberec: { name: 'Ліберець', nameCs: 'Liberec' },
  hradec: { name: 'Градець-Кралове', nameCs: 'Hradec Králové' },
  olomouc: { name: 'Оломоуц', nameCs: 'Olomouc' },
  ceske: { name: 'Чеське Будейовіце', nameCs: 'České Budějovice' },
  mlada: { name: 'Млада Болеслав', nameCs: 'Mladá Boleslav' },
  pardubice: { name: 'Пардубиці', nameCs: 'Pardubice' },
  usti: { name: 'Усті-над-Лабем', nameCs: 'Ústí nad Labem' },
};

// ========== ФІЛЬТРИ ==========
const FILTERS = {
  ubytovani: {
    name: 'з житлом',
    filter: { housing: 'provide' },
    desc: 'Вакансії з наданням житла',
  },
  'z-zhytlom': {
    name: 'з житлом',
    filter: { housing: 'provide' },
    desc: 'Вакансії з наданням житла',
  },
  'bez-znalosti-ceskogo': {
    name: 'без чеської',
    filter: { language: 'bez' },
    desc: 'Чеська мова не потрібна',
  },
  'bazova-ceska': {
    name: 'базова чеська',
    filter: { language: 'bazova' },
    desc: 'Достатньо базового знання чеської',
  },
  'dlya-par': {
    name: 'для пар',
    filter: { couples: true },
    desc: 'Вакансії для сімейних пар',
  },
  'dlya-cholovikiv': {
    name: 'для чоловіків',
    filter: { gender_audience: 'male' },
    desc: 'Вакансії тільки для чоловіків',
  },
  'dlya-zhinok': {
    name: 'для жінок',
    filter: { gender_audience: 'female' },
    desc: 'Вакансії тільки для жінок',
  },
  'oficiyne-pracevlashtuvannya': {
    name: 'офіційне працевлаштування',
    filter: { contract_type: 'hpp' },
    desc: 'Офіційне працевлаштування HPP',
  },
  'bez-dosvidu': {
    name: 'без досвіду',
    filter: { experience: 'no' },
    desc: 'Досвід роботи не потрібен',
  },
  'ye-avansy': {
    name: 'є аванси',
    filter: { advances: true },
    desc: 'Можливість отримувати аванси',
  },
  medstrahovka: {
    name: 'медстраховка',
    filter: { medical_insurance: true },
    desc: 'Медичне страхування оплачується',
  },
  'vip-vakansiyi': {
    name: 'VIP вакансії',
    filter: { is_vip: true },
    desc: 'Пріоритетні вакансії',
  },
};

function JobsListingPage() {
  const params = useParams();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState(null);

  // Отримуємо параметри
  const profession = params.profession;
  const city = params.city;
  const filterParam = params.filter;

  console.log('🔍 PARAMS:', { profession, city, filterParam });
  console.log('📍 PATH:', window.location.pathname);

  // ========== КЛЮЧОВИЙ FIX: ВИЗНАЧАЄМО АКТИВНИЙ ФІЛЬТР З БУДЬ-ЯКОГО ПАРАМЕТРА ==========
  // Фільтр може бути в profession (для /jobs/ubytovani) або в filter (для /jobs/sklad/praha/ubytovani)
  let activeFilter = null;
  let activeProfession = null;
  let activeCity = null;

  // 1. СПОЧАТКУ ПЕРЕВІРЯЄМО, ЧИ ЦЕ ФІЛЬТР (з будь-якого параметра)
  if (profession && FILTERS[profession]) {
    activeFilter = FILTERS[profession];
    console.log('🎯 ФІЛЬТР (з profession):', profession);
  } else if (filterParam && FILTERS[filterParam]) {
    activeFilter = FILTERS[filterParam];
    console.log('🎯 ФІЛЬТР (з filter):', filterParam);
  }
  // 2. ЯКЩО НЕ ФІЛЬТР — ПЕРЕВІРЯЄМО ПРОФЕСІЮ
  else if (profession && PROFESSIONS[profession]) {
    activeProfession = PROFESSIONS[profession];
    console.log('🎯 ПРОФЕСІЯ:', profession);
  }

  // 3. ПЕРЕВІРЯЄМО МІСТО
  if (city && CITIES[city]) {
    activeCity = CITIES[city];
    console.log('🎯 МІСТО:', city);
  }

  // Перевірка валідності
  useEffect(() => {
    // Якщо profession задано, але він не є ні професією, ні фільтром
    if (profession && !PROFESSIONS[profession] && !FILTERS[profession]) {
      console.log('❌ Невідомий параметр, редирект:', profession);
      navigate('/', { replace: true });
      return;
    }
    if (city && !CITIES[city]) {
      console.log('❌ Невідоме місто, редирект:', city);
      navigate('/', { replace: true });
      return;
    }
    if (filterParam && !FILTERS[filterParam]) {
      console.log('❌ Невідомий фільтр, редирект:', filterParam);
      navigate('/', { replace: true });
    }
  }, [profession, city, filterParam, navigate]);

  // Завантаження вакансій
  useEffect(() => {
    let isMounted = true;

    const fetchJobs = async () => {
      if (!isMounted) return;

      setLoading(true);
      setError(null);

      try {
        let query = supabase.from('jobs').select('*', { count: 'exact' });

        // ========== ЗАСТОСОВУЄМО ФІЛЬТРИ ==========

        // Фільтр за housing (з активного фільтра)
        if (activeFilter?.filter?.housing !== undefined) {
          query = query.eq('housing', activeFilter.filter.housing);
          console.log(
            '🔍 Застосовано фільтр housing:',
            activeFilter.filter.housing,
          );
        }

        // Фільтр за language
        if (activeFilter?.filter?.language) {
          query = query.eq('language', activeFilter.filter.language);
          console.log(
            '🔍 Застосовано фільтр language:',
            activeFilter.filter.language,
          );
        }

        // Фільтр за couples
        if (activeFilter?.filter?.couples !== undefined) {
          query = query.eq('couples', activeFilter.filter.couples);
          console.log(
            '🔍 Застосовано фільтр couples:',
            activeFilter.filter.couples,
          );
        }

        // Фільтр за gender_audience
        if (activeFilter?.filter?.gender_audience) {
          query = query.eq(
            'gender_audience',
            activeFilter.filter.gender_audience,
          );
          console.log(
            '🔍 Застосовано фільтр gender_audience:',
            activeFilter.filter.gender_audience,
          );
        }

        // Фільтр за contract_type
        if (activeFilter?.filter?.contract_type) {
          query = query.eq('contract_type', activeFilter.filter.contract_type);
          console.log(
            '🔍 Застосовано фільтр contract_type:',
            activeFilter.filter.contract_type,
          );
        }

        // Фільтр за experience
        if (activeFilter?.filter?.experience) {
          query = query.eq('experience', activeFilter.filter.experience);
          console.log(
            '🔍 Застосовано фільтр experience:',
            activeFilter.filter.experience,
          );
        }

        // Фільтр за advances
        if (activeFilter?.filter?.advances !== undefined) {
          query = query.eq('advances', activeFilter.filter.advances);
          console.log(
            '🔍 Застосовано фільтр advances:',
            activeFilter.filter.advances,
          );
        }

        // Фільтр за medical_insurance
        if (activeFilter?.filter?.medical_insurance !== undefined) {
          query = query.eq(
            'medical_insurance',
            activeFilter.filter.medical_insurance,
          );
          console.log(
            '🔍 Застосовано фільтр medical_insurance:',
            activeFilter.filter.medical_insurance,
          );
        }

        // Фільтр за is_vip
        if (activeFilter?.filter?.is_vip !== undefined) {
          query = query.eq('is_vip', activeFilter.filter.is_vip);
          console.log(
            '🔍 Застосовано фільтр is_vip:',
            activeFilter.filter.is_vip,
          );
        }

        // Фільтр за професією (industry)
        if (activeProfession?.filter?.industry) {
          query = query.eq('industry', activeProfession.filter.industry);
          console.log(
            '🔍 Застосовано фільтр професії:',
            activeProfession.filter.industry,
          );
        }

        // Фільтр за містом
        if (activeCity?.name) {
          query = query.ilike('city', `%${activeCity.name}%`);
          console.log('🔍 Застосовано фільтр міста:', activeCity.name);
        }

        const {
          data,
          error: dbError,
          count,
        } = await query
          .order('is_vip', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50);

        if (dbError) throw dbError;

        if (isMounted) {
          setJobs(data || []);
          setTotalCount(count || 0);
          console.log(`✅ JobsListingPage: loaded ${data?.length || 0} jobs`);
          console.log(
            '📊 Applied filter:',
            activeFilter?.name ||
              activeProfession?.name ||
              activeCity?.name ||
              'none',
          );
        }
      } catch (err) {
        console.error('❌ JobsListingPage error:', err);
        if (isMounted) {
          setError(err.message);
          setJobs([]);
          setTotalCount(0);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, [
    profession,
    city,
    filterParam,
    activeFilter,
    activeProfession,
    activeCity,
  ]);

  // Формування заголовка
  const getTitle = () => {
    if (activeFilter)
      return `${activeFilter.name} — ${totalCount} вакансій | Robota-CZ`;
    if (activeProfession)
      return `${activeProfession.name} — ${totalCount} вакансій | Robota-CZ`;
    if (activeCity)
      return `Робота в ${activeCity.name} — ${totalCount} вакансій | Robota-CZ`;
    return `Робота в Чехії — ${totalCount} вакансій | Robota-CZ`;
  };

  const getDescription = () => {
    if (activeFilter)
      return `${activeFilter.desc}. ${totalCount} актуальних вакансій для українців в Чехії.`;
    if (activeProfession)
      return `${activeProfession.desc}. ${totalCount} актуальних вакансій для українців в Чехії.`;
    if (activeCity)
      return `Актуальні вакансії в місті ${activeCity.name}. ${totalCount} пропозицій роботи для українців.`;
    return `${totalCount} актуальних вакансій для українців в Чехії. Офіційне працевлаштування.`;
  };

  if (error) {
    return (
      <div className="min-h-screen pt-28 px-4">
        <div className="max-w-7xl mx-auto text-center py-12">
          <p className="text-red-500">Помилка завантаження: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-emerald-500 text-white rounded-lg"
          >
            Спробувати знову
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{getTitle()}</title>
        <meta name="description" content={getDescription()} />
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
            <div className="mb-6">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase text-emerald-600">
                <Briefcase size={12} />
                {activeFilter
                  ? 'Робота з умовами'
                  : activeCity
                    ? 'Вакансії в регіоні'
                    : 'Категорія вакансій'}
              </div>

              <h1 className="text-2xl font-black tracking-[-0.04em] text-slate-950 sm:text-4xl">
                {activeFilter
                  ? activeFilter.name
                  : activeProfession?.name || 'Робота'}
                {activeCity && ` в ${activeCity.name}`}
              </h1>

              <p className="mt-2 text-slate-500">
                {totalCount} актуальних вакансій для українців в Чехії
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-slate-500">
                  Наразі немає активних вакансій за вашим запитом.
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

export default JobsListingPage;
