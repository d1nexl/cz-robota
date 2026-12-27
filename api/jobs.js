import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/seo/config.js';
import { isBadBot } from '../src/utils/badBots.js';
import { JOB_FIELDS } from '../src/utils/jobFields.js';

// Список вакансій для всіх відвідувачів. Готову копію тримає Vercel, тому база віддає його раз на кілька хвилин,
// а не кожній людині. Копія свіжа 5 хвилин і ще 5 хвилин показується, поки оновлюється: разом не більше 10.
// На це саме число спирається бот (WAIT у bot/services/pollNewJobs.js) і src/utils/loadJobs.js.
// Якщо база не відповідає, Vercel ще добу віддає останню копію.
const CACHE = 's-maxage=300, stale-while-revalidate=300, stale-if-error=86400';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (isBadBot(req.headers['user-agent'])) return res.status(403).json({ error: 'Forbidden' });

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/jobs?select=${JOB_FIELDS.replace(/\s/g, '')}&order=created_at.desc`,
      {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) throw new Error(`Database: ${response.status}`);
    const jobs = await response.json();
    // Порожній список це майже напевно збій: не даємо йому потрапити в копію
    if (!Array.isArray(jobs) || !jobs.length) throw new Error('Database returned no jobs');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', CACHE);
    return res.status(200).json(jobs);
  } catch (error) {
    console.error('Jobs list error:', error.message);
    return res.status(502).json({ error: 'Jobs are unavailable' });
  }
}
