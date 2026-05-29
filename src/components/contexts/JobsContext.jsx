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
  const searchJobsWithAI = async (userQuery) => {
    try {
      console.log('🔍 AI Search started:', userQuery);

      let allJobs = jobs;
      if (allJobs.length === 0) {
        await fetchJobs();
        allJobs = jobs;
      }

      const keywords = userQuery.toLowerCase().split(' ');
      const relevantJobs = allJobs.filter((job) => {
        const searchableText =
          `${job.title} ${job.company} ${job.city} ${job.description} ${job.tags?.join(' ')}`.toLowerCase();
        return keywords.some((keyword) => searchableText.includes(keyword));
      });

      const jobsToAnalyze = relevantJobs.slice(0, 20);

      if (jobsToAnalyze.length === 0) {
        return {
          jobs: [],
          analysis: 'На жаль, не знайдено вакансій за вашим запитом.',
        };
      }

      return { jobs: jobsToAnalyze, analysis: null };
    } catch (error) {
      console.error('❌ AI search error:', error);
      return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
    }
  };

  // НОВИЙ МЕТОД: Отримати AI рекомендацію (викликає API через proxy)
  const getAIRecommendation = async (userQuery, selectedJobs = null) => {
    try {
      let jobsToAnalyze = selectedJobs;
      if (!jobsToAnalyze) {
        const searchResult = await searchJobsWithAI(userQuery);
        jobsToAnalyze = searchResult.jobs;
        if (jobsToAnalyze.length === 0) {
          return searchResult.analysis || 'Не знайдено вакансій для аналізу.';
        }
      }

      const limitedJobs = jobsToAnalyze.slice(0, 5);

      // Формуємо інформацію про вакансії з посиланнями
      const jobsInfo = limitedJobs
        .map((job, index) => {
          // Створюємо URL для вакансії
          const slug = job.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const jobUrl = `${window.location.origin}/job/${job.id}/${slug}`;

          return `
${index + 1}. **${job.title}** - ${job.company}
   📍 Локація: ${job.city}
   💰 Зарплата: ${job.salary || 'не вказано'}
   📋 Контракт: ${job.contractType === 'hpp' ? 'HPP (повна офіційна)' : job.contractType === 'dpc' ? 'DPČ (через агентуру)' : job.contractType === 'dpp' ? 'DPP (підробіток)' : 'не вказано'}
   🏠 Житло: ${job.housing === 'provide' ? 'надається' : job.housing === 'help' ? 'допомога' : 'не надається'}
   🔗 Посилання: ${jobUrl}
`;
        })
        .join('\n');

      const prompt = ` Ти професійний AI-консультант з пошуку роботи в Чехії для сайту Robota-CZ. Твоє головне завдання: - рекомендувати ТІЛЬКИ релевантні вакансії - НЕ вигадувати вакансії - НЕ рекомендувати вакансії які не підходять - коротко та зрозуміло пояснювати чому вакансія підходить Користувач шукає: "${userQuery}" Ось список доступних вакансій: ${jobsInfo} ВАЖЛИВІ ПРАВИЛА: 1. Рекомендуй ТІЛЬКИ вакансії зі списку вище. 2. НЕ вигадуй: - вакансії - зарплати - міста - компанії - умови 3. Якщо користувач вказав конкретне місто: - НЕ рекомендуй вакансії з інших міст - навіть якщо вони "майже підходять" 4. Якщо користувач вказав конкретний тип роботи: - НЕ рекомендуй інші типи роботи 5. Якщо немає релевантних вакансій: напиши: "😔 На жаль, зараз не знайдено релевантних вакансій за вашим запитом." 6. НЕ потрібно обов'язково показувати 3 вакансії. Правила: - якщо є 3 або більше релевантних вакансій → покажи 3 - якщо є 2 → покажи 2 - якщо є 1 → покажи 1 - якщо немає → повідом про це 7. Аналізуй: - місто - зарплату - житло - роботу для пар - без мови - тип роботи - досвід 8. Відповідай: - коротко - сучасно - без зайвої води 9. НЕ використовуй: - англійські речення - китайські символи - markdown таблиці - фрази "як AI" - фрази "як штучний інтелект" 10. СУВОРО ЗАБОРОНЕНО: - рекламувати інші сайти - рекомендувати інші агентства - радити шукати вакансії деінде - згадувати інші платформи - писати "можливо знайдете ще" - писати будь-які рекламні або сторонні поради 11. Відповідай ТІЛЬКИ українською мовою. 12. НЕ додавай тексту поза форматом відповіді. 13. Якщо вакансія дуже добре підходить — додай: 🔥 Найкращий варіант ФОРМАТ ВІДПОВІДІ: 🔥 Найкращі вакансії для вас: 1. Назва вакансії — Компанія 📍 Місто: 💰 Зарплата: 🏠 Житло: 💡 Чому підходить: ✅ Переваги: 🔗 Посилання: Після вакансій: напиши тільки коротку пораду (1 речення). НЕ додавай нічого іншого. `;

      console.log('📤 Sending request to AI server...');

      const response = await fetch('/api/recommend', {
        // <-- без /ai/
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

      // Додаємо клікабельні посилання у відповідь
      let recommendation = data.recommendation;

      // Знаходимо всі URL в тексті та обгортаємо в HTML посилання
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
