// Два листи роботодавцю: «Ваш тиждень на Robota-CZ» і «Людина чекає на відповідь».
// Цей самий файл надсилає функція і показує адмін-панель, тому в адмінці видно саме те, що отримає людина.
// Поштові програми не розуміють сучасних стилів, тому тут таблиці й стилі в рядках.

const SITE = 'https://robota-cz.cz';
const INBOX = `${SITE}/applications/inbox`;
const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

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
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
};

// Нерозривний пробіл: число не відривається від слова
const viewsText = (n) => `${n}\u00a0${plural(n, 'перегляд', 'перегляди', 'переглядів')}`;
const contactsText = (n) => `${n}\u00a0${plural(n, 'людина натиснула', 'людини натиснули', 'людей натиснули')} контакт`;
const applicationsText = (n) => `${n}\u00a0${plural(n, 'відгук', 'відгуки', 'відгуків')}`;
const waitingText = (n) =>
  `${n} ${plural(n, 'людина чекає', 'людини чекають', 'людей чекають')} на вашу відповідь`;

export const SAMPLES = {
  week: {
    id: '00000000-0000-0000-0000-000000000000',
    kind: 'week',
    email: 'name@email.cz',
    name: 'Олена',
    info: {
      views: 148,
      contacts: 12,
      applications: 3,
      waiting: 2,
      jobs: 3,
      list: [
        { title: 'Оператор виробництва', city: 'Plzeň', views: 86, contacts: 7, applications: 2 },
        { title: 'Комплектувальник на складі', city: 'Praha', views: 41, contacts: 5, applications: 1 },
        { title: 'Прибирання офісів', city: 'Brno', views: 21, contacts: 0, applications: 0 },
      ],
    },
  },
  waiting: {
    id: '00000000-0000-0000-0000-000000000000',
    kind: 'waiting',
    email: 'name@email.cz',
    name: 'Олена',
    info: {
      waiting: 2,
      list: [
        { name: 'Андрій', title: 'Оператор виробництва', date: '2026-12-29' },
        { name: 'Наталія', title: 'Комплектувальник на складі', date: '2026-12-28' },
      ],
    },
  },
};

const row = (title, text, i) => `
        <tr>
          <td style="${FONT}padding:14px 0;${i ? 'border-top:1px solid #E1EFEA;' : ''}">
            <p style="margin:0;font-size:17px;line-height:23px;font-weight:700;color:#06281F;word-break:break-word;overflow-wrap:anywhere;">${safe(title)}</p>
            <p style="margin:3px 0 0;font-size:15px;line-height:21px;color:#48655C;word-break:break-word;overflow-wrap:anywhere;">${safe(text)}</p>
          </td>
        </tr>`;

