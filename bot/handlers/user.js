import { fileURLToPath } from 'node:url';
import { supabase } from '../supabase.js';
import { channelUrl, gateKeyboard, isChannelMember, loadFilters, saveFilters } from '../services/access.js';
import { EMPTY, FILTERS, TOGGLES, optionOf, valueLabel } from '../services/filters.js';
import { jobButton, jobText } from '../services/jobCard.js';
import { jobsFor } from '../services/jobs.js';

const COVER = fileURLToPath(new URL('../cover.jpg', import.meta.url));

// Кнопки під полем вводу: завжди під рукою, команд пам'ятати не треба
const MENU = { jobs: '🔎 Вакансії', filters: '⚙️ Мої фільтри', alerts: '🔔 Сповіщення', help: '💬 Допомога' };
const menuKeyboard = {
  keyboard: [
    [{ text: MENU.jobs, style: 'success' }, { text: MENU.filters }],
    [{ text: MENU.alerts }, { text: MENU.help }],
  ],
  resize_keyboard: true,
  is_persistent: true,
  input_field_placeholder: 'Оберіть у меню',
};

export const COMMANDS = [
  { command: 'jobs', description: 'Вакансії за моїми фільтрами' },
  { command: 'filters', description: 'Змінити місто, роботу, житло, зарплату' },
  { command: 'alerts', description: 'Увімкнути або вимкнути сповіщення' },
  { command: 'help', description: 'Як працює бот' },
];

// Перші кроки нової людини. Решту фільтрів вона додасть у меню, якщо захоче
const FIRST_STEPS = ['city', 'industry', 'housing'];

const vacancies = (n) => {
  const tens = n % 100;
  const ones = n % 10;
  if (ones === 1 && tens !== 11) return `${n} вакансія`;
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return `${n} вакансії`;
  return `${n} вакансій`;
};

const grid = (buttons, columns = 2) => {
  const rows = [];
  for (let i = 0; i < buttons.length; i += columns) rows.push(buttons.slice(i, i + columns));
  return rows;
};

const HOME = { text: '⚙️ Фільтри', callback_data: 'home' };

