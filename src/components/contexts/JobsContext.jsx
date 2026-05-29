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

// Кеш для результатів пошуку (зберігаємо на 5 хвилин)
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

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
        salary_value: extractSalaryNumber(job.salary), // Додаємо числове значення зарплати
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
          (Date.now() - new Date(job.created_at).getTime()) /
            (1000 * 3600 * 24),
        ),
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

  // Допоміжна функція: витягує числове значення зарплати
  function extractSalaryNumber(salaryString) {
    if (!salaryString) return null;
    const numbers = salaryString.toString().match(/\d+/g);
    if (!numbers) return null;
    return parseInt(numbers[0], 10);
  }

  // Допоміжна функція: перевіряє чи підходить вакансія під вимоги до зарплати
  function meetsSalaryRequirement(jobSalary, requiredSalary) {
    if (!requiredSalary) return true;
    const jobSalaryNum = extractSalaryNumber(jobSalary);
    if (!jobSalaryNum) return false;
    return jobSalaryNum >= requiredSalary;
  }

  useEffect(() => {
    const handleRefreshJobs = () => {
      console.log('🔄 Global refresh jobs event received');
      searchCache.clear(); // Очищаємо кеш при оновленні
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
        salary_value: extractSalaryNumber(data.salary),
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
        days_old: Math.floor(
          (Date.now() - new Date(data.created_at).getTime()) /
            (1000 * 3600 * 24),
        ),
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

  // 🔥 ОНОВЛЕНИЙ МЕТОД: Точний пошук вакансій
  const searchJobsWithAI = async (userQuery) => {
    try {
      console.log('🔍 AI Search started:', userQuery);

      // Перевіряємо кеш
      const cacheKey = userQuery.toLowerCase().trim();
      const cached = searchCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        console.log('✅ Returning cached results');
        return cached.data;
      }

      let allJobs = jobs;
      if (allJobs.length === 0) {
        await fetchJobs();
        allJobs = jobs;
      }

      if (allJobs.length === 0) {
        return {
          jobs: [],
          analysis: 'На жаль, зараз немає вакансій у базі даних.',
        };
      }

      // Парсимо запит користувача
      const parsedQuery = parseUserQuery(userQuery);
      console.log('📊 Parsed query:', parsedQuery);

      // Фільтруємо вакансії за всіма критеріями
      let filteredJobs = [...allJobs];

      // 1. Фільтр за містом
      if (parsedQuery.cities.length > 0) {
        filteredJobs = filteredJobs.filter((job) => {
          const jobCity = (job.city || '').toLowerCase();
          return parsedQuery.cities.some(
            (city) =>
              jobCity.includes(city.toLowerCase()) ||
              city.toLowerCase().includes(jobCity),
          );
        });
        console.log(`📊 After city filter: ${filteredJobs.length} jobs`);
      }

      // 2. Фільтр за ключовими словами (професія/тип роботи)
      if (parsedQuery.keywords.length > 0) {
        filteredJobs = filteredJobs.filter((job) => {
          const searchableText =
            `${job.title} ${job.description} ${job.tags?.join(' ')}`.toLowerCase();
          return parsedQuery.keywords.some((keyword) =>
            searchableText.includes(keyword.toLowerCase()),
          );
        });
        console.log(`📊 After keyword filter: ${filteredJobs.length} jobs`);
      }

      // 3. Фільтр за зарплатою
      if (parsedQuery.minSalary) {
        filteredJobs = filteredJobs.filter((job) => {
          const salaryNum = extractSalaryNumber(job.salary);
          return salaryNum && salaryNum >= parsedQuery.minSalary;
        });
        console.log(
          `📊 After salary filter (>= ${parsedQuery.minSalary}): ${filteredJobs.length} jobs`,
        );
      }

      // 4. Фільтр за житлом
      if (parsedQuery.housingRequired) {
        filteredJobs = filteredJobs.filter(
          (job) => job.housing === 'provide' || job.housing === 'help',
        );
        console.log(`📊 After housing filter: ${filteredJobs.length} jobs`);
      }

      // 5. Фільтр "для пар"
      if (parsedQuery.forCouples) {
        filteredJobs = filteredJobs.filter((job) => job.couples === true);
        console.log(`📊 After couples filter: ${filteredJobs.length} jobs`);
      }

      // 6. Фільтр "без досвіду"
      if (parsedQuery.noExperience) {
        filteredJobs = filteredJobs.filter(
          (job) => job.experience === 'without' || !job.experience,
        );
        console.log(
          `📊 After no experience filter: ${filteredJobs.length} jobs`,
        );
      }

      // 7. Фільтр "без мови"
      if (parsedQuery.noLanguage) {
        filteredJobs = filteredJobs.filter(
          (job) =>
            !job.language ||
            job.language === 'none' ||
            job.language === 'without',
        );
        console.log(`📊 After no language filter: ${filteredJobs.length} jobs`);
      }

      // 8. Фільтр за типом контракту
      if (parsedQuery.contractTypes.length > 0) {
        filteredJobs = filteredJobs.filter((job) =>
          parsedQuery.contractTypes.includes(job.contractType),
        );
        console.log(`📊 After contract filter: ${filteredJobs.length} jobs`);
      }

      // Сортуємо за релевантністю (VIP, свіжість, дата)
      filteredJobs.sort((a, b) => {
        // VIP на першому місці
        if (a.isVip && !b.isVip) return -1;
        if (!a.isVip && b.isVip) return 1;
        // Свіжіші вакансії вище
        if (a.is_top && !b.is_top) return -1;
        if (!a.is_top && b.is_top) return 1;
        // За датою (новіші перші)
        return new Date(b.created_at) - new Date(a.created_at);
      });

      // Беремо топ-20
      const results = filteredJobs.slice(0, 20);

      console.log(`🎯 Final results: ${results.length} jobs`);

      const responseData = {
        jobs: results,
        analysis: null,
        queryInfo: parsedQuery,
      };

      // Зберігаємо в кеш
      searchCache.set(cacheKey, { data: responseData, timestamp: Date.now() });

      return responseData;
    } catch (error) {
      console.error('❌ AI search error:', error);
      return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
    }
  };

  // Функція парсингу запиту користувача
  function parseUserQuery(query) {
    const lowerQuery = query.toLowerCase();

    const result = {
      cities: [],
      keywords: [],
      minSalary: null,
      housingRequired: false,
      forCouples: false,
      noExperience: false,
      noLanguage: false,
      contractTypes: [],
      originalQuery: query,
    };

    // Список міст
    const cities = [
      'прага',
      'брно',
      'острава',
      'пльзень',
      'ліберець',
      'оломоуц',
      'чеські будейовиці',
      'градці кралове',
      'пардубиці',
      'зілін',
      'кладно',
      'мост',
      'карвіна',
      'фрідек-містек',
      'операва',
    ];

    for (const city of cities) {
      if (lowerQuery.includes(city)) {
        result.cities.push(city);
      }
    }

    // Витягуємо ключові слова (професії)
    const professionKeywords = [
      'склад',
      'комірник',
      'вантажник',
      'водій',
      'кухар',
      'офіціант',
      'бармен',
      'прибиральник',
      'продавець',
      'касир',
      'адміністратор',
      'менеджер',
      'бухгалтер',
      'юрист',
      'лікар',
      'медсестра',
      'санітар',
      'охоронець',
      'будівельник',
      'електрик',
      'сантехнік',
      'зварювальник',
      'токар',
      'фрезерувальник',
      'швачка',
      'кравець',
      'перукар',
      'косметолог',
      'масажист',
      'фітнес-тренер',
      'вчитель',
      'вихователь',
      'логіст',
      'експедитор',
      'оператор',
      'пакувальник',
      'сортувальник',
    ];

    for (const keyword of professionKeywords) {
      if (lowerQuery.includes(keyword)) {
        result.keywords.push(keyword);
      }
    }

    // Якщо немає конкретної професії, шукаємо загальні слова
    if (result.keywords.length === 0) {
      const generalKeywords = ['робота', 'вакансія', 'праця', 'робоче місце'];
      for (const keyword of generalKeywords) {
        if (lowerQuery.includes(keyword)) {
          // Не додаємо, просто відмічаємо що пошук загальний
          break;
        }
      }
    }

    // Парсимо зарплату
    const salaryPatterns = [
      { regex: /(?:від|від)\s*(\d+)/i, multiplier: 1 },
      { regex: /(\d+)\s*(?:крон|кч|kc|kč|kč\/год)/i, multiplier: 1 },
      { regex: /(\d+)\s*€/i, multiplier: 27 }, // Євро в крони
    ];

    for (const pattern of salaryPatterns) {
      const match = lowerQuery.match(pattern.regex);
      if (match) {
        result.minSalary = parseInt(match[1]) * pattern.multiplier;
        break;
      }
    }

    // Перевіряємо умови
    result.housingRequired =
      lowerQuery.includes('житло') ||
      lowerQuery.includes('житлом') ||
      lowerQuery.includes('з житлом');
    result.forCouples =
      lowerQuery.includes('для пар') || lowerQuery.includes('пари');
    result.noExperience =
      lowerQuery.includes('без досвіду') ||
      lowerQuery.includes('без досвіду') ||
      lowerQuery.includes('досвіду');
    result.noLanguage =
      lowerQuery.includes('без мови') ||
      lowerQuery.includes('без чеської') ||
      lowerQuery.includes('мова не потрібна');

    // Типи контрактів
    if (lowerQuery.includes('hpp') || lowerQuery.includes('повна офіційна')) {
      result.contractTypes.push('hpp');
    }
    if (lowerQuery.includes('dpc') || lowerQuery.includes('через агентуру')) {
      result.contractTypes.push('dpc');
    }
    if (lowerQuery.includes('dpp') || lowerQuery.includes('підробіток')) {
      result.contractTypes.push('dpp');
    }

    return result;
  }

  // НОВИЙ МЕТОД: Отримати AI рекомендацію
  const getAIRecommendation = async (userQuery, selectedJobs = null) => {
    try {
      console.log('🤖 AI Recommendation requested for:', userQuery);

      let jobsToAnalyze = selectedJobs;
      if (!jobsToAnalyze) {
        const searchResult = await searchJobsWithAI(userQuery);
        jobsToAnalyze = searchResult.jobs;
        console.log(`📊 Found ${jobsToAnalyze.length} jobs for analysis`);

        if (jobsToAnalyze.length === 0) {
          return '😔 На жаль, не знайдено вакансій за вашим запитом. Спробуйте змінити критерії пошуку (наприклад, інше місто або нижчу зарплату).';
        }
      }

      // Беремо топ-5 найкращих вакансій
      const limitedJobs = jobsToAnalyze.slice(0, 5);

      // Логуємо знайдені вакансії для діагностики
      console.log(
        '📋 Jobs to analyze:',
        limitedJobs.map((j) => ({
          title: j.title,
          city: j.city,
          salary: j.salary,
          housing: j.housing,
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
${index + 1}. **${job.title}** - ${job.company}
   📍 Місто: ${job.city}
   💰 Зарплата: ${job.salary || 'не вказано'}
   📋 Тип: ${job.contractType === 'hpp' ? 'HPP (повна офіційна)' : job.contractType === 'dpc' ? 'DPČ (через агентуру)' : job.contractType === 'dpp' ? 'DPP (підробіток)' : 'не вказано'}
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

ОСЬ РЕАЛЬНІ ВАКАНСІЇ З БАЗИ ДАНИХ (${limitedJobs.length} шт.):

${jobsInfo}

ЗАВДАННЯ:
1. Вибери ТІЛЬКИ ті вакансії, які на 100% відповідають запиту користувача
2. Якщо користувач вказав місто - НЕ РЕКОМЕНДУЙ вакансії з інших міст
3. Якщо просив житло - НЕ РЕКОМЕНДУЙ де немає житла
4. Якщо просив роботу для пар - НЕ РЕКОМЕНДУЙ де для пар не підходить
5. Якщо вакансій немає - напиши це прямо

ФОРМАТ ВІДПОВІДІ (дуже важливо - дотримуйся точно):
[ЯКЩО Є ВАКАНСІЇ:]
🔥 **Найкращі варіанти для вас:**

**1. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]**
📍 Місто: [МІСТО]
💰 Зарплата: [ЗАРПЛАТА]
🏠 Житло: [ТАК/НІ]
💡 Чому підходить: [ОДНИМ РЕЧЕННЯМ]
🔗 [ПОСИЛАННЯ]

**2. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]**
📍 Місто: [МІСТО]
💰 Зарплата: [ЗАРПЛАТА]
🏠 Житло: [ТАК/НІ]
💡 Чому підходить: [ОДНИМ РЕЧЕННЯМ]
🔗 [ПОСИЛАННЯ]

[ЯКЩО НЕМАЄ ВАКАНСІЙ:]
На жаль, за вашим запитом "${userQuery}" не знайдено жодної вакансії.

💡 Корисна порада: [ОДНА КОРОТКА ПОРАДА]

ВАЖЛИВО:
- НЕ використовуй англійські слова
- НЕ додавай зайвої інформації
- НЕ радий інші сайти
- Відповідай ТІЛЬКИ вказаним форматом`;

      console.log('📤 Sending request to AI server...');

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

      // Додаємо клікабельні посилання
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
