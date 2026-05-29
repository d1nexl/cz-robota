// src/components/contexts/JobsContext.jsx
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { supabase } from '../../lib/supabase';

const JobsContext = createContext();

// Кеш для результатів пошуку (5 хвилин)
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

export function JobsProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // ─────────────────────────────────────────────
  // Допоміжні функції
  // ─────────────────────────────────────────────
  function extractSalaryNumber(salaryString) {
    if (!salaryString) return null;
    const numbers = salaryString.toString().match(/\d+/g);
    if (!numbers) return null;
    return parseInt(numbers[0], 10);
  }

  function transformJob(job) {
    return {
      id: job.id,
      title: job.title,
      company: job.company,
      city: job.city,
      normalized_city: job.normalized_city || null,
      salary: job.salary,
      salary_value: extractSalaryNumber(job.salary),
      schedule: job.schedule,
      tags: job.tags || [],
      contacts: job.contacts || [],
      description: job.description || '',
      contractType: job.contract_type,
      workType: job.work_type,
      experience: job.experience,
      language: job.language,
      housing: job.housing,
      housing_payment_type: job.housing_payment_type || null,
      housing_price: job.housing_price ?? null,
      housing_price_period: job.housing_price_period || null,
      housing_note: job.housing_note || null,
      medical_insurance: job.medical_insurance,
      advances: job.advances,
      couples: job.couples,
      gender_audience: job.gender_audience,
      remote: job.remote,
      industry: job.industry,
      image_url: job.image_url || null,
      isVip: job.is_vip || false,
      is_top: job.is_top || false,
      top_at: job.top_at || null,
      views: job.views ?? 0,
      date: job.date || new Date(job.created_at).toLocaleDateString('uk-UA'),
      created_at: job.created_at,
      days_old: Math.floor(
        (Date.now() - new Date(job.created_at).getTime()) / (1000 * 3600 * 24)
      ),
      user_id: job.user_id,
      employerId: job.user_id,
      employerName: job.profiles?.name || job.company,
      employerRating: 4.5,
      employerJoined: job.created_at,
    };
  }

  // ─────────────────────────────────────────────
  // fetchJobs — початкове завантаження для списку
  // ─────────────────────────────────────────────
  const fetchJobs = useCallback(async () => {
    console.log('🔵 FETCH JOBS - STARTED');
    setIsLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('jobs')
        .select(`*, profiles(name)`)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} jobs from DB`);

      if (!data || data.length === 0) {
        setJobs([]);
        return;
      }

      setJobs(data.map(transformJob));
    } catch (error) {
      console.error('❌ Error fetching jobs:', error);
      setError(error.message);
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    console.log('🟢 JobsProvider mounted');
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const handleRefreshJobs = () => {
      console.log('🔄 Global refresh jobs event received');
      searchCache.clear();
      fetchJobs();
    };
    window.addEventListener('refresh-jobs', handleRefreshJobs);
    return () => window.removeEventListener('refresh-jobs', handleRefreshJobs);
  }, [fetchJobs]);

  // ─────────────────────────────────────────────
  // addJob
  // ─────────────────────────────────────────────
  const addJob = async (jobData) => {
    console.log('🔵 addJob received industry:', jobData.industry);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Користувач не авторизований');

      const newJob = {
        title: jobData.title,
        company: jobData.company,
        city: jobData.city,
        salary: jobData.salary,
        schedule: jobData.schedule,
        industry: jobData.industry,
        tags: jobData.tags || [],
        contacts: jobData.contacts || [],
        description: jobData.description || '',
        contract_type: jobData.contract_type,
        work_type: jobData.work_type,
        experience: jobData.experience,
        language: jobData.language,
        housing: jobData.housing,
        housing_payment_type: jobData.housing_payment_type || null,
        housing_price: jobData.housing_price ?? null,
        housing_price_period: jobData.housing_price_period || null,
        housing_note: jobData.housing_note || null,
        medical_insurance: jobData.medical_insurance ?? null,
        advances: jobData.advances ?? null,
        couples: jobData.couples ?? null,
        gender_audience: jobData.gender_audience || null,
        remote: jobData.remote || false,
        image_url: jobData.image_url || null,
        is_vip: jobData.is_vip || false,
        is_top: false,
        top_at: null,
        user_id: session.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('jobs')
        .insert([newJob])
        .select()
        .single();

      if (error) throw error;

      await fetchJobs();
      return data;
    } catch (error) {
      console.error('Error adding job:', error);
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // getJobById
  // ─────────────────────────────────────────────
  const getJobById = async (id) => {
    try {
      if (!id) return null;

      const localJob = jobs.find((job) => job.id === id);
      if (localJob) return localJob;

      const isShortId =
        id && !id.includes('-') && id.length >= 6 && id.length <= 12;

      let query = supabase.from('jobs').select(`*, profiles(name)`);

      if (isShortId) {
        console.log(`🔍 Searching for job with ID starting with: ${id}`);
        query = query.ilike('id', `${id}%`);
      } else {
        query = query.eq('id', id);
      }

      const { data, error } = await query.maybeSingle();

      if (error) {
        console.error('❌ Error fetching job:', error);
        return null;
      }

      if (!data) {
        console.log(`⚠️ Job not found for ID: ${id}`);
        return null;
      }

      return transformJob(data);
    } catch (error) {
      console.error('❌ Error fetching job:', error);
      return null;
    }
  };

  // ─────────────────────────────────────────────
  // 🔥 НОВИЙ searchJobsWithAI — через сервер
  // ─────────────────────────────────────────────
  const searchJobsWithAI = async (userQuery) => {
  try {
    console.log('🔍 Server search started:', userQuery);

    const cacheKey = userQuery.toLowerCase().trim();
    const cached = searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log('✅ Returning cached results');
      return cached.data;
    }

    const response = await fetch('/api/search-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: userQuery }),
    });

    if (!response.ok) {
      const errData = await response.json();
      console.error('❌ search-jobs API error:', errData);
      throw new Error(`Search API error: ${response.status}`);
    }

    const data = await response.json();
    const foundJobs = data.jobs || [];
    
    // 🔥 ЛОГИ ДЛЯ ДЕБАГУ
    if (data.meta) {
      console.log(`💰 Salary filter applied: ${data.meta.afterSalaryFilter} / ${data.meta.totalFound} jobs`);
      if (data.meta.salaryFilter) {
        console.log(`🎯 Filter type: ${data.meta.salaryFilter.type}, value: ${data.meta.salaryFilter.value}`);
      }
    }

    console.log(`🎯 Server returned ${foundJobs.length} jobs`);

    // 🔥 Якщо після фільтрації немає вакансій, але є зарплатний запит
    let analysis = null;
    if (foundJobs.length === 0 && data.meta?.salaryFilter) {
      analysis = `На жаль, за запитом "${userQuery}" не знайдено вакансій. Спробуйте знизити планку зарплати або розширити пошук.`;
    }

    const responseData = {
      jobs: foundJobs,
      analysis: analysis,
      meta: data.meta,
    };

    searchCache.set(cacheKey, { data: responseData, timestamp: Date.now() });

    return responseData;
  } catch (error) {
    console.error('❌ Search error:', error);
    return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
  }
};

  // ─────────────────────────────────────────────
  // getAIRecommendation — AI тільки вибирає кращі
  // ─────────────────────────────────────────────
  const getAIRecommendation = async (userQuery, selectedJobs = null) => {
  try {
    console.log('🤖 AI Recommendation requested for:', userQuery);

    let jobsToAnalyze = selectedJobs;
    let searchMeta = null;
    
    if (!jobsToAnalyze) {
      const searchResult = await searchJobsWithAI(userQuery);
      jobsToAnalyze = searchResult.jobs;
      searchMeta = searchResult.meta; // 🔥 Отримуємо meta інформацію
      console.log(`📊 Found ${jobsToAnalyze.length} jobs for analysis`);
    }

    if (jobsToAnalyze.length === 0) {
      return '😔 На жаль, не знайдено вакансій за вашим запитом. Спробуйте змінити критерії пошуку (наприклад, інше місто або нижчу зарплату).';
    }

    const limitedJobs = jobsToAnalyze.slice(0, 10);

    // 🔥 Додаємо інформацію про фільтр у промпт
    let filterInfo = '';
    if (searchMeta?.salaryFilter) {
      const sf = searchMeta.salaryFilter;
      filterInfo = `
⚠️ **ВАЖЛИВО**: Всі вакансії вже ВІДФІЛЬТРОВАНІ за зарплатою!
- Користувач шукав: ${sf.type === 'min' ? `від ${sf.value} Kč/${sf.unit}` : ''}
- Всі ${jobsToAnalyze.length} вакансій нижче вже мають зарплату, що ВІДПОВІДАЄ або перевищує запит
- ТИ НЕ ПОВИНЕН фільтрувати їх знову за зарплатою
- Просто вибери НАЙКРАЩІ з цих вакансій за іншими критеріями (місто, житло, досвід)

`;
    }

    const jobsInfo = limitedJobs
      .map((job, index) => {
        const slug = job.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const jobUrl = `${window.location.origin}/job/${job.id}/${slug}`;

        return `
${index + 1}. **${job.title}** - ${job.company}
   📍 Місто: ${job.city}
   💰 Зарплата: ${job.salary || 'не вказано'}
   📋 Тип: ${
     job.contractType === 'hpp'
       ? 'HPP (повна офіційна)'
       : job.contractType === 'dpc'
         ? 'DPČ (через агентуру)'
         : job.contractType === 'dpp'
           ? 'DPP (підробіток)'
           : 'не вказано'
   }
   🏠 Житло: ${job.housing === 'provide' ? '✅ надається' : job.housing === 'help' ? '🟡 допомога' : '❌ не надається'}
   👫 Для пар: ${job.couples ? '✅ так' : '❌ ні'}
   📅 Досвід: ${job.experience === 'without' ? 'не потрібен' : job.experience === 'with' ? 'потрібен' : 'не вказано'}
   🔗 Посилання: ${jobUrl}`;
      })
      .join('\n\n');

    const prompt = `ТИ - ПРОФЕСІЙНИЙ КОНСУЛЬТАНТ З ПОШУКУ РОБОТИ В ЧЕХІЇ.
ВІДПОВІДАЙ ТІЛЬКИ УКРАЇНСЬКОЮ МОВОЮ.
НЕ ВИГАДУЙ ВАКАНСІЇ - ТІЛЬКИ ЗІ СПИСКУ НИЖЧЕ.

КОРИСТУВАЧ ШУКАЄ: "${userQuery}"

${filterInfo}

ОСЬ РЕАЛЬНІ ВАКАНСІЇ З БАЗИ ДАНИХ (${limitedJobs.length} шт.):

${jobsInfo}

ЗАВДАННЯ:
1. Проаналізуй ВСІ надані вакансії
2. Вибери ТОП-3 найкращі, які найбільше підходять під запит користувача
3. ВСІ вакансії вже відповідають зарплатному критерію (якщо він був вказаний)
4. Якщо користувач вказав місто - віддай перевагу вакансіям з цього міста
5. Якщо просив житло - віддай перевагу вакансіям з житлом

ФОРМАТ ВІДПОВІДІ:

🔥 **Найкращі варіанти для вас:**

**1. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]**
📍 Місто: [МІСТО]
💰 Зарплата: [ЗАРПЛАТА]
🏠 Житло: [ТАК/НІ]
💡 Чому підходить: [ОДНИМ РЕЧЕННЯМ]
🔗 [ПОСИЛАННЯ]

