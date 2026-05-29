import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ─────────────────────────────────────────────
// ДОПОМІЖНІ ФУНКЦІЇ ДЛЯ ЗАРПЛАТИ
// ─────────────────────────────────────────────
function extractSalaryNumber(salaryString) {
  if (!salaryString) return null;
  const numbers = salaryString.toString().match(/\d+/g);
  if (!numbers) return null;
  return parseInt(numbers[0], 10);
}

function getSalaryUnit(salaryString) {
  if (!salaryString) return null;
  const str = salaryString.toString().toLowerCase();
  if (str.includes('/год') || str.includes('kč/год') || str.includes('крон/год')) {
    return 'hour';
  }
  if (str.includes('/міс') || str.includes('kč/міс') || str.includes('крон/міс') || str.includes('/month')) {
    return 'month';
  }
  return null;
}

function parseSalaryQuery(query) {
  const str = query.toLowerCase();
  
  // Патерни для різних форматів
  const patterns = {
    minHourly: [
      /від\s*(\d+)\s*крон\/год/i,
      /від\s*(\d+)\s*kč\/год/i,
      /від\s*(\d+)\s*крон\s*на\s*годину/i,
      /більше\s*(\d+)\s*крон\/год/i,
      />\s*(\d+)\s*kč\/год/i,
      /від\s*(\d+)\s*год/i,
      /(\d+)\s*крон\/год\s*і\s*більше/i,
      /мінімум\s*(\d+)\s*крон\/год/i,
    ],
    maxHourly: [
      /до\s*(\d+)\s*крон\/год/i,
      /не\s*більше\s*(\d+)\s*крон\/год/i,
      /<\s*(\d+)\s*kč\/год/i,
    ],
    exactHourly: [
      /рівно\s*(\d+)\s*крон\/год/i,
      /(\d+)\s*крон\/год/i,
    ],
    minMonthly: [
      /від\s*(\d+)\s*крон\/міс/i,
      /від\s*(\d+)\s*kč\/міс/i,
      /від\s*(\d+)\s*тис/i,
      /(\d+)\s*тисяч\s*крон/i,
      /більше\s*(\d+)\s*крон\/міс/i,
    ],
    rangeHourly: [
      /від\s*(\d+)\s*до\s*(\d+)\s*крон\/год/i,
      /(\d+)-(\d+)\s*крон\/год/i,
    ],
  };

  // Діапазон (від X до Y)
  for (const pattern of patterns.rangeHourly) {
    const match = str.match(pattern);
    if (match) {
      return { 
        type: 'range', 
        unit: 'hour',
        minHourly: parseInt(match[1], 10), 
        maxHourly: parseInt(match[2], 10) 
      };
    }
  }

  // Мінімальна годинна
  for (const pattern of patterns.minHourly) {
    const match = str.match(pattern);
    if (match) {
      return { type: 'min', unit: 'hour', value: parseInt(match[1], 10) };
    }
  }

  // Максимальна годинна
  for (const pattern of patterns.maxHourly) {
    const match = str.match(pattern);
    if (match) {
      return { type: 'max', unit: 'hour', value: parseInt(match[1], 10) };
    }
  }

  // Точна годинна
  for (const pattern of patterns.exactHourly) {
    const match = str.match(pattern);
    if (match && !str.includes('від') && !str.includes('до')) {
      return { type: 'exact', unit: 'hour', value: parseInt(match[1], 10) };
    }
  }

  // Мінімальна місячна
  for (const pattern of patterns.minMonthly) {
    const match = str.match(pattern);
    if (match) {
      let value = parseInt(match[1], 10);
      // Якщо "50 тис" -> 50000
      if (str.includes('тис') || str.includes('тисяч')) {
        value = value * 1000;
      }
      return { type: 'min', unit: 'month', value: value };
    }
  }

  return null;
}

function filterBySalary(jobs, salaryQuery) {
  if (!salaryQuery) return jobs;

  return jobs.filter(job => {
    const salaryValue = extractSalaryNumber(job.salary);
    if (!salaryValue) return false;

    const jobUnit = getSalaryUnit(job.salary);
    
    // Конвертуємо для порівняння (якщо треба)
    let comparableValue = salaryValue;
    let queryValue = salaryQuery.value;
    
    if (salaryQuery.unit === 'hour' && jobUnit === 'month') {
      // Місячна зарплата / 160 годин ≈ годинна ставка
      comparableValue = Math.round(salaryValue / 160);
    } else if (salaryQuery.unit === 'month' && jobUnit === 'hour') {
      // Годинна * 160 ≈ місячна
      comparableValue = salaryValue * 160;
      queryValue = salaryQuery.value;
    }

    switch (salaryQuery.type) {
      case 'min':
        return comparableValue >= queryValue;
      case 'max':
        return comparableValue <= queryValue;
      case 'exact':
        return Math.abs(comparableValue - queryValue) <= 10; // +/-10 Kč
      case 'range':
        if (salaryQuery.unit === 'hour') {
          return comparableValue >= salaryQuery.minHourly && 
                 comparableValue <= salaryQuery.maxHourly;
        }
        return true;
      default:
        return true;
    }
  });
}

