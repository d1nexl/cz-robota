import TelegramBot from 'node-telegram-bot-api';
import express from 'express';
import { supabase } from './supabase.js';
import { COMMANDS, setupUser } from './handlers/user.js';
import { channel } from './services/access.js';
import { valueLabel } from './services/filters.js';
import { escapeHtml } from './services/jobCard.js';
import { pollNewJobs } from './services/pollNewJobs.js';

const token = process.env.TELEGRAM_BOT_TOKEN;
const PORT = process.env.PORT || 3000;
const ADMIN_CHAT_IDS = new Set(
  (process.env.ADMIN_CHAT_IDS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value)),
);

if (!token) {
  console.error('❌ TELEGRAM_BOT_TOKEN is missing');
  process.exit(1);
}

// TELEGRAM_API_URL потрібна лише для перевірки без справжнього Telegram
const bot = new TelegramBot(token, { polling: false, baseApiUrl: process.env.TELEGRAM_API_URL });

// Пишемо лише текст помилки: у самому об'єкті є адреса запиту з ключем бота
bot.on('polling_error', (error) => console.error('❌ POLLING ERROR', error?.code, error?.message));
bot.on('webhook_error', (error) => console.error('❌ WEBHOOK ERROR', error?.message));
bot.on('error', (error) => console.error('❌ BOT ERROR', error?.message));

// Одна невдала відповідь (людина заблокувала бота, Telegram мовчить) не має зупиняти бота для всіх
process.on('unhandledRejection', (error) => {
  console.error('Unhandled error:', error?.message || error);
});

const adminState = new Map();
const ADMIN_USERS_PAGE_SIZE = 8;
const ADMIN_SUBS_PAGE_SIZE = 8;

const isAdminChat = (chatId) => ADMIN_CHAT_IDS.has(Number(chatId));

function truncate(value, maxLength = 22) {
  const str = String(value ?? '');
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 1)}…`;
}

function buildTelegramProfileLink(user) {
  if (user?.username) {
    return `https://t.me/${user.username}`;
  }

  if (user?.chat_id) {
    return `tg://user?id=${user.chat_id}`;
  }

  return null;
}

function buildFullName(user) {
  const parts = [user?.first_name, user?.last_name].filter(Boolean);
  return parts.length ? parts.join(' ') : 'Без імені';
}

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('uk-UA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAdminPanelKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '📊 Статистика', callback_data: 'admin_stats' },
        { text: '👥 Користувачі', callback_data: 'admin_users_0' },
      ],
      [
        { text: '🔔 Активні підписки', callback_data: 'admin_subs_0' },
        { text: '📢 Розсилка', callback_data: 'admin_broadcast' },
      ],
      [{ text: '🔄 Оновити', callback_data: 'admin_refresh' }],
      [{ text: '❌ Закрити', callback_data: 'admin_close' }],
    ],
  };
}

function getAdminBackKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '⬅️ Назад', callback_data: 'admin_home' }],
      [{ text: '❌ Закрити', callback_data: 'admin_close' }],
    ],
  };
}

function getAdminPaginationKeyboard(prefix, page, hasMore) {
  const row = [];

  if (page > 0) {
    row.push({ text: '⬅️ Назад', callback_data: `${prefix}_${page - 1}` });
  }

  if (hasMore) {
    row.push({ text: '➡️ Далі', callback_data: `${prefix}_${page + 1}` });
  }

  return {
    inline_keyboard: [
      row,
      [{ text: '🏠 В меню', callback_data: 'admin_home' }],
      [{ text: '❌ Закрити', callback_data: 'admin_close' }],
    ].filter((buttons) => buttons.length > 0),
  };
}

const getBooleanFilterLabel = (value) => (value === true ? 'Так' : 'Не важливо');

