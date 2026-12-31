import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/seo/config.js';

// «Більше не надсилати таких листів» з листа роботодавцю.
// Відкриття посилання нічого не змінює (його відкривають і антивіруси), відписує лише кнопка
// або кнопка «Відписатися» самої пошти. Вона теж надсилає POST.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const page = (title, text, button = '') => `<!DOCTYPE html>
<html lang="uk"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title} | Robota-CZ</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#EAF6F1;color:#06281F;font-family:"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{width:100%;max-width:460px;padding:36px 30px;border-radius:28px;background:#fff;text-align:center;box-shadow:0 10px 30px -18px rgba(4,90,72,.35)}
img{width:56px}
h1{margin:18px 0 0;font-size:27px;line-height:1.2;letter-spacing:-.02em}
p{margin:12px 0 0;font-size:17px;line-height:1.5;color:#28503F}
button,a{display:block;width:100%;margin-top:24px;padding:17px;border:0;border-radius:18px;background:#04684F;color:#fff;font-family:inherit;font-size:17px;font-weight:700;line-height:1.3;text-decoration:none;cursor:pointer}
button:hover,a:hover{background:#05544A}
button:focus-visible,a:focus-visible{outline:3px solid #FFD75E;outline-offset:3px}
</style></head><body><main><img src="/email/logo.png" alt=""><h1>${title}</h1><p>${text}</p>${button}</main></body></html>`;

const HOME = '<a href="/">На головну</a>';

export default async function handler(req, res) {
  const id = String(req.query?.id || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Referrer-Policy', 'no-referrer');

  const broken = () =>
    res.status(404).send(page('Посилання не працює', 'Відкрийте його ще раз прямо з листа.', HOME));
  if (!UUID.test(id)) return broken();

  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.status(200).send(
      page(
        'Не надсилати таких листів?',
        'Ми більше не надсилатимемо підсумки, нагадування й прохання перевірити старі вакансії. Самі вакансії залишаться на сайті, а лист про кожен новий відгук приходитиме й далі.',
        '<form method="post"><button type="submit">Більше не надсилати</button></form>',
      ),
    );
  }
  if (req.method !== 'POST') return res.status(405).send('');

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/stop_jobs_check_emails`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ letter: id }),
    });
    if (!response.ok) throw new Error(`Database ${response.status}`);
    if (!(await response.json())) return broken();
    return res.status(200).send(page('Готово', 'Таких листів більше не буде.', HOME));
  } catch (error) {
    console.error('Unsubscribe error:', error.message);
    return res.status(500).send(page('Не вийшло', 'Спробуйте ще раз за хвилину.', HOME));
  }
}