// ─────────────────────────────────────────────
// ОСНОВНИЙ HANDLER
// ─────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'No query provided' });
  }

  try {
    // Парсимо зарплатний запит
    const salaryFilter = parseSalaryQuery(query);
    console.log('💰 Salary filter:', salaryFilter);

    let data = [];
    let error = null;

    // Видаляємо зарплатні терміни з пошукового запиту для FTS
    let searchQuery = query;
    if (salaryFilter) {
      // Прибираємо зарплатну частину з пошуку
      searchQuery = query
        .replace(/від\s*\d+\s*крон\/год/i, '')
        .replace(/від\s*\d+\s*kč\/год/i, '')
        .replace(/більше\s*\d+\s*крон\/год/i, '')
        .replace(/\d+\s*крон\/год/i, '')
        .replace(/до\s*\d+\s*крон\/год/i, '')
        .replace(/від\s*\d+\s*до\s*\d+\s*крон\/год/i, '')
        .replace(/від\s*\d+\s*крон\/міс/i, '')
        .replace(/від\s*\d+\s*kč\/міс/i, '')
        .trim();
      
      // Якщо після видалення залишилось порожньо — шукаємо всі
      if (!searchQuery) {
        searchQuery = 'робота';
      }
    }

    console.log('🔍 Search query (without salary):', searchQuery);

    // 🔥 FTS ПОШУК
    const ftsResult = await supabase
      .from('jobs')
      .select(`*, profiles(name)`)
      .textSearch('fts', searchQuery, {
        type: 'websearch',
        config: 'simple',
      })
      .limit(100); // Більше ліміт, бо потім фільтруємо

    if (!ftsResult.error && ftsResult.data && ftsResult.data.length > 0) {
      data = ftsResult.data;
      console.log(`✅ FTS found ${data.length} jobs`);
    } else {
      // 🔥 ILIKE FALLBACK
      console.log('⚠️ FTS empty, falling back to ILIKE');
      const words = searchQuery
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .slice(0, 3);

      if (words.length === 0) {
        const fallback = await supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .order('created_at', { ascending: false })
          .limit(100);
        data = fallback.data || [];
        error = fallback.error;
      } else {
        const keyword = words[0];
        const fallback = await supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%,city.ilike.%${keyword}%`)
          .order('created_at', { ascending: false })
          .limit(100);
        data = fallback.data || [];
        error = fallback.error;
        console.log(`✅ ILIKE found ${data.length} jobs`);
      }
    }

    if (error) {
      console.error('❌ Supabase error:', error);
      return res.status(500).json({ error });
    }

    // 🔥 ФІЛЬТРАЦІЯ ЗА ЗАРПЛАТОЮ
    let filteredJobs = data;
    if (salaryFilter) {
      filteredJobs = filterBySalary(data, salaryFilter);
      console.log(`💰 Salary filter: ${data.length} → ${filteredJobs.length} jobs`);
      
      // Якщо після фільтрації нічого не знайшли — спробуємо пом'якшити умови
      if (filteredJobs.length === 0 && salaryFilter.type === 'min') {
        // Шукаємо на 20% нижче
        const softerFilter = { ...salaryFilter, value: Math.floor(salaryFilter.value * 0.8) };
        filteredJobs = filterBySalary(data, softerFilter);
        console.log(`💰 Softer filter (${softerFilter.value}): found ${filteredJobs.length} jobs`);
      }
    }

    // 🔥 SMART SORT: VIP → TOP → новіші → висока зарплата
    const sorted = (filteredJobs || []).sort((a, b) => {
      // VIP вперед
      if (a.is_vip && !b.is_vip) return -1;
      if (!a.is_vip && b.is_vip) return 1;
      // TOP вперед
      if (a.is_top && !b.is_top) return -1;
      if (!a.is_top && b.is_top) return 1;
      // Сортуємо за зарплатою (якщо є)
      const salaryA = extractSalaryNumber(a.salary) || 0;
      const salaryB = extractSalaryNumber(b.salary) || 0;
      if (salaryA !== salaryB) return salaryB - salaryA;
      // За датою
      return new Date(b.created_at) - new Date(a.created_at);
    });

    // 🔥 ТРАНСФОРМАЦІЯ
    const transformedJobs = sorted.slice(0, 50).map((job) => ({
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
    }));

    // Додаємо інформацію про фільтр у відповідь
    return res.status(200).json({ 
      jobs: transformedJobs,
      meta: {
        totalFound: data.length,
        afterSalaryFilter: filteredJobs.length,
        salaryFilter: salaryFilter,
        searchQuery: searchQuery,
      }
    });
  } catch (err) {
    console.error('❌ Server error:', err);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
}