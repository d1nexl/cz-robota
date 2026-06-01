import TelegramBot from 'node-telegram-bot-api';
import express from 'express';
import { supabase } from './supabase.js';
import { pollNewJobs } from './services/pollNewJobs.js';

const officialChannel = process.env.TELEGRAM_CHANNEL_USERNAME;
console.log('OFFICIAL CHANNEL:', officialChannel);
console.log(
  'CHANNEL URL:',
  `https://t.me/${officialChannel?.replace('@', '')}`,
);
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

const bot = new TelegramBot(token, { polling: false });
bot.on('message', (msg) => {
  console.log('📩 MESSAGE RECEIVED');
  console.log('chatId:', msg.chat.id);
  console.log('from:', msg.from?.username);
  console.log('text:', msg.text);
});

bot.on('callback_query', (query) => {
  console.log('📲 CALLBACK RECEIVED');
  console.log('from:', query.from?.username);
  console.log('data:', query.data);
});

bot.on('polling_error', (error) => {
  console.error('❌ POLLING ERROR');
  console.error(error?.code);
  console.error(error?.message);
  console.error(error);
});

bot.on('webhook_error', (error) => {
  console.error('❌ WEBHOOK ERROR');
  console.error(error);
});

bot.on('error', (error) => {
  console.error('❌ BOT ERROR');
  console.error(error);
});
const userState = new Map();
const adminState = new Map();
const ADMIN_USERS_PAGE_SIZE = 8;
const ADMIN_SUBS_PAGE_SIZE = 8;

function isAdminChat(chatId) {
  console.log('🔍 isAdminChat check:', {
    receivedChatId: chatId,
    receivedChatIdType: typeof chatId,
    receivedChatIdAsNumber: Number(chatId),
    adminSet: [...ADMIN_CHAT_IDS],
    isAdmin: ADMIN_CHAT_IDS.has(Number(chatId))
  });
  return ADMIN_CHAT_IDS.has(Number(chatId));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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

function getMainMenu(isActive = true) {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: '⚙️ Змінити фільтри', callback_data: 'change_filters' }],
        [{ text: '📋 Мої фільтри', callback_data: 'show_my_filters' }],
        [
          isActive
            ? {
                text: '🔕 Вимкнути сповіщення',
                callback_data: 'disable_notifications',
              }
            : {
                text: '🔔 Увімкнути сповіщення',
                callback_data: 'enable_notifications',
              },
        ],
      ],
    },
  };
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

function getHousingLabel(value) {
  if (value === 'provide') return 'Надається житло';
  if (value === 'help') return 'Допомога з пошуком';
  if (value === 'not') return 'Без житла';
  return 'Не важливо';
}

function getSalaryLabel(value) {
  if (!value) return 'Не важливо';
  return `від ${value} Kč/год`;
}

function getBooleanFilterLabel(value) {
  if (value === true) return 'Так';
  if (value === false) return 'Ні';
  return 'Не важливо';
}

async function loadExistingFilters(chatId) {
  const { data } = await supabase
    .from('telegram_subscriptions')
    .select('*')
    .eq('chat_id', chatId)
    .maybeSingle();

  return data || null;
}

async function sendCityStep(chatId, messageId = null, mode = 'send') {
  const text = '👋 Обери місто:';

  const options = {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Прага', callback_data: 'city_Прага' }],
        [{ text: 'Брно', callback_data: 'city_Брно' }],
        [{ text: 'Плзень', callback_data: 'city_Плзень' }],
        [{ text: 'Будь-яке', callback_data: 'city_any' }],
      ],
    },
  };

  if (mode === 'edit' && messageId) {
    return bot.editMessageText(text, options);
  }

  return bot.sendMessage(chatId, text, {
    reply_markup: options.reply_markup,
  });
}

async function sendIndustryStep(chatId, messageId, cityValue) {
  return bot.editMessageText(
    `✅ Місто: ${cityValue === 'any' ? 'Будь-яке' : cityValue}\n\nТепер вибери галузь:`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Склад', callback_data: 'industry_Склад' }],
          [{ text: 'Завод', callback_data: 'industry_Завод' }],
          [{ text: 'Будівництво', callback_data: 'industry_Будівництво' }],
          [{ text: 'Будь-яка', callback_data: 'industry_any' }],
        ],
      },
    },
  );
}