**2. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]** ...

**3. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]** ...

${!searchMeta?.salaryFilter ? `
ЯКЩО ЖОДНА ВАКАНСІЯ НЕ ПІДХОДИТЬ:
На жаль, за вашим запитом "${userQuery}" не знайдено відповідних вакансій.

💡 Корисна порада: [ОДНА КОРОТКА ПОРАДА]
` : ''}

ВАЖЛИВО:
- НЕ пиши "не знайдено", якщо є хоч одна вакансія
- НЕ фільтруй знову за зарплатою, якщо вона вже відфільтрована
- Відповідай ТІЛЬКИ вказаним форматом`;

    console.log('📤 Sending request to /api/recommend...');
    console.log('💰 Filter info in prompt:', filterInfo ? 'YES' : 'NO');

    const response = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Server error:', errorData);
      throw new Error(`AI service error: ${response.status}`);
    }

    const data = await response.json();
    let recommendation = data.recommendation;

    const urlRegex = /(https?:\/\/[^\s]+)/g;
    recommendation = recommendation.replace(urlRegex, (url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; text-decoration: underline; word-break: break-all;">${url}</a>`;
    });

    return recommendation;
  } catch (error) {
    console.error('❌ AI recommendation error:', error);
    return '😔 Вибачте, зараз не можу отримати рекомендацію. Спробуйте пізніше.';
  }
};

  return (
    <JobsContext.Provider
      value={{
        jobs,
        isLoading,
        error,
        addJob,
        getJobById,
        fetchJobs,
        refreshJobs: fetchJobs,
        searchJobsWithAI,
        getAIRecommendation,
      }}
    >
      {children}
    </JobsContext.Provider>
  );
}

export const useJobs = () => {
  const context = useContext(JobsContext);
  if (!context) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return context;
};
