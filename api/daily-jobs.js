import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/seo/config.js';
import { jobSource } from '../src/utils/jobSource.js';
import { cityNames, isClosed, isSuitable, loadChanges, rank, toJob } from './_labour.js';

// Щоранку (crons у vercel.json) додає кілька вакансій служби зайнятості від окремого акаунта сайту
// і прибирає ті, які роботодавець уже закрив. Чужих вакансій торкнутись не може: працює з правами цього акаунта.
// Змінні у Vercel: CRON_SECRET, JOBS_ROBOT_EMAIL, JOBS_ROBOT_PASSWORD.

export const config = { maxDuration: 180 };

// Бот на безкоштовному Render: будимо його, щоб нові вакансії пішли людям (бот чекає 10 хвилин)
const BOT = 'https://cz-robota-bot.onrender.com';

// Підсумок тижня й нагадування роботодавцям. Кому писати й чи ввімкнено листи, вирішує база
async function sendLetters() {
  try {
    const result = await supabase('/functions/v1/send-employer-letters', { method: 'POST', body: '{}' });
    console.log(`Employer letters: ${result.sent}`);
  } catch (error) {
    console.error('Employer letters error:', error.message);
  }
}

const PER_DAY = 2;
// Старіші за стільки днів прибираємо самі, щоб на сайті не було неактуального
const KEEP_DAYS = 25;
const DAY = 24 * 60 * 60 * 1000;

async function supabase(path, { token, ...options } = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    signal: AbortSignal.timeout(20000),
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
  });
  if (!response.ok) throw new Error(`Database ${path.split('?')[0]}: ${response.status}`);
  return response.json();
}

// Що прибрати й що додати. own: вакансії цього акаунта
export async function plan(own, now = Date.now()) {
  const changes = await loadChanges(now);
  const ours = own.map((job) => ({ ...job, source: jobSource(job)?.id })).filter((job) => job.source);
  const age = (job) => now - new Date(job.created_at).getTime();
  const remove = ours.filter((job) => {
    const change = changes.get(job.source);
    return age(job) > KEEP_DAYS * DAY || (change && isClosed(change, now));
  });

  // Другий запуск того самого дня нічого не додасть
  const today = new Date(now).toISOString().slice(0, 10);
  const need = PER_DAY - ours.filter((job) => String(job.created_at).startsWith(today)).length;
  const add = [];
  if (need > 0) {
    const published = new Set(ours.map((job) => job.source));
    const fresh = [...changes.values()].filter((item) => isSuitable(item, now) && !published.has(String(item.portalId)));
    const candidates = rank(fresh, await cityNames(), ours.map((job) => job.company));
    // Кілька запасних, якщо якусь не вдасться перекласти
    for (const candidate of candidates.slice(0, need + 4)) {
      if (add.length === need) break;
      const job = await toJob(candidate);
      if (job) add.push(job);
    }
  }
  return { remove, add };
}

export default async function handler(req, res) {
  const { CRON_SECRET, JOBS_ROBOT_EMAIL, JOBS_ROBOT_PASSWORD } = process.env;
  if (!CRON_SECRET || req.headers.authorization !== `Bearer ${CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // Листи не залежать від вакансій служби зайнятості, тому йдуть першими
  await sendLetters();
  if (!JOBS_ROBOT_EMAIL || !JOBS_ROBOT_PASSWORD) return res.status(503).json({ error: 'Account is not set' });

  try {
    const { access_token: token, user } = await supabase('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email: JOBS_ROBOT_EMAIL, password: JOBS_ROBOT_PASSWORD }),
    });
    const mine = `user_id=eq.${user.id}`;
    const own = await supabase(`/rest/v1/jobs?${mine}&select=id,company,description,created_at&order=created_at.desc&limit=500`, { token });
    const { remove, add } = await plan(own);

    if (remove.length) {
      await supabase(`/rest/v1/jobs?${mine}&id=in.(${remove.map((job) => job.id).join(',')})`, { token, method: 'DELETE' });
    }
    if (add.length) {
      const now = new Date().toISOString();
      const rows = add.map((job) => ({
        ...job,
        is_top: false,
        top_at: null,
        user_id: user.id,
        created_at: now,
        updated_at: now,
      }));
      await supabase('/rest/v1/jobs', { token, method: 'POST', body: JSON.stringify(rows) });
    }
    if (add.length) {
      await fetch(BOT, { signal: AbortSignal.timeout(60000) }).catch((error) => console.error('Bot is asleep:', error.message));
    }
    console.log(`Daily jobs: added ${add.length}, removed ${remove.length}`);
    return res.status(200).json({ added: add.length, removed: remove.length });
  } catch (error) {
    console.error('Daily jobs error:', error.message);
    return res.status(500).json({ error: 'Failed' });
  }
}