// Спільний вигляд обох листів
function build({ id, email, subject, preview, title, about, stats = '', button, link, caption, rows, more, note }) {
  const stop = `${SITE}/api/unsubscribe?id=${encodeURIComponent(id)}`;

  const html = `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${safe(title)}</title>
<style>
  @media (max-width: 520px) {
    .pad { padding-left: 22px !important; padding-right: 22px !important; }
    .title { font-size: 27px !important; line-height: 32px !important; }
    .number { font-size: 27px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:#EAF6F1;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safe(preview)}</div>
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
      <h1 class="title" style="${FONT}margin:0;font-size:32px;line-height:38px;font-weight:800;color:#FFFFFF;">${safe(title)}</h1>
      <p style="${FONT}margin:14px 0 0;font-size:17px;line-height:26px;color:#D9F5EC;word-break:break-word;overflow-wrap:anywhere;">${safe(about)}</p>${stats}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px;"><tr>
        <td align="center" bgcolor="#FFD75E" style="border-radius:18px;background-color:#FFD75E;">
          <a href="${link}" style="${FONT}display:block;padding:18px 20px;font-size:18px;line-height:24px;font-weight:700;color:#06281F;text-decoration:none;">${button}</a>
        </td>
      </tr></table>
    </td></tr>

    <tr><td class="pad" bgcolor="#FFFFFF" style="padding:26px 36px 30px;border-radius:0 0 28px 28px;background-color:#FFFFFF;">
      <p style="${FONT}margin:0 0 6px;font-size:15px;line-height:21px;color:#48655C;">${safe(caption)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.map(([head, text], i) => row(head, text, i)).join('')}
      </table>
      ${more > 0 ? `<p style="${FONT}margin:4px 0 0;font-size:15px;line-height:21px;font-weight:700;color:#04684F;">І ще ${more}</p>` : ''}
      <p style="${FONT}margin:22px 0 0;padding:16px 18px;border-radius:18px;background-color:#F2FAF7;font-size:15px;line-height:23px;color:#28503F;word-break:break-word;overflow-wrap:anywhere;">${safe(note)}</p>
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
    title,
    '',
    about,
    '',
    caption,
    ...rows.map(([head, line]) => `- ${head}: ${line}`),
    ...(more > 0 ? [`І ще ${more}`] : []),
    '',
    `${button}: ${link}`,
    '',
    note,
    '',
    `Більше не надсилати таких листів: ${stop}`,
  ].join('\n');

  return {
    from: 'Robota-CZ <jobs@robota-cz.cz>',
    to: [email],
    subject,
    html,
    text,
    headers: {
      'List-Unsubscribe': `<${stop}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

const hello = (name) => (short(name, 40) ? `Вітаємо, ${short(name, 40)}!` : 'Вітаємо!');
const signIn = (email) => `Якщо сайт попросить увійти, увійдіть з поштою ${email}. Забутий пароль можна змінити там само.`;

function weekLetter({ id, email, name, info }) {
  const { views, contacts, applications, waiting, jobs, list } = info;
  const results = [
    views > 0 && viewsText(views),
    contacts > 0 && contactsText(contacts),
    applications > 0 && applicationsText(applications),
  ].filter(Boolean);

  // Нулі не показуємо: лише те, що справді було
  const numbers = [
    [views, plural(views, 'перегляд', 'перегляди', 'переглядів')],
    [contacts, plural(contacts, 'натиснула контакт', 'натиснули контакт', 'натиснули контакт')],
    [applications, plural(applications, 'відгук', 'відгуки', 'відгуків')],
  ].filter(([value]) => value > 0);
  const stats = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;table-layout:fixed;"><tr>${numbers
        .map(
          ([value, label]) => `
        <td valign="top" style="${FONT}padding-right:12px;">
          <p class="number" style="margin:0;font-size:36px;line-height:42px;font-weight:800;color:#FFD75E;">${value}</p>
          <p style="margin:2px 0 0;font-size:15px;line-height:20px;color:#D9F5EC;">${label}</p>
        </td>`,
        )
        .join('')}
      </tr></table>`;

  return build({
    id,
    email,
    subject: `Ваш тиждень на Robota-CZ: ${results.at(-1)}`,
    preview: results.join(', '),
    title: 'Ваш тиждень на Robota-CZ',
    about: `${hello(name)} Ось що дали ваші вакансії за останні 7 днів.${waiting > 0 ? ` Зараз ${waitingText(waiting)}.` : ''}`,
    stats,
    button: waiting > 0 ? 'Відповісти людям' : 'Відкрити мої вакансії',
    link: waiting > 0 ? INBOX : `${SITE}/my-jobs`,
    caption: 'За вакансіями',
    rows: list.map((job) => [
      [short(job.title, 80), job.city && short(job.city, 40)].filter(Boolean).join(', '),
      [
        job.views > 0 && viewsText(job.views),
        job.contacts > 0 && contactsText(job.contacts),
        job.applications > 0 && applicationsText(job.applications),
      ].filter(Boolean).join(', '),
    ]),
    more: jobs - list.length,
    note: signIn(email),
  });
}

function waitingLetter({ id, email, name, info }) {
  const { waiting, list } = info;
  return build({
    id,
    email,
    subject: `Robota-CZ: ${waitingText(waiting)}`,
    preview: 'Навіть коротка відповідь допоможе. Це займе хвилину.',
    title: waiting === 1 ? 'Людина чекає на відповідь' : 'Люди чекають на відповідь',
    about: `${hello(name)} На ${waiting === 1 ? 'вашу вакансію відгукнулась людина' : 'ваші вакансії відгукнулись люди'}, але відповіді ще немає. Натисніть «Підходить» або «Не підходить», і ми самі повідомимо ${waiting === 1 ? 'її' : 'їх'}.`,
    button: 'Відповісти',
    link: INBOX,
    caption: 'Хто відгукнувся',
    rows: list.map((person) => [
      short(person.name, 40) || 'Кандидат',
      `${short(person.title, 80)}, ${day(person.date)}`,
    ]),
    more: waiting - list.length,
    note: `Про кожен відгук нагадуємо лише один раз. ${signIn(email)}`,
  });
}

// letter: { id, kind, email, name, info } з бази (employer_letters_take)
export const employerLetter = (letter) => (letter.kind === 'week' ? weekLetter(letter) : waitingLetter(letter));