async function getAdminStatsText() {
  const [
    usersTotal,
    usersWithUsername,
    subscriptionsTotal,
    activeSubscriptions,
    inactiveSubscriptions,
    cityLeaders,
    industryLeaders,
  ] = await Promise.all([
    supabase.from('telegram_users').select('*', { count: 'exact', head: true }),
    supabase
      .from('telegram_users')
      .select('*', { count: 'exact', head: true })
      .not('username', 'is', null),
    supabase
      .from('telegram_subscriptions')
      .select('*', { count: 'exact', head: true }),
    supabase
      .from('telegram_subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('telegram_subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', false),
    supabase
      .from('telegram_subscriptions')
      .select('city')
      .not('city', 'is', null)
      .limit(300),
    supabase
      .from('telegram_subscriptions')
      .select('industry')
      .not('industry', 'is', null)
      .limit(300),
  ]);

  const topValue = (rows, key) => {
    const counts = new Map();
    for (const row of rows?.data || []) {
      const value = row?.[key];
      if (!value) continue;
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return '—';
    return `${sorted[0][0]} (${sorted[0][1]})`;
  };

  return [
    '📊 <b>Статистика бота</b>',
    '',
    `👥 Всього користувачів: <b>${usersTotal.count || 0}</b>`,
    `🧾 З username: <b>${usersWithUsername.count || 0}</b>`,
    `🔔 Всього підписок: <b>${subscriptionsTotal.count || 0}</b>`,
    `✅ Активні підписки: <b>${activeSubscriptions.count || 0}</b>`,
    `🔕 Неактивні підписки: <b>${inactiveSubscriptions.count || 0}</b>`,
    '',
    `🏙 Топ місто: <b>${escapeHtml(topValue(cityLeaders, 'city'))}</b>`,
    `🏭 Топ галузь: <b>${escapeHtml(topValue(industryLeaders, 'industry'))}</b>`,
  ].join('\n');
}

async function getAdminUsersText(page = 0) {
  const from = page * ADMIN_USERS_PAGE_SIZE;
  const to = from + ADMIN_USERS_PAGE_SIZE - 1;

  const { data, count, error } = await supabase
    .from('telegram_users')
    .select('chat_id, username, first_name, last_name', { count: 'exact' })
    .order('chat_id', { ascending: false })
    .range(from, to);

  if (error) {
    throw error;
  }

  const rows = data || [];
  const chatIds = rows.map((row) => row.chat_id);

  let subscriptionsMap = new Map();
  if (chatIds.length) {
    const { data: subscriptions } = await supabase
      .from('telegram_subscriptions')
      .select('chat_id, is_active, city, industry, updated_at')
      .in('chat_id', chatIds);

    subscriptionsMap = new Map(
      (subscriptions || []).map((item) => [item.chat_id, item]),
    );
  }

  const lines = [`👥 <b>Користувачі</b>`, '', `Сторінка: <b>${page + 1}</b>`];

  if (!rows.length) {
    lines.push('', 'Немає користувачів.');
  } else {
    rows.forEach((user, index) => {
      const subscription = subscriptionsMap.get(user.chat_id);
      const status = subscription?.is_active ? '✅' : subscription ? '🔕' : '—';
      const username = user.username
        ? `@${escapeHtml(user.username)}`
        : 'без username';
      const fullName = escapeHtml(buildFullName(user));
      const city = subscription?.city
        ? escapeHtml(subscription.city)
        : 'будь-яке';
      const industry = subscription?.industry
        ? escapeHtml(subscription.industry)
        : 'будь-яка';
      const updatedAt = formatDate(subscription?.updated_at);
      const profileLink = buildTelegramProfileLink(user);

      const idLine = profileLink
        ? `${from + index + 1}. <a href="${escapeHtml(profileLink)}"><b>${user.chat_id}</b></a> ${status}`
        : `${from + index + 1}. <b>${user.chat_id}</b> ${status}`;

      lines.push(
        '',
        idLine,
        `🪪 ${fullName}`,
        `👤 ${username}`,
        `📍 ${truncate(city, 18)} | 🏭 ${truncate(industry, 18)}`,
        `🕒 ${escapeHtml(updatedAt)}`,
      );
    });
  }

  const hasMore =
    typeof count === 'number'
      ? to + 1 < count
      : rows.length === ADMIN_USERS_PAGE_SIZE;

  return {
    text: lines.join('\n'),
    hasMore,
  };
}

async function getAdminSubscriptionsText(page = 0) {
  const from = page * ADMIN_SUBS_PAGE_SIZE;
  const to = from + ADMIN_SUBS_PAGE_SIZE - 1;

  const { data, count, error } = await supabase
    .from('telegram_subscriptions')
    .select(
      'chat_id, is_active, city, industry, housing, salary_min, couples, advances, medical_insurance, updated_at',
      { count: 'exact' },
    )
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw error;
  }

  const rows = data || [];
  const chatIds = rows.map((row) => row.chat_id);

  let usersMap = new Map();
  if (chatIds.length) {
    const { data: users } = await supabase
      .from('telegram_users')
      .select('chat_id, username, first_name, last_name')
      .in('chat_id', chatIds);

    usersMap = new Map((users || []).map((item) => [item.chat_id, item]));
  }

  const lines = [
    `🔔 <b>Активні підписки</b>`,
    '',
    `Сторінка: <b>${page + 1}</b>`,
  ];

  if (!rows.length) {
    lines.push('', 'Немає активних підписок.');
  } else {
    rows.forEach((item, index) => {
      const user = usersMap.get(item.chat_id);
      const username = user?.username
        ? `@${escapeHtml(user.username)}`
        : 'без username';
      const fullName = escapeHtml(buildFullName(user));
      const profileLink = buildTelegramProfileLink(user);

      const idLine = profileLink
        ? `${from + index + 1}. <a href="${escapeHtml(profileLink)}"><b>${item.chat_id}</b></a>`
        : `${from + index + 1}. <b>${item.chat_id}</b>`;

      lines.push(
        '',
        idLine,
        `🪪 ${fullName}`,
        `👤 ${username}`,
        `📍 ${escapeHtml(item.city || 'будь-яке')}`,
        `🏭 ${escapeHtml(item.industry || 'будь-яка')}`,
        `🏠 ${escapeHtml(valueLabel('housing', item.housing))}`,
        `💰 ${escapeHtml(valueLabel('salary_min', item.salary_min))}`,
        `👫 ${escapeHtml(getBooleanFilterLabel(item.couples))} | 💸 ${escapeHtml(getBooleanFilterLabel(item.advances))}`,
        `🏥 ${escapeHtml(getBooleanFilterLabel(item.medical_insurance))}`,
        `🕒 ${escapeHtml(formatDate(item.updated_at))}`,
      );
    });
  }

  const hasMore =
    typeof count === 'number'
      ? to + 1 < count
      : rows.length === ADMIN_SUBS_PAGE_SIZE;

  return {
    text: lines.join('\n'),
    hasMore,
  };
}

async function getAdminUserDetailsText(targetChatId) {
  const { data: user, error: userError } = await supabase
    .from('telegram_users')
    .select('chat_id, username, first_name, last_name')
    .eq('chat_id', targetChatId)
    .maybeSingle();

  if (userError) {
    throw userError;
  }

  if (!user) {
    return {
      text: `❌ <b>Користувача не знайдено</b>\n\nID: <code>${targetChatId}</code>`,
      reply_markup: getAdminBackKeyboard(),
    };
  }

  const { data: subscription, error: subError } = await supabase
    .from('telegram_subscriptions')
    .select('*')
    .eq('chat_id', targetChatId)
    .maybeSingle();

  if (subError) {
    throw subError;
  }

  const fullName = escapeHtml(buildFullName(user));
  const username = user.username
    ? `@${escapeHtml(user.username)}`
    : 'без username';
  const profileLink = buildTelegramProfileLink(user);
  const profileLine = profileLink
    ? `<a href="${escapeHtml(profileLink)}">Відкрити профіль</a>`
    : '—';

  const status = subscription
    ? subscription.is_active
      ? '✅ Активна'
      : '🔕 Вимкнена'
    : '— Немає підписки';

  const text = [
    '👤 <b>Деталі користувача</b>',
    '',
    `🆔 <code>${user.chat_id}</code>`,
    `🪪 ${fullName}`,
    `👤 ${username}`,
    `🔗 ${profileLine}`,
    '',
    `🔔 Статус: <b>${status}</b>`,
    `📍 Місто: ${escapeHtml(subscription?.city || 'Будь-яке')}`,
    `🏭 Галузь: ${escapeHtml(subscription?.industry || 'Будь-яка')}`,
    `🏠 Житло: ${escapeHtml(valueLabel('housing', subscription?.housing))}`,
    `💰 Зарплата: ${escapeHtml(valueLabel('salary_min', subscription?.salary_min))}`,
    `👫 Для пар: ${escapeHtml(getBooleanFilterLabel(subscription?.couples))}`,
    `💸 Аванси: ${escapeHtml(getBooleanFilterLabel(subscription?.advances))}`,
    `🏥 Медстраховка: ${escapeHtml(getBooleanFilterLabel(subscription?.medical_insurance))}`,
    `🕒 Оновлено: ${escapeHtml(formatDate(subscription?.updated_at))}`,
  ].join('\n');

  return {
    text,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '⬅️ Назад до користувачів',
            callback_data: 'admin_users_0',
          },
        ],
        [{ text: '🏠 В меню', callback_data: 'admin_home' }],
        [{ text: '❌ Закрити', callback_data: 'admin_close' }],
      ],
    },
  };
}