async function sendHousingStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}\n✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}\n\nЧи потрібне житло?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Надається житло', callback_data: 'housing_provide' }],
          [{ text: 'Допомога з пошуком', callback_data: 'housing_help' }],
          [{ text: 'Без житла', callback_data: 'housing_not' }],
          [{ text: 'Не важливо', callback_data: 'housing_any' }],
        ],
      },
    },
  );
}

async function sendSalaryStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}\n✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}\n✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}\n\nОберіть мінімальну зарплату:`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: '140+ Kč/год', callback_data: 'salary_140' }],
          [{ text: '160+ Kč/год', callback_data: 'salary_160' }],
          [{ text: '180+ Kč/год', callback_data: 'salary_180' }],
          [{ text: 'Не важливо', callback_data: 'salary_any' }],
        ],
      },
    },
  );
}

async function sendCouplesStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}\n✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}\n✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}\n✅ Зарплата: ${getSalaryLabel(current.salary_min)}\n\nЧи потрібні вакансії для пар?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'couples_true' }],
          [{ text: 'Ні', callback_data: 'couples_false' }],
          [{ text: 'Не важливо', callback_data: 'couples_any' }],
        ],
      },
    },
  );
}

async function sendAdvancesStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}\n✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}\n✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}\n✅ Зарплата: ${getSalaryLabel(current.salary_min)}\n✅ Для пар: ${getBooleanFilterLabel(current.couples === 'any' ? null : current.couples === 'true')}\n\nЧи потрібні вакансії з авансами?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'advances_true' }],
          [{ text: 'Ні', callback_data: 'advances_false' }],
          [{ text: 'Не важливо', callback_data: 'advances_any' }],
        ],
      },
    },
  );
}

async function sendInsuranceStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}\n✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}\n✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}\n✅ Зарплата: ${getSalaryLabel(current.salary_min)}\n✅ Для пар: ${getBooleanFilterLabel(current.couples === 'any' ? null : current.couples === 'true')}\n✅ Аванси: ${getBooleanFilterLabel(current.advances === 'any' ? null : current.advances === 'true')}\n\nЧи потрібна медстраховка?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'insurance_true' }],
          [{ text: 'Ні', callback_data: 'insurance_false' }],
          [{ text: 'Не важливо', callback_data: 'insurance_any' }],
        ],
      },
    },
  );
}

async function saveSubscription(chatId, current) {
  const cityValue = current.city === 'any' ? null : current.city;
  const industryValue = current.industry === 'any' ? null : current.industry;
  const housingValue = current.housing === 'any' ? null : current.housing;
  const salaryMinValue =
    current.salary_min === 'any' || current.salary_min == null
      ? null
      : Number(current.salary_min);

  const couplesValue =
    current.couples === 'any' || current.couples == null
      ? null
      : current.couples === 'true';

  const advancesValue =
    current.advances === 'any' || current.advances == null
      ? null
      : current.advances === 'true';

  const insuranceValue =
    current.medical_insurance === 'any' || current.medical_insurance == null
      ? null
      : current.medical_insurance === 'true';

  return supabase.from('telegram_subscriptions').upsert(
    {
      chat_id: chatId,
      city: cityValue,
      industry: industryValue,
      housing: housingValue,
      salary_min: salaryMinValue,
      couples: couplesValue,
      advances: advancesValue,
      medical_insurance: insuranceValue,
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'chat_id' },
  );
}

function buildFiltersText(filters) {
  const status = filters.is_active ? 'Увімкнені' : 'Вимкнені';

  return `📋 Твої фільтри:\n\n📍 Місто: ${filters.city || 'Будь-яке'}\n🏭 Галузь: ${filters.industry || 'Будь-яка'}\n🏠 Житло: ${getHousingLabel(filters.housing)}\n💰 Зарплата: ${getSalaryLabel(filters.salary_min)}\n👫 Для пар: ${getBooleanFilterLabel(filters.couples)}\n💸 Аванси: ${getBooleanFilterLabel(filters.advances)}\n🏥 Медстраховка: ${getBooleanFilterLabel(filters.medical_insurance)}\n🔔 Сповіщення: ${status}`;
}

async function showSavedFilters(chatId) {
  const filters = await loadExistingFilters(chatId);

  if (!filters) {
    await bot.sendMessage(
      chatId,
      'У тебе ще немає збережених фільтрів.\n\nНатисни /start щоб налаштувати сповіщення.',
    );
    return;
  }

  await bot.sendMessage(
    chatId,
    buildFiltersText(filters),
    getMainMenu(filters.is_active),
  );
}

async function isUserSubscribed(userId) {
  try {
    const member = await bot.getChatMember(officialChannel, userId);
    const allowedStatuses = ['member', 'administrator', 'creator'];
    return allowedStatuses.includes(member.status);
  } catch (error) {
    console.error('Subscription check error:', error.message);
    return false;
  }
}

async function deactivateSubscription(chatId) {
  const { error } = await supabase
    .from('telegram_subscriptions')
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq('chat_id', chatId);

  if (error) {
    console.error('Deactivate subscription error:', error);
  }
}

async function ensureChannelAccess(chatId, telegramUserId, options = {}) {
  const subscribed = await isUserSubscribed(telegramUserId);

  if (subscribed) {
    return true;
  }

  await deactivateSubscription(chatId);
  userState.delete(chatId);

  if (!options.silent) {
    try {
      await bot.sendMessage(
        chatId,
        '❗ Ви більше не підписані на офіційний канал.\n\nЩоб знову отримувати вакансії за фільтрами, спочатку підпишіться і підтвердіть підписку.',
        {
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '📢 Підписатися на канал',
                  url: `https://t.me/${officialChannel.replace('@', '')}`,
                },
              ],
              [
                {
                  text: '✅ Перевірити підписку',
                  callback_data: 'check_subscription',
                },
              ],
            ],
          },
        },
      );
    } catch (error) {
      console.error('Failed to send re-subscribe message:', error.message);
    }
  }

  return false;
}

