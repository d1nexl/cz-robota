import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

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
    let data = [];
    let error = null;

    // 🔥 СПРОБА 1: Full Text Search через FTS колонку
    const ftsResult = await supabase
      .from('jobs')
      .select(`*, profiles(name)`)
      .textSearch('fts', query, {
        type: 'websearch',
        config: 'english',
      })
      .limit(50);

    if (!ftsResult.error && ftsResult.data && ftsResult.data.length > 0) {
      data = ftsResult.data;
      console.log(`✅ FTS found ${data.length} jobs`);
    } else {
      // 🔥 СПРОБА 2: ILIKE fallback якщо FTS не дало результатів
      console.log('⚠️ FTS empty or error, falling back to ILIKE search');

      const words = query
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .slice(0, 3); // Беремо перші 3 слова

      if (words.length === 0) {
        // Якщо слів нема — повертаємо всі свіжі вакансії
        const fallback = await supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .order('created_at', { ascending: false })
          .limit(50);

        data = fallback.data || [];
        error = fallback.error;
      } else {
        // Шукаємо по першому ключовому слову в title та description
        const keyword = words[0];
        const fallback = await supabase
          .from('jobs')
          .select(`*, profiles(name)`)
          .or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%,city.ilike.%${keyword}%`)
          .order('created_at', { ascending: false })
          .limit(50);

        data = fallback.data || [];
        error = fallback.error;
        console.log(`✅ ILIKE found ${data.length} jobs for keyword: ${keyword}`);
      }
    }

    if (error) {
      console.error('❌ Supabase error:', error);
      return res.status(500).json({ error });
    }

    // 🔥 SMART SORT: VIP → TOP → новіші
    const sorted = (data || []).sort((a, b) => {
      if (a.is_vip && !b.is_vip) return -1;
      if (!a.is_vip && b.is_vip) return 1;
      if (a.is_top && !b.is_top) return -1;
      if (!a.is_top && b.is_top) return 1;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    // 🔥 ТРАНСФОРМАЦІЯ — той самий формат що в JobsContext
    function extractSalaryNumber(salaryString) {
      if (!salaryString) return null;
      const numbers = salaryString.toString().match(/\d+/g);
      if (!numbers) return null;
      return parseInt(numbers[0], 10);
    }

    const transformedJobs = sorted.slice(0, 30).map((job) => ({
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

    return res.status(200).json({ jobs: transformedJobs });
  } catch (err) {
    console.error('❌ Server error:', err);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
}