async function sendBroadcastMessageToAllUsers(text) {
  const { data: users, error } = await supabase
    .from('telegram_users')
    .select('chat_id')
    .order('chat_id', { ascending: false });

  if (error) {
    throw error;
  }

  let success = 0;
  let failed = 0;

  for (const user of users || []) {
    try {
      await bot.sendMessage(user.chat_id, text, {
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      });
      success++;
    } catch (error) {
      failed++;
      console.error(`Broadcast failed for ${user.chat_id}:`, error.message);
    }
  }

  return {
    total: (users || []).length,
    success,
    failed,
  };
}

async function sendAdminPanel(chatId, messageId = null, mode = 'send') {
  const text = [
    '🛠 <b>Адмін-панель</b>',
    '',
    'Тут можна подивитися:',
    '• загальну статистику',
    '• список користувачів',
    '• список активних підписок',
  ].join('\n');

  const options = {
    chat_id: chatId,
    message_id: messageId,
    parse_mode: 'HTML',
    reply_markup: getAdminPanelKeyboard(),
  };

  if (mode === 'edit' && messageId) {
    return bot.editMessageText(text, options);
  }

  return bot.sendMessage(chatId, text, {
    parse_mode: 'HTML',
    reply_markup: getAdminPanelKeyboard(),
  });
}