export function setupUser(bot) {
  // Надіслати нове повідомлення або змінити те, під яким натиснули кнопку
  async function show(chatId, messageId, text, inline_keyboard) {
    const options = { parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: { inline_keyboard } };
    if (!messageId) return bot.sendMessage(chatId, text, options);
    try {
      return await bot.editMessageText(text, { ...options, chat_id: chatId, message_id: messageId });
    } catch (error) {
      if (/not modified/i.test(error.message)) return null;
      // Старе повідомлення або повідомлення з фото змінити не можна
      return bot.sendMessage(chatId, text, options);
    }
  }

  async function showFilters(chatId, messageId) {
    const filters = await loadFilters(chatId);
    if (!filters) return showStep(chatId, messageId, 0);

    const found = (await jobsFor(filters)).length;
    const chosen = Object.keys(TOGGLES).filter((key) => filters[key] === true);
    const rows = [
      ...Object.keys(FILTERS).map((key) => `${FILTERS[key].icon} ${valueLabel(key, filters[key])}`),
      ...chosen.map((key) => `${TOGGLES[key].icon} ${TOGGLES[key].label}`),
    ];
    const text = [
      '<b>Мої фільтри</b>',
      '',
      `<blockquote>${rows.join('\n')}</blockquote>`,
      '',
      found
        ? `Зараз підходить: <b>${vacancies(found)}</b>.`
        : 'Зараз нічого не підходить. Приберіть один із фільтрів, і вакансій стане більше.',
      filters.is_active
        ? '🔔 Нові вакансії надсилаю одразу.'
        : '🔕 Сповіщення вимкнені, нові вакансії не надсилаю.',
      '',
      'Натисніть на те, що хочете змінити.',
    ].join('\n');

    return show(chatId, messageId, text, [
      ...grid([
        ...Object.keys(FILTERS).map((key) => ({
          text: `${FILTERS[key].icon} ${valueLabel(key, filters[key], true)}`,
          callback_data: `pick:${key}`,
        })),
        ...Object.entries(TOGGLES).map(([key, { label }]) => ({
          text: `${filters[key] === true ? '✅' : '▫️'} ${label}`,
          callback_data: `toggle:${key}`,
        })),
        { text: '↩️ Скинути все', callback_data: 'reset' },
      ]),
      found > 0 && [{ text: `Показати ${vacancies(found)}`, callback_data: 'jobs:0', style: 'success' }],
      [
        filters.is_active
          ? { text: '🔕 Вимкнути сповіщення', callback_data: 'alerts:off' }
          : { text: '🔔 Увімкнути сповіщення', callback_data: 'alerts:on', style: 'primary' },
      ],
    ].filter(Boolean));
  }

  const optionButtons = (key, current, prefix) => {
    const { options, any } = FILTERS[key];
    const mark = (on, label) => (on ? `✅ ${label}` : label);
    const columns = options.some(({ label }) => label.length > 18) ? 1 : 2;
    return [
      ...grid(
        options.map(({ id, label }) => ({
          text: mark(optionOf(key, current)?.id === id, label),
          callback_data: `${prefix}:${key}:${id}`,
        })),
        columns,
      ),
      [{ text: mark(current === null, any), callback_data: `${prefix}:${key}:any` }],
    ];
  };

  async function showOptions(chatId, messageId, key) {
    const filters = (await loadFilters(chatId)) || EMPTY;
    return show(chatId, messageId, `${FILTERS[key].icon} <b>${FILTERS[key].ask}</b>`, [
      ...optionButtons(key, filters[key] ?? null, 'set'),
      [{ text: '← Назад', callback_data: 'home' }],
    ]);
  }

  // Перше налаштування: три короткі запитання
  const showStep = (chatId, messageId, step) => {
    const key = FIRST_STEPS[step];
    return show(
      chatId,
      messageId,
      `Крок ${step + 1} з ${FIRST_STEPS.length}\n\n${FILTERS[key].icon} <b>${FILTERS[key].ask}</b>`,
      optionButtons(key, undefined, 'step'),
    );
  };

  async function showJob(chatId, messageId, index) {
    const filters = await loadFilters(chatId);
    if (!filters) return showStep(chatId, messageId, 0);
    const jobs = await jobsFor(filters);
    if (!jobs.length) return showFilters(chatId, messageId);

    const at = Math.min(Math.max(index, 0), jobs.length - 1);
    const turn = (text, to) => ({ text, callback_data: `jobs:${to}` });
    return show(chatId, messageId, jobText(jobs[at]), [
      [jobButton(jobs[at])],
      jobs.length > 1 && [
        turn('←', at === 0 ? jobs.length - 1 : at - 1),
        { text: `${at + 1} з ${jobs.length}`, callback_data: 'noop' },
        turn('→', at === jobs.length - 1 ? 0 : at + 1),
      ],
      [HOME],
    ].filter(Boolean));
  }

  const showGate = (chatId, messageId) =>
    show(
      chatId,
      messageId,
      '<b>Лишився один крок</b>\n\nПідпишіться на наш канал і поверніться сюди. Бот безкоштовний, канал допомагає нам його розвивати.',
      gateKeyboard.inline_keyboard,
    );

  async function showAlerts(chatId, messageId) {
    const filters = await loadFilters(chatId);
    if (!filters) return showStep(chatId, messageId, 0);
    return show(
      chatId,
      messageId,
      filters.is_active
        ? '🔔 <b>Сповіщення увімкнені</b>\n\nЩойно на сайті з’явиться вакансія за вашими фільтрами, надішлю її сюди.'
        : '🔕 <b>Сповіщення вимкнені</b>\n\nФільтри збережені. Увімкніть, коли знову шукатимете роботу.',
      [
        [
          filters.is_active
            ? { text: '🔕 Вимкнути', callback_data: 'alerts:off:stay' }
            : { text: '🔔 Увімкнути', callback_data: 'alerts:on:stay', style: 'success' },
        ],
        [HOME],
      ],
    );
  }

  const showHelp = (chatId) =>
    show(
      chatId,
      null,
      [
        '<b>Як працює бот</b>',
        '',
        `<b>${MENU.jobs}</b>: усе, що підходить вам зараз. Гортайте стрілками.`,
        `<b>${MENU.filters}</b>: місто, робота, житло, зарплата. Зміни зберігаються одразу.`,
        `<b>${MENU.alerts}</b>: нові вакансії приходять самі, а тут їх можна вимкнути.`,
        '',
        'Телефон роботодавця відкривається на сайті після входу. За роботу ніколи не платіть наперед.',
      ].join('\n'),
      [
        [{ text: 'Відкрити сайт', url: 'https://robota-cz.cz', style: 'success' }],
        [{ text: 'Наш канал', url: channelUrl }],
      ],
    );

  async function start(msg) {
    const chatId = msg.chat.id;
    const { error } = await supabase.from('telegram_users').upsert({
      chat_id: chatId,
      username: msg.from.username || null,
      first_name: msg.from.first_name || null,
      last_name: msg.from.last_name || null,
    }, { onConflict: 'chat_id' });
    if (error) console.error('Save user error:', error.message);

    const caption =
      '<b>Вітаю! Я бот Robota-CZ</b>\n\nНадсилаю вакансії в Чехії, які підходять саме вам: ваше місто, робота, житло й зарплата.';
    const options = { caption, parse_mode: 'HTML', reply_markup: menuKeyboard };
    try {
      await bot.sendPhoto(chatId, COVER, options, { contentType: 'image/jpeg' });
    } catch (photoError) {
      console.error('Cover error:', photoError.message);
      await bot.sendMessage(chatId, caption, { parse_mode: 'HTML', reply_markup: menuKeyboard });
    }

    if ((await isChannelMember(bot, msg.from.id)) === false) return showGate(chatId);
    return showFilters(chatId);
  }

  const open = {
    jobs: (chatId) => showJob(chatId, null, 0),
    filters: (chatId) => showFilters(chatId),
    alerts: (chatId) => showAlerts(chatId),
    help: showHelp,
  };

  const safely = (name, run) => async (msg) => {
    try {
      await run(msg);
    } catch (error) {
      console.error(`${name} error:`, error.message);
      await bot
        .sendMessage(msg.chat.id, 'Не вийшло. Спробуйте ще раз за хвилину.', { reply_markup: menuKeyboard })
        .catch(() => {});
    }
  };

  const command = (names, run) => bot.onText(new RegExp(`^/(?:${names})(?:@\\w+)?(?:\\s|$)`, 'i'), safely(names, run));
  command('start', start);
  command('jobs', (msg) => open.jobs(msg.chat.id));
  command('filters|myfilters|myfilter', (msg) => open.filters(msg.chat.id));
  command('alerts', (msg) => open.alerts(msg.chat.id));
  command('help', (msg) => open.help(msg.chat.id));
  command('stop', async (msg) => {
    if (await loadFilters(msg.chat.id)) await saveFilters(msg.chat.id, { is_active: false });
    await showAlerts(msg.chat.id);
  });

  // Кнопка меню або звичайний текст. true, якщо повідомлення оброблено
  async function onText(msg) {
    if (msg.chat.type !== 'private') return;
    const key = Object.keys(MENU).find((name) => MENU[name] === msg.text.trim());
    if (key) return safely(key, () => open[key](msg.chat.id))(msg);
    return safely('text', () =>
      bot.sendMessage(msg.chat.id, 'Я поки розумію лише кнопки. Оберіть у меню внизу 👇', { reply_markup: menuKeyboard }),
    )(msg);
  }

  // Натискання кнопок під повідомленням. Повертає текст короткої підказки
  async function onButton(query) {
    const chatId = query.message.chat.id;
    const messageId = query.message.message_id;
    const [action, key, value] = query.data.split(':');

    if (action === 'noop') return '';

    if (action === 'check_subscription') {
      if ((await isChannelMember(bot, query.from.id)) === false) return { text: 'Ви ще не підписані на канал', show_alert: true };
      if (await loadFilters(chatId)) await saveFilters(chatId, { is_active: true, channel_gate_sent_at: null });
      await showFilters(chatId, messageId);
      return 'Дякую за підписку!';
    }

    // З повідомлення про нову вакансію відкриваємо поруч, щоб сама вакансія не зникла
    if (action === 'new' && open[key]) {
      await open[key](chatId);
      return '';
    }

    if (action === 'jobs') {
      await showJob(chatId, messageId, Number(key) || 0);
      return '';
    }

    if (action === 'pick' && FILTERS[key]) {
      await showOptions(chatId, messageId, key);
      return '';
    }

    if ((action === 'set' || action === 'step') && FILTERS[key]) {
      const option = FILTERS[key].options.find(({ id }) => id === value);
      if (!option && value !== 'any') return '';
      const isNew = action === 'step' && key === FIRST_STEPS[0];
      await saveFilters(chatId, { ...(isNew && { ...EMPTY, is_active: true }), [key]: option ? option.saved : null });
      const next = FIRST_STEPS.indexOf(key) + 1;
      if (action === 'step' && next < FIRST_STEPS.length) {
        await showStep(chatId, messageId, next);
        return '';
      }
      await showFilters(chatId, messageId);
      return action === 'step' ? 'Готово! Нові вакансії надсилатиму сюди' : 'Збережено';
    }

    if (action === 'toggle' && TOGGLES[key]) {
      const filters = await loadFilters(chatId);
      await saveFilters(chatId, { [key]: filters?.[key] === true ? null : true });
      await showFilters(chatId, messageId);
      return 'Збережено';
    }

    if (action === 'reset') {
      await saveFilters(chatId, EMPTY);
      await showFilters(chatId, messageId);
      return 'Фільтри скинуто';
    }

    if (action === 'alerts') {
      const on = key === 'on';
      if (on && (await isChannelMember(bot, query.from.id)) === false) {
        await showGate(chatId, messageId);
        return '';
      }
      await saveFilters(chatId, { is_active: on });
      await (value === 'stay' ? showAlerts : showFilters)(chatId, messageId);
      return on ? 'Сповіщення увімкнені' : 'Сповіщення вимкнені';
    }

    // home і кнопки зі старих повідомлень бота
    await showFilters(chatId, messageId);
    return '';
  }

  return { onText, onButton };
}
