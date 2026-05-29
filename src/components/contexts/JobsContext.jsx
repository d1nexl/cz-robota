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

export function JobsProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchJobs = useCallback(async () => {
    console.log('🔵 FETCH JOBS - STARTED');
    setIsLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('jobs')
        .select(
          `
        *,
        profiles(name)
      `,
        )
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} jobs from DB`);

      if (!data || data.length === 0) {
        console.log('⚠️ No jobs found in database');
        setJobs([]);
        return;
      }

      const transformedJobs = data.map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company,
        city: job.city,
        normalized_city: job.normalized_city || null,
        salary: job.salary,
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
        user_id: job.user_id,
        employerId: job.user_id,
        employerName: job.profiles?.name || job.company,
        employerRating: 4.5,
        employerJoined: job.created_at,
      }));

      setJobs(transformedJobs);
      console.log(
        '✅ Jobs state updated with',
        transformedJobs.length,
        'items',
      );
    } catch (error) {
      console.error('❌ Error fetching jobs:', error);
      setError(error.message);
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleRefreshJobs = () => {
      console.log('🔄 Global refresh jobs event received');
      fetchJobs();
    };

    window.addEventListener('refresh-jobs', handleRefreshJobs);

    return () => {
      window.removeEventListener('refresh-jobs', handleRefreshJobs);
    };
  }, [fetchJobs]);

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

      console.log('🔵 newJob object:', newJob);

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

      console.log(`✅ Found job: ${data.title} (${data.id})`);

      return {
        id: data.id,
        title: data.title,
        company: data.company,
        city: data.city,
        normalized_city: data.normalized_city || null,
        salary: data.salary,
        schedule: data.schedule,
        tags: data.tags || [],
        contacts: data.contacts || [],
        description: data.description || '',
        contractType: data.contract_type,
        workType: data.work_type,
        experience: data.experience,
        language: data.language,
        housing: data.housing,
        housing_payment_type: data.housing_payment_type || null,
        housing_price: data.housing_price ?? null,
        housing_price_period: data.housing_price_period || null,
        housing_note: data.housing_note || null,
        medical_insurance: data.medical_insurance,
        advances: data.advances,
        couples: data.couples,
        gender_audience: data.gender_audience,
        remote: data.remote,
        industry: data.industry,
        image_url: data.image_url || null,
        isVip: data.is_vip || false,
        is_top: data.is_top || false,
        top_at: data.top_at || null,
        views: data.views ?? 0,
        date:
          data.date || new Date(data.created_at).toLocaleDateString('uk-UA'),
        created_at: data.created_at,
        user_id: data.user_id,
        employerId: data.user_id,
        employerName: data.profiles?.name || data.company,
        employerRating: 4.5,
        employerJoined: data.created_at,
      };
    } catch (error) {
      console.error('❌ Error fetching job:', error);
      return null;
    }
  };

  // НОВИЙ МЕТОД: Пошук вакансій через AI (знаходить релевантні вакансії)
  // НОВИЙ МЕТОД: Розширений пошук вакансій
  const searchJobsWithAI = async (userQuery) => {
    try {
      console.log('🔍 AI Search started:', userQuery);
      console.log('📊 Total jobs in state:', jobs.length);

      let allJobs = jobs;
      if (allJobs.length === 0) {
        await fetchJobs();
        allJobs = jobs;
        console.log('📊 Jobs after fetch:', allJobs.length);
      }

      if (allJobs.length === 0) {
        return {
          jobs: [],
          analysis: 'На жаль, зараз немає вакансій у базі даних.',
        };
      }

      // Нормалізуємо запит
      const normalizedQuery = userQuery
        .toLowerCase()
        .replace(/[№№]/g, '')
        .replace(/крон/gi, 'kc')
        .replace(/kč/gi, 'kc')
        .replace(/год/gi, 'hod')
        .replace(/€/g, 'euro')
        .trim();

      // Розбиваємо на ключові слова
      const keywords = normalizedQuery
        .split(/[\s,]+/)
        .filter((k) => k.length > 1);
      console.log('🔑 Keywords:', keywords);

      // Функція нормалізації тексту вакансії
      const normalizeText = (text) => {
        return (text || '')
          .toLowerCase()
          .replace(/[№№]/g, '')
          .replace(/крон/gi, 'kc')
          .replace(/kč/gi, 'kc')
          .replace(/год/gi, 'hod')
          .replace(/€/g, 'euro')
          .replace(/[^\w\s]/g, ' ');
      };

      // Пошук з вагами
      const scoredJobs = allJobs.map((job) => {
        let score = 0;
        const searchableText = normalizeText(
          `${job.title} ${job.company} ${job.city} ${job.description} ${job.tags?.join(' ')} ${job.salary || ''}`,
        );

        for (const keyword of keywords) {
          if (searchableText.includes(keyword)) {
            score += 1;
          }
          // Часткові збіги для міст
          if (
            keyword === 'брно' &&
            (job.city === 'Брно' || job.city?.toLowerCase().includes('брно'))
          ) {
            score += 3;
          }
          if (
            keyword === 'прага' &&
            (job.city === 'Прага' || job.city?.toLowerCase().includes('праг'))
          ) {
            score += 3;
          }
          // Пошук зарплати
          if (keyword === '200' && job.salary) {
            const salaryNum = parseInt(
              job.salary.toString().replace(/[^0-9]/g, ''),
            );
            if (salaryNum >= 200) score += 2;
          }
          if (keyword === '150' && job.salary) {
            const salaryNum = parseInt(
              job.salary.toString().replace(/[^0-9]/g, ''),
            );
            if (salaryNum >= 150) score += 2;
          }
          // Житло
          if (
            keyword === 'житлом' &&
            (job.housing === 'provide' || job.housing === 'help')
          ) {
            score += 3;
          }
          // Для пар
          if (keyword === 'пар' && job.couples === true) {
            score += 3;
          }
          // Без досвіду
          if (
            (keyword === 'досвіду' || keyword === 'без досвіду') &&
            job.experience === 'without'
          ) {
            score += 2;
          }
        }

        return { job, score };
      });

      // Фільтруємо та сортуємо за релевантністю
      const relevantJobs = scoredJobs
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.job)
        .slice(0, 20);

      console.log(
        `✅ Found ${relevantJobs.length} relevant jobs out of ${allJobs.length}`,
      );

      if (relevantJobs.length === 0) {
        // Показуємо всі вакансії якщо нічого не знайшли (з обмеженням)
        const fallbackJobs = allJobs.slice(0, 10);
        return {
          jobs: fallbackJobs,
          analysis: `Знайдено ${fallbackJobs.length} вакансій. Ось деякі з них:`,
        };
      }

      return { jobs: relevantJobs, analysis: null };
    } catch (error) {
      console.error('❌ AI search error:', error);
      return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
    }
  };

  // НОВИЙ МЕТОД: Отримати AI рекомендацію (викликає API через proxy)
  const getAIRecommendation = async (userQuery, selectedJobs = null) => {
    try {
      console.log('🤖 AI Recommendation requested for:', userQuery);

      let jobsToAnalyze = selectedJobs;
      if (!jobsToAnalyze) {
        const searchResult = await searchJobsWithAI(userQuery);
        jobsToAnalyze = searchResult.jobs;
        console.log(`📊 Found ${jobsToAnalyze.length} jobs for analysis`);

        if (jobsToAnalyze.length === 0) {
          return (
            searchResult.analysis ||
            'На жаль, не знайдено вакансій за вашим запитом. Спробуйте змінити критерії пошуку.'
          );
        }
      }

      const limitedJobs = jobsToAnalyze.slice(0, 8); // Збільшив до 8 для кращого вибору

      // Логуємо знайдені вакансії
      console.log(
        '📋 Jobs to analyze:',
        limitedJobs.map((j) => ({
          title: j.title,
          city: j.city,
          salary: j.salary,
        })),
      );

      // Формуємо інформацію про вакансії
      const jobsInfo = limitedJobs
        .map((job, index) => {
          const slug = job.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const jobUrl = `${window.location.origin}/job/${job.id}/${slug}`;

          return `
${index + 1}. Назва: ${job.title}
   Компанія: ${job.company}
   Місто: ${job.city}
   Зарплата: ${job.salary || 'не вказано'}
   Контракт: ${job.contractType === 'hpp' ? 'HPP (повна офіційна)' : job.contractType === 'dpc' ? 'DPČ (через агентуру)' : job.contractType === 'dpp' ? 'DPP (підробіток)' : 'не вказано'}
   Житло: ${job.housing === 'provide' ? 'надається' : job.housing === 'help' ? 'допомога' : 'не надається'}
   Для пар: ${job.couples ? 'так' : 'ні'}
   Досвід: ${job.experience === 'without' ? 'не потрібен' : job.experience === 'with' ? 'потрібен' : 'не вказано'}
   Посилання: ${jobUrl}`;
        })
        .join('\n\n');

      const prompt = `Ти професійний AI-консультант з пошуку роботи в Чехії для сайту Robota-CZ.

КОРИСТУВАЧ ШУКАЄ: "${userQuery}"

ОСЬ РЕАЛЬНІ ВАКАНСІЇ З БАЗИ ДАНИХ (${limitedJobs.length} шт.):

${jobsInfo}

ВАЖЛИВІ ПРАВИЛА:
1. Рекомендуй ТІЛЬКИ вакансії з цього списку
2. НЕ вигадуй вакансії, зарплати, міста, компанії
3. Якщо користувач вказав конкретне місто - показуй ТІЛЬКИ вакансії з цього міста
4. Якщо немає вакансій за запитом - напиши: "На жаль, зараз немає вакансій за вашим запитом"
5. Якщо є 3+ релевантних - покажи 3, якщо менше - покажи скільки є
6. Відповідай ТІЛЬКИ українською мовою
7. НЕ рекламуй інші сайти або агентства

ФОРМАТ ВІДПОВІДІ:
**1. Назва вакансії - Компанія**
📍 Місто: [місто]
💰 Зарплата: [зарплата]
🏠 Житло: [так/ні]
💡 Чому підходить: [коротке пояснення]
🔗 [Посилання]

[повтори для 2-3 вакансій]

💡 Порада: [одна коротка порада]`;

      console.log('📤 Sending request to AI server...');
      console.log('Prompt length:', prompt.length);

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

  useEffect(() => {
    console.log('🟢 JobsProvider mounted');
    fetchJobs();
  }, [fetchJobs]);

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