const user = setupUser(bot);

bot.onText(/^\/cancel/, async (msg) => {
  const chatId = msg.chat.id;

  if (adminState.has(chatId)) {
    adminState.delete(chatId);
    await bot.sendMessage(chatId, '❌ Дію скасовано.');
    return;
  }

  await bot.sendMessage(chatId, 'Немає активної дії для скасування.');
});

bot.onText(/^\/admin_user (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;

  if (!isAdminChat(chatId)) {
    await bot.sendMessage(chatId, '⛔ У тебе немає доступу до адмін-панелі.');
    return;
  }

  const rawValue = match?.[1]?.trim();
  const targetChatId = Number(rawValue);

  if (!rawValue || !Number.isFinite(targetChatId)) {
    await bot.sendMessage(
      chatId,
      '❌ Неправильний формат.\n\nПриклад:\n<code>/admin_user 8617486394</code>',
      { parse_mode: 'HTML' },
    );
    return;
  }

  try {
    const { text, reply_markup } = await getAdminUserDetailsText(targetChatId);

    await bot.sendMessage(chatId, text, {
      parse_mode: 'HTML',
      reply_markup,
    });
  } catch (error) {
    console.error('Admin user details error:', error);
    await bot.sendMessage(chatId, '❌ Не вдалося отримати дані користувача.');
  }
});

