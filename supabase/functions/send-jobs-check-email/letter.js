// Лист «Чи ще шукаєте людей?». Цей самий файл надсилає функція і показує адмін-панель,
// тому в адмінці видно саме те, що отримає роботодавець.
// Поштові програми не розуміють сучасних стилів, тому тут таблиці й стилі в рядках.

const SITE = 'https://robota-cz.cz';
const LINK = `${SITE}/my-jobs?show=due`;
const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const SHOWN = 5;

const MONTHS = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
];

const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const short = (value, max) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

const plural = (n, one, few, many) => {
  const tens = n % 100;
  const last = n % 10;
  if (tens > 10 && tens < 20) return many;
  if (last === 1) return one;
  return last > 1 && last < 5 ? few : many;
};

const day = (value) => {
  const date = new Date(value);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const SAMPLE = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'name@email.cz',
  name: 'Олена',
  jobs: 7,
  list: [
    { title: 'Оператор виробництва', city: 'Plzeň', date: '2026-09-02' },
    { title: 'Комплектувальник на складі', city: 'Praha', date: '2026-10-14' },
    { title: 'Прибирання офісів', city: 'Brno', date: '2026-11-21' },
  ],
};

// person: { id, email, name, jobs, list: [{ title, city, date }] }
export function jobsCheckLetter({ id, email, name, jobs, list }) {
  const waiting = `${jobs} ${plural(jobs, 'вакансія чекає', 'вакансії чекають', 'вакансій чекають')} на вашу відповідь`;
  const hello = short(name, 40) ? `Вітаємо, ${short(name, 40)}!` : 'Вітаємо!';
  const about =
    jobs === 1
      ? 'Ваша вакансія на сайті вже понад місяць. Підтвердьте, що вона ще актуальна, або видаліть її.'
      : 'Ваші вакансії на сайті вже понад місяць. Підтвердьте, які ще актуальні, а зайві видаліть.';
  const why = 'Так люди не дзвонитимуть вам щодо вже зайнятих місць.';
  const stop = `${SITE}/api/unsubscribe?id=${encodeURIComponent(id)}`;
  const shown = list.slice(0, SHOWN);
  const more = jobs - shown.length;

  const rows = shown
    .map(
      ({ title, city, date }, i) => `
        <tr>
          <td style="${FONT}padding:14px 0;${i ? 'border-top:1px solid #E1EFEA;' : ''}">
            <p style="margin:0;font-size:17px;line-height:23px;font-weight:700;color:#06281F;word-break:break-word;overflow-wrap:anywhere;">${safe(short(title, 80))}</p>
            <p style="margin:3px 0 0;font-size:15px;line-height:21px;color:#48655C;">${city ? `${safe(short(city, 40))}, на` : 'На'} сайті з ${day(date)}</p>
          </td>
        </tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Чи ще шукаєте людей?</title>
<style>
  @media (max-width: 520px) {
    .pad { padding-left: 22px !important; padding-right: 22px !important; }
    .title { font-size: 27px !important; line-height: 32px !important; }
    .clock { width: 76px !important; height: auto !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:#EAF6F1;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${waiting}. Це займе хвилину.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#EAF6F1">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;table-layout:fixed;">

    <tr><td style="padding:0 8px 18px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="padding-right:10px;"><img src="${SITE}/email/logo.png" width="40" alt="" style="display:block;border:0;"></td>
        <td style="${FONT}font-size:20px;font-weight:700;color:#06281F;">Robota-CZ</td>
      </tr></table>
    </td></tr>

    <tr><td class="pad" bgcolor="#04574A" style="padding:34px 36px 36px;border-radius:28px 28px 0 0;background-color:#04574A;background-image:linear-gradient(150deg,#04684F,#053F3A);">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="top" style="${FONT}">
          <h1 class="title" style="margin:0;font-size:32px;line-height:38px;font-weight:800;color:#FFFFFF;">Чи ще шукаєте людей?</h1>
        </td>
        <td valign="top" align="right" width="104" style="padding-left:14px;"><img class="clock" src="${SITE}/email/clock.png" width="96" alt="" style="display:block;border:0;"></td>
      </tr></table>
      <p style="${FONT}margin:16px 0 0;font-size:17px;line-height:26px;color:#D9F5EC;word-break:break-word;overflow-wrap:anywhere;">${safe(hello)} ${about} ${why}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px;"><tr>
        <td align="center" bgcolor="#FFD75E" style="border-radius:18px;background-color:#FFD75E;">
          <a href="${LINK}" style="${FONT}display:block;padding:18px 20px;font-size:18px;line-height:24px;font-weight:700;color:#06281F;text-decoration:none;">Перевірити вакансії</a>
        </td>
      </tr></table>
    </td></tr>

    <tr><td class="pad" bgcolor="#FFFFFF" style="padding:26px 36px 30px;border-radius:0 0 28px 28px;background-color:#FFFFFF;">
      <p style="${FONT}margin:0 0 6px;font-size:15px;line-height:21px;color:#48655C;">${waiting}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}
      </table>
      ${more > 0 ? `<p style="${FONT}margin:4px 0 0;font-size:15px;line-height:21px;font-weight:700;color:#04684F;">І ще ${more}</p>` : ''}
      <p style="${FONT}margin:22px 0 0;padding:16px 18px;border-radius:18px;background-color:#F2FAF7;font-size:15px;line-height:23px;color:#28503F;word-break:break-word;overflow-wrap:anywhere;">Якщо сайт попросить увійти, увійдіть з поштою ${safe(email)}. Забутий пароль можна змінити там само.</p>
    </td></tr>

    <tr><td style="${FONT}padding:22px 20px 0;font-size:14px;line-height:22px;color:#48655C;" align="center">
      Ви отримали цей лист, бо на <a href="${SITE}" style="color:#04684F;">robota-cz.cz</a> є ваші вакансії. Відповідати на нього не потрібно.<br>
      <a href="${stop}" style="color:#04684F;">Більше не надсилати таких листів</a>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    hello,
    '',
    `${about} ${why}`,
    '',
    ...shown.map(({ title, city, date }) => `- ${[short(title, 80), city && short(city, 40)].filter(Boolean).join(', ')} (на сайті з ${day(date)})`),
    ...(more > 0 ? [`І ще ${more}`] : []),
    '',
    `Перевірити вакансії: ${LINK}`,
    '',
    `Якщо сайт попросить увійти, увійдіть з поштою ${email}.`,
    '',
    `Більше не надсилати таких листів: ${stop}`,
  ].join('\n');

  return {
    from: 'Robota-CZ <jobs@robota-cz.cz>',
    to: [email],
    subject: jobs === 1 ? 'Чи ще актуальна ваша вакансія на Robota-CZ?' : 'Чи ще актуальні ваші вакансії на Robota-CZ?',
    html,
    text,
    headers: {
      'List-Unsubscribe': `<${stop}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}