async function sendSubscriptionGate(chatId, messageId = null, mode = 'send') {
  const text = `👋 Привіт!\n\nЯ бот Robota-CZ, який надсилає нові вакансії саме за твоїми фільтрами.\n\nЩо я вмію:\n📍 вакансії по місту\n🏭 по галузі\n🏠 з житлом або без\n💰 по зарплаті\n👫 для пар\n💸 з авансами\n🏥 з медстраховкою\n\nСпочатку підпишись на наш офіційний Telegram-канал, а потім натисни "Перевірити підписку".`;

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: '📢 Підписатися на канал',
          url: `https://t.me/${officialChannel.replace('@', '')}`,
        },
      ],
      [{ text: '✅ Перевірити підписку', callback_data: 'check_subscription' }],
    ],
  };

  if (mode === 'edit' && messageId) {
    return bot.editMessageText(text, {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: replyMarkup,
    });
  }

  return bot.sendMessage(chatId, text, {
    reply_markup: replyMarkup,
  });
}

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
        `🏠 ${escapeHtml(getHousingLabel(item.housing))}`,
        `💰 ${escapeHtml(getSalaryLabel(item.salary_min))}`,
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
    `🏠 Житло: ${escapeHtml(getHousingLabel(subscription?.housing))}`,
    `💰 Зарплата: ${escapeHtml(getSalaryLabel(subscription?.salary_min))}`,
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

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const username = msg.from.username || null;
  const firstName = msg.from.first_name || null;
  const lastName = msg.from.last_name || null;
  const telegramUserId = msg.from.id;

  await supabase.from('telegram_users').upsert({
    chat_id: chatId,
    username,
    first_name: firstName,
    last_name: lastName,
  });

  userState.set(chatId, {});
  const subscribed = await isUserSubscribed(telegramUserId);

  if (!subscribed) {
    await sendSubscriptionGate(chatId);
    return;
  }

  await sendCityStep(chatId);
});

bot.onText(/\/myfilters/, async (msg) => {
  await showSavedFilters(msg.chat.id);
});

bot.onText(/\/cancel/, async (msg) => {
  const chatId = msg.chat.id;

  if (adminState.has(chatId)) {
    adminState.delete(chatId);
    await bot.sendMessage(chatId, '❌ Дію скасовано.');
    return;
  }

  await bot.sendMessage(chatId, 'Немає активної дії для скасування.');
});