bot.onText(/^\/admin(?:@\w+)?$/, async (msg) => {
  const chatId = msg.chat.id;

  if (!isAdminChat(chatId)) {
    await bot.sendMessage(chatId, `⛔ Немає доступу.\nchatId: ${chatId}`);
    return;
  }

  await sendAdminPanel(chatId);
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;

  if (!msg.text) return;
  if (msg.text.startsWith('/')) return;
  const adminAction = isAdminChat(chatId) ? adminState.get(chatId) : null;

  if (!adminAction) {
    await user.onText(msg);
    return;
  }

  if (adminAction.mode === 'broadcast_waiting_text') {
    const broadcastText = msg.text.trim();

    if (!broadcastText) {
      await bot.sendMessage(
        chatId,
        '❌ Текст розсилки порожній. Спробуй ще раз.',
      );
      return;
    }

    adminState.set(chatId, {
      mode: 'broadcast_confirm',
      text: broadcastText,
    });

    try {
      await bot.sendMessage(
        chatId,
        `📨 <b>Підтвердження розсилки</b>\n\nОсь текст, який буде надіслано всім користувачам:\n\n${broadcastText}`,
        {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '✅ Надіслати всім',
                  callback_data: 'admin_broadcast_confirm',
                },
              ],
              [
                {
                  text: '✏️ Ввести інший текст',
                  callback_data: 'admin_broadcast',
                },
              ],
              [{ text: '❌ Скасувати', callback_data: 'admin_broadcast_cancel' }],
            ],
          },
        },
      );
    } catch (error) {
      // Найчастіше це незакритий тег. Тоді розсилка теж не дійшла б ні до кого
      console.error('Broadcast preview error:', error.message);
      adminState.set(chatId, { mode: 'broadcast_waiting_text' });
      await bot.sendMessage(
        chatId,
        '❌ Telegram не прийняв цей текст. Перевірте теги на кшталт <b> і надішліть ще раз.',
      );
    }

    return;
  }
});

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;
  const messageId = query.message.message_id;

  try {
    if (data.startsWith('admin_')) {
      if (!isAdminChat(chatId)) {
        await bot.answerCallbackQuery(query.id, {
          text: 'Немає доступу',
          show_alert: true,
        });
        return;
      }

      if (data === 'admin_broadcast') {
        adminState.set(chatId, {
          mode: 'broadcast_waiting_text',
        });

        await bot.editMessageText(
          '📢 <b>Розсилка</b>\n\nНадішли наступним повідомленням текст, який потрібно розіслати всім користувачам, що запускали бота через /start.\n\n<i>Підтримується HTML форматування Telegram.</i>\n\nЩоб скасувати — надішли /cancel',
          {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [{ text: '⬅️ Назад', callback_data: 'admin_home' }],
                [{ text: '❌ Закрити', callback_data: 'admin_close' }],
              ],
            },
          },
        );

        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data === 'admin_home' || data === 'admin_refresh') {
        await sendAdminPanel(chatId, messageId, 'edit');
        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data === 'admin_broadcast_cancel') {
        adminState.delete(chatId);

        await bot.editMessageText('❌ Розсилку скасовано.', {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getAdminBackKeyboard(),
        });

        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data === 'admin_broadcast_confirm') {
        const adminAction = adminState.get(chatId);

        if (
          !adminAction ||
          adminAction.mode !== 'broadcast_confirm' ||
          !adminAction.text
        ) {
          await bot.answerCallbackQuery(query.id, {
            text: 'Немає тексту для розсилки',
            show_alert: true,
          });
          return;
        }

        // Стираємо одразу: другий натиск не має надіслати все вдруге
        adminState.delete(chatId);
        await bot.answerCallbackQuery(query.id);

        await bot.editMessageText('⏳ Починаю розсилку...', {
          chat_id: chatId,
          message_id: messageId,
        });

        try {
          const result = await sendBroadcastMessageToAllUsers(adminAction.text);

          await bot.sendMessage(
            chatId,
            `✅ <b>Розсилку завершено</b>\n\n👥 Всього користувачів: <b>${result.total}</b>\n📨 Успішно надіслано: <b>${result.success}</b>\n❌ Помилок: <b>${result.failed}</b>`,
            {
              parse_mode: 'HTML',
              reply_markup: getAdminPanelKeyboard(),
            },
          );
        } catch (error) {
          console.error('Broadcast error:', error);

          await bot.sendMessage(chatId, '❌ Помилка під час розсилки.');
        }

        return;
      }

      if (data === 'admin_close') {
        await bot.editMessageText('✅ Адмін-панель закрито.', {
          chat_id: chatId,
          message_id: messageId,
        });
        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data === 'admin_stats') {
        const text = await getAdminStatsText();
        await bot.editMessageText(text, {
          chat_id: chatId,
          message_id: messageId,
          parse_mode: 'HTML',
          reply_markup: getAdminBackKeyboard(),
        });
        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data.startsWith('admin_users_')) {
        const page = Number(data.replace('admin_users_', '')) || 0;
        const { text, hasMore } = await getAdminUsersText(page);
        await bot.editMessageText(text, {
          chat_id: chatId,
          message_id: messageId,
          parse_mode: 'HTML',
          reply_markup: getAdminPaginationKeyboard(
            'admin_users',
            page,
            hasMore,
          ),
        });
        await bot.answerCallbackQuery(query.id);
        return;
      }

      if (data.startsWith('admin_subs_')) {
        const page = Number(data.replace('admin_subs_', '')) || 0;
        const { text, hasMore } = await getAdminSubscriptionsText(page);
        await bot.editMessageText(text, {
          chat_id: chatId,
          message_id: messageId,
          parse_mode: 'HTML',
          reply_markup: getAdminPaginationKeyboard('admin_subs', page, hasMore),
        });
        await bot.answerCallbackQuery(query.id);
        return;
      }
    }

    const answer = await user.onButton(query);
    await bot.answerCallbackQuery(query.id, typeof answer === 'string' ? { text: answer } : answer);
  } catch (error) {
    console.error('Callback query error:', error.message);

    try {
      await bot.answerCallbackQuery(query.id, {
        text: 'Не вийшло. Спробуйте ще раз за хвилину',
        show_alert: true,
      });
    } catch (answerError) {
      console.error('Callback answer error:', answerError.message);
    }
  }
});

