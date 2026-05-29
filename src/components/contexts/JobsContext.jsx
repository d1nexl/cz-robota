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

// Кеш для результатів пошуку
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

  function extractSalaryNumber(salaryString) {
    if (!salaryString) return null;
    const numbers = salaryString.toString().match(/\d+/g);
    if (!numbers) return null;
    return parseInt(numbers[0], 10);
  }

  function meetsSalaryRequirement(jobSalary, requiredSalary) {
    if (!requiredSalary) return true;
    const jobSalaryNum = extractSalaryNumber(jobSalary);
    if (!jobSalaryNum) return false;
    return jobSalaryNum >= requiredSalary;
  }

  useEffect(() => {
    const handleRefreshJobs = () => {
      console.log('🔄 Global refresh jobs event received');
      searchCache.clear();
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

  // 🚀 НОВИЙ МЕТОД: Прямий пошук по БД без обмежень
  const searchJobsDirectly = async (userQuery) => {
    try {
      console.log('🔍 Direct DB search started:', userQuery);

      // Перевіряємо кеш
      const cacheKey = `direct_${userQuery.toLowerCase().trim()}`;
      const cached = searchCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        console.log('✅ Returning cached direct results');
        return cached.data;
      }

      // Розбиваємо запит на слова для пошуку
      const searchWords = userQuery.toLowerCase().split(/\s+/).filter(w => w.length > 2);
      
      // Будуємо запит до Supabase
      let query = supabase
        .from('jobs')
        .select(`
          *,
          profiles(name)
        `);

      // Додаємо умови пошуку за різними полями
      if (searchWords.length > 0) {
        // Шукаємо по місту, назві, опису, тегах
        const orConditions = searchWords.map(word => 
          `city.ilike.%${word}%,title.ilike.%${word}%,description.ilike.%${word}%,tags.cs.{${word}}`
        ).join(',');
        
        query = query.or(orConditions);
      }

      // Сортуємо за свіжістю та VIP
      query = query.order('is_vip', { ascending: false })
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('❌ Direct search error:', error);
        return { jobs: [], analysis: null };
      }

      if (!data || data.length === 0) {
        console.log('⚠️ No jobs found in direct search');
        return { jobs: [], analysis: 'На жаль, не знайдено вакансій за вашим запитом.' };
      }

      console.log(`✅ Direct search found ${data.length} jobs`);

      const transformedJobs = data.map((job) => ({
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
          (Date.now() - new Date(job.created_at).getTime()) /
            (1000 * 3600 * 24),
        ),
        user_id: job.user_id,
        employerId: job.user_id,
        employerName: job.profiles?.name || job.company,
      }));

      const result = { jobs: transformedJobs, analysis: null };
      
      // Зберігаємо в кеш
      searchCache.set(cacheKey, { data: result, timestamp: Date.now() });
      
      return result;
    } catch (error) {
      console.error('❌ Direct search error:', error);
      return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
    }
  };

  // ОНОВЛЕНИЙ МЕТОД: Пошук з AI (тепер використовує прямий пошук)
  const searchJobsWithAI = async (userQuery) => {
    try {
      console.log('🔍 AI Search started:', userQuery);
      
      // Використовуємо прямий пошук по БД
      const { jobs: allJobs } = await searchJobsDirectly(userQuery);
      
      if (allJobs.length === 0) {
        return {
          jobs: [],
          analysis: 'На жаль, зараз немає вакансій у базі даних.',
        };
      }

      // Парсимо запит користувача
      const parsedQuery = parseUserQuery(userQuery);
      console.log('📊 Parsed query:', parsedQuery);

      // Фільтруємо вакансії
      let filteredJobs = [...allJobs];

      // 1. Фільтр за містом (точніше)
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

      // 2. Фільтр за ключовими словами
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
        console.log(`📊 After salary filter: ${filteredJobs.length} jobs`);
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
        console.log(`📊 After no experience filter: ${filteredJobs.length} jobs`);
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

      // Сортуємо
      filteredJobs.sort((a, b) => {
        if (a.isVip && !b.isVip) return -1;
        if (!a.isVip && b.isVip) return 1;
        if (a.is_top && !b.is_top) return -1;
        if (!a.is_top && b.is_top) return 1;
        return new Date(b.created_at) - new Date(a.created_at);
      });

      // Повертаємо ВСІ знайдені вакансії (не тільки топ-20)
      const results = filteredJobs;

      console.log(`🎯 Final results: ${results.length} jobs`);

      const responseData = {
        jobs: results,
        analysis: null,
        queryInfo: parsedQuery,
      };

      return responseData;
    } catch (error) {
      console.error('❌ AI search error:', error);
      return { jobs: [], analysis: 'Сталася помилка при пошуку.' };
    }
  };

  // Функція парсингу запиту (розширена)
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

    // Розширений список міст (динамічний - будь-яке місто буде знайдено)
    // Але ми не обмежуємося тільки цим списком - він для швидких перевірок
    const commonCities = [
      'прага', 'брно', 'острава', 'пльзень', 'ліберець', 'оломоуц',
      'чеські будейовиці', 'градці кралове', 'пардубиці', 'зілін',
      'кладно', 'мост', 'карвіна', 'фрідек-містек', 'операва',
      'собешлав', 'sobeslav', 'табор', 'tabor', 'чеський крумлов',
      'czech krumlov', 'усти-над-лабем', 'usti nad labem'
    ];

    for (const city of commonCities) {
      if (lowerQuery.includes(city.toLowerCase())) {
        result.cities.push(city);
      }
    }

    // Якщо є слово "місто" або "в", пробуємо витягти назву міста
    const cityPattern = /(?:в|у|місто|м)\s+([а-яіїєґ\s]+?)(?:\s|$)/i;
    const cityMatch = lowerQuery.match(cityPattern);
    if (cityMatch && cityMatch[1] && !result.cities.length) {
      result.cities.push(cityMatch[1].trim());
    }

    // Розширений список ключових слів для робіт
    const professionKeywords = [
      'склад', 'комірник', 'вантажник', 'водій', 'кухар', 'офіціант',
      'бармен', 'прибиральник', 'продавець', 'касир', 'адміністратор',
      'менеджер', 'бухгалтер', 'юрист', 'лікар', 'медсестра', 'санітар',
      'охоронець', 'будівельник', 'електрик', 'сантехнік', 'зварювальник',
      'токар', 'фрезерувальник', 'швачка', 'кравець', 'перукар', 'косметолог',
      'масажист', 'фітнес-тренер', 'вчитель', 'вихователь', 'логіст',
      'експедитор', 'оператор', 'пакувальник', 'сортувальник', 'гриби',  // ← додано "гриби"
      'пакування', 'фасування', 'виробництво', 'завод', 'фабрика'
    ];

    for (const keyword of professionKeywords) {
      if (lowerQuery.includes(keyword)) {
        result.keywords.push(keyword);
      }
    }

    // Парсимо зарплату
    const salaryPatterns = [
      { regex: /(?:від|від)\s*(\d+)/i, multiplier: 1 },
      { regex: /(\d+)\s*(?:крон|кч|kc|kč|kč\/год)/i, multiplier: 1 },
      { regex: /(\d+)\s*€/i, multiplier: 27 },
    ];

    for (const pattern of salaryPatterns) {
      const match = lowerQuery.match(pattern.regex);
      if (match) {
        result.minSalary = parseInt(match[1]) * pattern.multiplier;
        break;
      }
    }

    // Перевіряємо умови
    result.housingRequired = /житло|житлом|з житлом|проживання/.test(lowerQuery);
    result.forCouples = /для пар|пари/.test(lowerQuery);
    result.noExperience = /без досвіду|без досвіду|досвіду не потрібен/.test(lowerQuery);
    result.noLanguage = /без мови|без чеської|мова не потрібна/.test(lowerQuery);

    // Типи контрактів
    if (/hpp|повна офіційна/.test(lowerQuery)) {
      result.contractTypes.push('hpp');
    }
    if (/dpc|через агентуру/.test(lowerQuery)) {
      result.contractTypes.push('dpc');
    }
    if (/dpp|підробіток/.test(lowerQuery)) {
      result.contractTypes.push('dpp');
    }

    return result;
  }

  // 🚀 НОВИЙ МЕТОД: Отримати AI рекомендацію з прямим пошуком
   const getAIRecommendation = async (userQuery, selectedJobs = null) => {
    try {
      console.log('🤖 AI Recommendation requested for:', userQuery);

      let jobsToAnalyze = selectedJobs;
      if (!jobsToAnalyze) {
        // Використовуємо прямий пошук без обмежень
        const searchResult = await searchJobsWithAI(userQuery);
        jobsToAnalyze = searchResult.jobs;
        console.log(`📊 Found ${jobsToAnalyze.length} jobs for analysis`);

        if (jobsToAnalyze.length === 0) {
          // Спробуємо пошук без фільтрів
          const allJobsResult = await searchJobsDirectly('');
          if (allJobsResult.jobs.length > 0) {
            return `😔 За вашим запитом "${userQuery}" не знайдено точних збігів.\n\nАле ось загальні вакансії, які можуть вас зацікавити:\n\n${formatJobsSimple(allJobsResult.jobs.slice(0, 5))}\n\n💡 Порада: Спробуйте змінити критерії пошуку (наприклад, інше місто або простішу професію).`;
          }
          return '😔 На жаль, не знайдено вакансій за вашим запитом. Спробуйте змінити критерії пошуку (наприклад, інше місто або нижчу зарплату).';
        }
      }

      // 🔥 СУВОРА ФІЛЬТРАЦІЯ: залишаємо ТІЛЬКИ точні збіги
      let exactMatchJobs = jobsToAnalyze;
      
      // Якщо в запиті є ключові слова "гриби" або "пакування" - фільтруємо жорстко
      const lowerQuery = userQuery.toLowerCase();
      if (lowerQuery.includes('гриби') || lowerQuery.includes('пакування')) {
        exactMatchJobs = jobsToAnalyze.filter(job => {
          const title = (job.title || '').toLowerCase();
          const description = (job.description || '').toLowerCase();
          // Шукаємо ТІЛЬКИ вакансії з цими словами
          return title.includes('гриб') || 
                 title.includes('пакування') || 
                 description.includes('гриб') || 
                 description.includes('пакування');
        });
        
        console.log(`📊 Strict filter: ${jobsToAnalyze.length} -> ${exactMatchJobs.length} exact matches`);
        
        // Якщо точних збігів немає, але є інші - показуємо повідомлення
        if (exactMatchJobs.length === 0 && jobsToAnalyze.length > 0) {
          const otherJobsList = jobsToAnalyze.slice(0, 3).map(job => 
            `• **${job.title}** - ${job.city}`
          ).join('\n');
          return `😔 За запитом "${userQuery}" не знайдено точних збігів.\n\nЗнайдені інші вакансії:\n${otherJobsList}\n\n💡 Спробуйте уточнити запит: "пакування грибів Собешлав" або "робота на грибному виробництві"`;
        }
        
        jobsToAnalyze = exactMatchJobs;
      }

      // Беремо топ-5 для аналізу (тільки найрелевантніші)
      const limitedJobs = jobsToAnalyze.slice(0, 5);
      
      // Якщо знайдено більше 5, додаємо посилання на "показати всі"
      const hasMore = jobsToAnalyze.length > 5;

      // Формуємо інформацію про вакансії з HTML посиланнями
      const jobsInfo = limitedJobs
        .map((job, index) => {
          const slug = (job.title || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const jobUrl = `${window.location.origin}/job/${job.id}/${slug}`;

          return `
${index + 1}. **${job.title || 'Без назви'}** - ${job.company || 'Компанія'}
   📍 Місто: ${job.city || 'не вказано'}
   💰 Зарплата: ${job.salary || 'не вказано'}
   📋 Тип: ${getContractTypeText(job.contractType)}
   🏠 Житло: ${job.housing === 'provide' ? '✅ надається' : job.housing === 'help' ? '🟡 допомога' : '❌ не надається'}
   👫 Для пар: ${job.couples ? '✅ так' : '❌ ні'}
   📅 Досвід: ${job.experience === 'without' ? 'не потрібен' : job.experience === 'with' ? 'потрібен' : 'не вказано'}
   🔗 <a href="${jobUrl}" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; text-decoration: underline;">Переглянути вакансію</a>`;
        })
        .join('\n\n');

      const moreInfo = hasMore ? `\n\n... та ще ${jobsToAnalyze.length - 5} вакансій.` : '';

      const prompt = `ТИ - ПРОФЕСІЙНИЙ КОНСУЛЬТАНТ З ПОШУКУ РОБОТИ В ЧЕХІЇ.
ВІДПОВІДАЙ ТІЛЬКИ УКРАЇНСЬКОЮ МОВОЮ.
НЕ ВИГАДУЙ ВАКАНСІЇ - ТІЛЬКИ ЗІ СПИСКУ НИЖЧЕ.
НЕ ДОДАВАЙ ІНШІ ВАКАНСІЇ, ЯКЩО ВОНИ НЕ В СПИСКУ.

КОРИСТУВАЧ ШУКАЄ: "${userQuery}"

ОСЬ РЕАЛЬНІ ВАКАНСІЇ З БАЗИ ДАНИХ (${limitedJobs.length} шт.):

${jobsInfo}
${moreInfo}

ЗАВДАННЯ:
1. ПОКАЖИ ТІЛЬКИ ті вакансії, які НАЙКРАЩЕ відповідають запиту "${userQuery}"
2. Якщо користувач шукає "пакування грибів" - покажи ТІЛЬКИ вакансії зі словами "гриби" або "пакування" в назві
3. НЕ ПОКАЗУЙ вакансії "склад", "магазини", "книги", якщо вони не мають відношення до запиту
4. Якщо в списку є точний збіг - покажи його першим
5. Максимум 3 вакансії у відповіді

ФОРМАТ ВІДПОВІДІ (HTML ПОСИЛАННЯ ОБОВ'ЯЗКОВО!):
🔥 **Знайдені вакансії за вашим запитом:**

**1. [НАЗВА ВАКАНСІЇ] - [КОМПАНІЯ]**
📍 Місто: [МІСТО]
💰 Зарплата: [ЗАРПЛАТА]
🏠 Житло: [ТАК/НІ]
💡 Чому підходить: [ОДНИМ РЕЧЕННЯМ]
<a href="[ПОВНЕ ПОСИЛАННЯ]" target="_blank" style="color: #4F46E5; text-decoration: underline;">🔗 Переглянути вакансію</a>

[ПОВТОРИ ДЛЯ МАКСИМУМ 3 ВАКАНСІЙ]

${hasMore ? `\n💡 Знайдено ще ${jobsToAnalyze.length - 5} вакансій. Напишіть "показати всі" для повного списку.` : ''}

ВАЖЛИВО:
- НЕ показуй вакансії, які не відповідають запиту
- НЕ використовуй англійські слова
- HTML ПОСИЛАННЯ обов'язкові, а не Markdown!`;

      console.log('📤 Sending request to AI server...');

      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Server error:', errorData);
        // Якщо AI не відповідає, повертаємо простий список з HTML посиланнями
        return formatJobsSimple(jobsToAnalyze.slice(0, 5));
      }

      const data = await response.json();
      let recommendation = data.recommendation;

      // Додаємо клікабельні посилання (якщо AI їх не зробив)
      const urlRegex = /(https?:\/\/[^\s<]+)/g;
      recommendation = recommendation.replace(urlRegex, (url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; text-decoration: underline; word-break: break-all;">🔗 Переглянути вакансію</a>`;
      });

      // Виправляємо Markdown посилання на HTML (якщо AI помилився)
      const markdownLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
      recommendation = recommendation.replace(markdownLinkRegex, (match, text, url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; text-decoration: underline;">${text}</a>`;
      });

      // Додаємо кнопку "Показати всі" якщо є багато вакансій
      if (jobsToAnalyze.length > 3) {
        const showAllButton = `<br/><br/>
          <button onclick="window.dispatchEvent(new CustomEvent('show-all-jobs', { detail: { query: '${userQuery.replace(/'/g, "\\'")}' } }))" 
                  style="background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; border: none; padding: 8px 16px; border-radius: 12px; cursor: pointer; font-size: 13px; font-weight: 500; margin-top: 8px;">
            🔍 Показати всі ${jobsToAnalyze.length} вакансій
          </button>`;
        recommendation += showAllButton;
      }

      return recommendation;
    } catch (error) {
      console.error('❌ AI recommendation error:', error);
      // Fallback: показуємо прості вакансії з HTML посиланнями
      const fallbackResult = await searchJobsDirectly(userQuery);
      if (fallbackResult.jobs.length > 0) {
        return formatJobsSimple(fallbackResult.jobs.slice(0, 5));
      }
      return '😔 Вибачте, зараз не можу отримати рекомендацію. Спробуйте пізніше або перегляньте вакансії на сайті.';
    }
  };

  // Допоміжна функція для форматування текстів контрактів
  function getContractTypeText(type) {
    switch (type) {
      case 'hpp': return 'HPP (повна офіційна)';
      case 'dpc': return 'DPČ (через агентуру)';
      case 'dpp': return 'DPP (підробіток)';
      default: return 'не вказано';
    }
  }

  // Допоміжна функція для простого форматування вакансій
   function formatJobsSimple(jobs) {
    if (!jobs || jobs.length === 0) {
      return '😔 На жаль, не знайдено вакансій.';
    }
    
    const jobsList = jobs.map((job, idx) => {
      const slug = (job.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const url = `${window.location.origin}/job/${job.id}/${slug}`;
      return `
${idx + 1}. **${job.title || 'Без назви'}** - ${job.company || 'Компанія'}
   📍 ${job.city || 'Місто не вказано'} | 💰 ${job.salary || 'з/п не вказана'}
   🏠 ${job.housing === 'provide' ? 'Житло надається' : (job.housing === 'help' ? 'Допомога з житлом' : 'Житло не надається')}
   🔗 <a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; text-decoration: underline;">Переглянути вакансію</a>`;
    }).join('\n\n');
    
    return `🔥 **Знайдені вакансії:**\n\n${jobsList}`;
  }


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
        searchJobsDirectly, // Експортуємо новий метод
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