bot.onText(/\/admin_user (.+)/, async (msg, match) => {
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

bot.onText(/\/admin/, async (msg) => {
  const chatId = msg.chat.id;

  console.log('=================================');
  console.log('📌 /admin COMMAND RECEIVED');
  console.log('chatId from message:', chatId);
  console.log('chatId type:', typeof chatId);
  console.log('ADMIN_CHAT_IDS raw from env:', process.env.ADMIN_CHAT_IDS);
  console.log('ADMIN_CHAT_IDS parsed Set:', [...ADMIN_CHAT_IDS]);
  console.log('ADMIN_CHAT_IDS size:', ADMIN_CHAT_IDS.size);
  console.log('Is admin?', isAdminChat(chatId));
  console.log('=================================');

  if (!isAdminChat(chatId)) {
    await bot.sendMessage(chatId, `⛔ Немає доступу.\nchatId: ${chatId}`);
    return;
  }

  await sendAdminPanel(chatId);
});

bot.onText(/\/stop/, async (msg) => {
  const chatId = msg.chat.id;

  const { error } = await supabase
    .from('telegram_subscriptions')
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq('chat_id', chatId);

  if (error) {
    console.error('Error disabling notifications:', error);
    await bot.sendMessage(chatId, '❌ Не вдалося вимкнути сповіщення');
    return;
  }

  await bot.sendMessage(chatId, '🔕 Сповіщення вимкнено.', getMainMenu(false));
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;

  if (!msg.text) return;
  if (msg.text.startsWith('/')) return;
  if (!isAdminChat(chatId)) return;

  const adminAction = adminState.get(chatId);

  if (!adminAction) return;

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

        await bot.editMessageText('⏳ Починаю розсилку...', {
          chat_id: chatId,
          message_id: messageId,
        });

        try {
          const result = await sendBroadcastMessageToAllUsers(adminAction.text);

          adminState.delete(chatId);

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
          adminState.delete(chatId);

          await bot.sendMessage(chatId, '❌ Помилка під час розсилки.');
        }

        await bot.answerCallbackQuery(query.id);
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

    if (data === 'check_subscription') {
      const telegramUserId = query.from.id;
      const subscribed = await isUserSubscribed(telegramUserId);

      if (!subscribed) {
        await bot.answerCallbackQuery(query.id, {
          text: 'Спочатку підпишись на канал',
          show_alert: true,
        });
        return;
      }

      const existingFilters = await loadExistingFilters(chatId);

      await supabase
        .from('telegram_subscriptions')
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
          channel_gate_sent_at: null,
        })
        .eq('chat_id', chatId);

      if (existingFilters) {
        await bot.editMessageText(
          `✅ Підписку підтверджено.\n\n${buildFiltersText({ ...existingFilters, is_active: true })}`,
          {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: getMainMenu(true).reply_markup,
          },
        );
      } else {
        userState.set(chatId, {});
        await sendCityStep(chatId, messageId, 'edit');
      }
      await bot.answerCallbackQuery(query.id, {
        text: 'Підписку підтверджено',
      });
      return;
    }

    if (!userState.has(chatId)) {
      userState.set(chatId, {});
    }

    const current = userState.get(chatId);

    if (data === 'change_filters') {
      userState.set(chatId, {});
      await sendCityStep(chatId, messageId, 'edit');
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data === 'show_my_filters') {
      const filters = await loadExistingFilters(chatId);

      if (!filters) {
        await bot.editMessageText(
          'У тебе ще немає збережених фільтрів.\n\nНатисни /start щоб налаштувати сповіщення.',
          {
            chat_id: chatId,
            message_id: messageId,
          },
        );
        await bot.answerCallbackQuery(query.id);
        return;
      }

      await bot.editMessageText(buildFiltersText(filters), {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: getMainMenu(filters.is_active).reply_markup,
      });

      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data === 'disable_notifications') {
      const { error } = await supabase
        .from('telegram_subscriptions')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('chat_id', chatId);

      if (error) {
        console.error(error);
        await bot.answerCallbackQuery(query.id, {
          text: 'Не вдалося вимкнути сповіщення',
        });
        return;
      }

      const filters = await loadExistingFilters(chatId);

      await bot.editMessageText(
        filters
          ? buildFiltersText({ ...filters, is_active: false })
          : '🔕 Сповіщення вимкнено.',
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getMainMenu(false).reply_markup,
        },
      );

      await bot.answerCallbackQuery(query.id, {
        text: 'Сповіщення вимкнено',
      });
      return;
    }

    if (data === 'enable_notifications') {
      const telegramUserId = query.from.id;
      const hasAccess = await ensureChannelAccess(chatId, telegramUserId);

      if (!hasAccess) {
        await bot.answerCallbackQuery(query.id, {
          text: 'Спочатку підпишіться на канал',
          show_alert: true,
        });
        return;
      }

      const { error } = await supabase
        .from('telegram_subscriptions')
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('chat_id', chatId);

      if (error) {
        console.error(error);
        await bot.answerCallbackQuery(query.id, {
          text: 'Не вдалося увімкнути сповіщення',
        });
        return;
      }

      const filters = await loadExistingFilters(chatId);

      if (!filters) {
        await sendCityStep(chatId, messageId, 'edit');
        await bot.answerCallbackQuery(query.id, {
          text: 'Спочатку налаштуй фільтри',
        });
        return;
      }

      await bot.editMessageText(
        buildFiltersText({ ...filters, is_active: true }),
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getMainMenu(true).reply_markup,
        },
      );

      await bot.answerCallbackQuery(query.id, {
        text: 'Сповіщення увімкнено',
      });
      return;
    }

    if (data.startsWith('city_')) {
      current.city = data.replace('city_', '');
      userState.set(chatId, current);
      await sendIndustryStep(chatId, messageId, current.city);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('industry_')) {
      current.industry = data.replace('industry_', '');
      userState.set(chatId, current);
      await sendHousingStep(chatId, messageId, current);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('housing_')) {
      current.housing = data.replace('housing_', '');
      userState.set(chatId, current);
      await sendSalaryStep(chatId, messageId, current);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('salary_')) {
      current.salary_min = data.replace('salary_', '');
      userState.set(chatId, current);
      await sendCouplesStep(chatId, messageId, current);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('couples_')) {
      current.couples = data.replace('couples_', '');
      userState.set(chatId, current);
      await sendAdvancesStep(chatId, messageId, current);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('advances_')) {
      current.advances = data.replace('advances_', '');
      userState.set(chatId, current);
      await sendInsuranceStep(chatId, messageId, current);
      await bot.answerCallbackQuery(query.id);
      return;
    }

    if (data.startsWith('insurance_')) {
      current.medical_insurance = data.replace('insurance_', '');
      userState.set(chatId, current);

      const { error } = await saveSubscription(chatId, current);

      if (error) {
        console.error(error);
        await bot.editMessageText(
          '❌ Помилка при збереженні фільтрів. Спробуй ще раз через /start',
          {
            chat_id: chatId,
            message_id: messageId,
          },
        );
        await bot.answerCallbackQuery(query.id);
        return;
      }

      const savedFilters = await loadExistingFilters(chatId);

      await bot.editMessageText(
        `🔥 Готово!\n\n${buildFiltersText({ ...savedFilters, is_active: true })}\n\nТепер я буду надсилати тільки відповідні вакансії.`,
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getMainMenu(true).reply_markup,
        },
      );

      await bot.answerCallbackQuery(query.id, {
        text: 'Фільтри збережено',
      });
      return;
    }

    await bot.answerCallbackQuery(query.id);
  } catch (error) {
    console.error('Callback query error:', error);

    try {
      await bot.answerCallbackQuery(query.id, {
        text: 'Сталася помилка',
      });
    } catch {}
  }
});

async function startBot() {
  try {
    console.log('🚀 Starting bot...');
    const me = await bot.getMe();
    console.log('🤖 BOT INFO:', me);
    console.log(
      'TELEGRAM_BOT_TOKEN exists:',
      Boolean(process.env.TELEGRAM_BOT_TOKEN),
    );
    console.log('TELEGRAM_CHANNEL_USERNAME:', officialChannel || 'missing');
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
  } catch (error) {
    console.error('❌ Failed to start Telegram polling:', error.message);
    console.error(error);
  }
}

setInterval(async () => {
  try {
    await pollNewJobs(bot);
  } catch (error) {
    console.error('Polling jobs error:', error);
  }
}, 30000);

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
  } catch {}
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, stopping bot...');
  try {
    await bot.stopPolling();
  } catch {}
  process.exit(0);
});