// Кнопка «Меню» біля поля вводу й текст, який людина бачить до першого запуску
async function describeBot() {
  await bot.setMyCommands(COMMANDS);
  await bot.setMyShortDescription({
    short_description: 'Вакансії в Чехії за вашими фільтрами: місто, робота, житло, зарплата. Сайт robota-cz.cz',
  });
  await bot.setMyDescription({
    description:
      'Надсилаю вакансії в Чехії, які підходять саме вам.\n\nОберіть місто, роботу й житло. Нові вакансії приходитимуть самі, безкоштовно.\n\nНатисніть «Почати».',
  });
}

async function startBot() {
  try {
    console.log('🚀 Starting bot...');
    const me = await bot.getMe();
    console.log('🤖 BOT INFO:', me);
    console.log(
      'TELEGRAM_BOT_TOKEN exists:',
      Boolean(process.env.TELEGRAM_BOT_TOKEN),
    );
    console.log('TELEGRAM_CHANNEL_USERNAME:', channel || 'missing');
    console.log('ADMIN_CHAT_IDS:', [...ADMIN_CHAT_IDS]);

    const webhookInfo = await bot.getWebHookInfo();
    console.log('Current webhook info:', webhookInfo);

    if (webhookInfo?.url) {
      console.log('🧹 Removing existing webhook...');
      await bot.deleteWebHook();
      console.log('✅ Webhook removed');
    }

    await bot.startPolling({
      restart: true,
      polling: {
        interval: 1000,
        autoStart: false,
        params: {
          timeout: 10,
        },
      },
    });

    console.log('✅ Telegram polling started successfully');
    await describeBot().catch((error) => console.error('Describe bot error:', error.message));
  } catch (error) {
    // Без повтору бот мовчав би до наступного перезапуску
    console.error('❌ Failed to start Telegram polling, trying again in 30 seconds:', error.message);
    setTimeout(startBot, 30 * 1000);
  }
}

setInterval(async () => {
  try {
    await pollNewJobs(bot);
  } catch (error) {
    console.error('Polling jobs error:', error);
  }
}, 2 * 60 * 1000);

// Безкоштовний Render присипляє сервіс після 15 хвилин без запитів, і бот мовчить.
// Тому раз на 10 хвилин відкриваємо власну адресу. 750 безкоштовних годин на місяць вистачає на один сервіс.
const ownUrl = process.env.RENDER_EXTERNAL_URL;
if (ownUrl) {
  setInterval(() => {
    fetch(ownUrl, { signal: AbortSignal.timeout(30000) }).catch((error) =>
      console.error('Keep awake error:', error.message),
    );
  }, 10 * 60 * 1000);
}

const app = express();

app.get('/', async (req, res) => {
  res.send('🤖 Bot is running');
});

app.get('/health', async (req, res) => {
  try {
    const webhookInfo = await bot.getWebHookInfo();
    res.json({
      ok: true,
      polling: bot.isPolling(),
      webhook: webhookInfo,
      uptime: process.uptime(),
      admin_chat_ids_count: ADMIN_CHAT_IDS.size,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
});

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await startBot();
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, stopping bot...');
  try {
    await bot.stopPolling();
  } catch (error) {
    console.error('Stop polling error:', error.message);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, stopping bot...');
  try {
    await bot.stopPolling();
  } catch (error) {
    console.error('Stop polling error:', error.message);
  }
  process.exit(0);
});
