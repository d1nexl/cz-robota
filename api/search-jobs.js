import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// 🔥 Витяг мінімальної зарплати з тексту запиту
function extractSalaryFromQuery(query) {
  const match = query.match(/\d+/g);
  if (!match) return null;
  return parseInt(match[0], 10);
}

// 🔥 Витяг числа з зарплати вакансії
function extractSalaryNumber(salaryString) {
  if (!salaryString) return null;
  const numbers = salaryString.toString().match(/\d+/g);
  if (!numbers) return null;
  return parseInt(numbers[0], 10);
}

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
    const salaryMin = extractSalaryFromQuery(query);
    console.log('💰 Parsed salary filter:', salaryMin);

    let data = [];
    let error = null;

    // =========================
    // 🔥 SUPABASE QUERY BUILDER
    // =========================
    let queryBuilder = supabase
      .from('jobs')
      .select(`*, profiles(name)`);

    // 🔥 ФІЛЬТР ПО ЗАРПЛАТІ (КЛЮЧОВЕ ВИПРАВЛЕННЯ)
    if (salaryMin) {
      queryBuilder = queryBuilder.gte('salary_value', salaryMin);
    }

    // =========================
    // 🔥 FULL TEXT SEARCH
    // =========================
    const ftsResult = await queryBuilder
      .textSearch('fts', query, {
        type: 'websearch',
        config: 'simple',
      })
      .limit(50);

    if (!ftsResult.error && ftsResult.data && ftsResult.data.length > 0) {
      data = ftsResult.data;
      console.log(`✅ FTS found ${data.length} jobs`);
    } else {
      console.log('⚠️ FTS empty → fallback ILIKE');

      const words = query
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .slice(0, 3);

      if (words.length === 0) {
        const fallback = await supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .order('created_at', { ascending: false })
          .limit(50);

        data = fallback.data || [];
        error = fallback.error;
      } else {
        const keyword = words[0];

        let fallbackQuery = supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .or(
            `title.ilike.%${keyword}%,description.ilike.%${keyword}%,city.ilike.%${keyword}%`
          )
          .order('created_at', { ascending: false });

        if (salaryMin) {
          fallbackQuery = fallbackQuery.gte('salary_value', salaryMin);
        }

        const fallback = await fallbackQuery.limit(50);

        data = fallback.data || [];
        error = fallback.error;

        console.log(`✅ ILIKE found ${data.length} jobs`);
      }
    }

    if (error) {
      console.error('❌ Supabase error:', error);
      return res.status(500).json({ error });
    }

    // =========================
    // 🔥 SORT (VIP → TOP → NEW)
    // =========================
    const sorted = (data || []).sort((a, b) => {
      if (a.is_vip && !b.is_vip) return -1;
      if (!a.is_vip && b.is_vip) return 1;
      if (a.is_top && !b.is_top) return -1;
      if (!a.is_top && b.is_top) return 1;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    // =========================
    // 🔥 TRANSFORM
    // =========================
    const transformedJobs = sorted.slice(0, 30).map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      city: job.city,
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

      medical_insurance: job.medical_insurance,
      advances: job.advances,
      couples: job.couples,
      gender_audience: job.gender_audience,
      remote: job.remote,
      industry: job.industry,

      image_url: job.image_url || null,
      isVip: job.is_vip || false,
      is_top: job.is_top || false,

      views: job.views ?? 0,
      created_at: job.created_at,

      days_old: Math.floor(
        (Date.now() - new Date(job.created_at).getTime()) /
          (1000 * 3600 * 24)
      ),

      employerName: job.profiles?.name || job.company,
    }));

    return res.status(200).json({ jobs: transformedJobs });
  } catch (err) {
    console.error('❌ Server error:', err);
    return res.status(500).json({
      error: 'Server error',
      message: err.message,
    });
  }
}