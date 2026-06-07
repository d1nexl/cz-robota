const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

const BOT_AGENTS = [
  'googlebot', 'bingbot', 'slurp', 'duckduckbot',
  'baiduspider', 'yandexbot', 'facebot', 'twitterbot',
  'linkedinbot', 'whatsapp', 'telegrambot'
];

function isBot(userAgent) {
  const ua = (userAgent || '').toLowerCase();
  return BOT_AGENTS.some(bot => ua.includes(bot));
}

export default async function middleware(request) {
  const ua = request.headers.get('user-agent') || '';
  const url = new URL(request.url);
  const pathname = url.pathname;

  const jobMatch = pathname.match(/^\/job\/([a-f0-9-]{36})/);

  if (!isBot(ua) || !jobMatch) {
    return new Response(null, { headers: { 'x-middleware-next': '1' } });
  }

  const jobId = jobMatch[1];

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/jobs?id=eq.${jobId}&select=title,city,salary,company,description&limit=1`,
      {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        }
      }
    );

    const [job] = await res.json();

    if (!job) {
      return new Response(null, { headers: { 'x-middleware-next': '1' } });
    }

    const title = `${job.title} — робота в ${job.city} для українців | Robota-CZ`;
    const description = `Вакансія: ${job.title} в ${job.city}. Зарплата: ${job.salary || 'за домовленістю'}. Роботодавець: ${job.company || 'прямий роботодавець'}. Знайди роботу в Чехії на Robota-CZ.`;
    const canonical = `https://robota-cz.cz/job/${jobId}`;

    const html = `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonical}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Robota-CZ">
</head>
<body>
  <h1>${job.title} в ${job.city}</h1>
  <p>${description}</p>
</body>
</html>`;

    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });

  } catch {
    return new Response(null, { headers: { 'x-middleware-next': '1' } });
  }
}

export const config = {
  matcher: ['/job/:path*']
};