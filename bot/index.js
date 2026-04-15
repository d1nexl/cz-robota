import TelegramBot from 'node-telegram-bot-api'
import express from 'express'
import { supabase } from './supabase.js'
import { pollNewJobs } from './services/pollNewJobs.js'

const officialChannel = process.env.TELEGRAM_CHANNEL_USERNAME
const token = process.env.TELEGRAM_BOT_TOKEN
const PORT = process.env.PORT || 3000

if (!token) {
  console.error('❌ TELEGRAM_BOT_TOKEN is missing')
  process.exit(1)
}

const bot = new TelegramBot(token, { polling: false })
const userState = new Map()

function getMainMenu(isActive = true) {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: '⚙️ Змінити фільтри', callback_data: 'change_filters' }],
        [{ text: '📋 Мої фільтри', callback_data: 'show_my_filters' }],
        [
          isActive
            ? { text: '🔕 Вимкнути сповіщення', callback_data: 'disable_notifications' }
            : { text: '🔔 Увімкнути сповіщення', callback_data: 'enable_notifications' }
        ]
      ]
    }
  }
}

function getHousingLabel(value) {
  if (value === 'provide') return 'Надається житло'
  if (value === 'help') return 'Допомога з пошуком'
  if (value === 'not') return 'Без житла'
  return 'Не важливо'
}

function getSalaryLabel(value) {
  if (!value) return 'Не важливо'
  return `від ${value} Kč/год`
}

function getBooleanFilterLabel(value) {
  if (value === true) return 'Так'
  if (value === false) return 'Ні'
  return 'Не важливо'
}

async function loadExistingFilters(chatId) {
  const { data } = await supabase
    .from('telegram_subscriptions')
    .select('*')
    .eq('chat_id', chatId)
    .maybeSingle()

  return data || null
}

async function sendCityStep(chatId, messageId = null, mode = 'send') {
  const text = '👋 Обери місто:'

  const options = {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Прага', callback_data: 'city_Прага' }],
        [{ text: 'Брно', callback_data: 'city_Брно' }],
        [{ text: 'Плзень', callback_data: 'city_Плзень' }],
        [{ text: 'Будь-яке', callback_data: 'city_any' }]
      ]
    }
  }

  if (mode === 'edit' && messageId) {
    return bot.editMessageText(text, options)
  }

  return bot.sendMessage(chatId, text, {
    reply_markup: options.reply_markup
  })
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
          [{ text: 'Будь-яка', callback_data: 'industry_any' }]
        ]
      }
    }
  )
}

async function sendHousingStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}
✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}

Чи потрібне житло?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Надається житло', callback_data: 'housing_provide' }],
          [{ text: 'Допомога з пошуком', callback_data: 'housing_help' }],
          [{ text: 'Без житла', callback_data: 'housing_not' }],
          [{ text: 'Не важливо', callback_data: 'housing_any' }]
        ]
      }
    }
  )
}

async function sendSalaryStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}
✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}
✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}

Оберіть мінімальну зарплату:`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: '140+ Kč/год', callback_data: 'salary_140' }],
          [{ text: '160+ Kč/год', callback_data: 'salary_160' }],
          [{ text: '180+ Kč/год', callback_data: 'salary_180' }],
          [{ text: 'Не важливо', callback_data: 'salary_any' }]
        ]
      }
    }
  )
}

async function sendCouplesStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}
✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}
✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}
✅ Зарплата: ${getSalaryLabel(current.salary_min)}

Чи потрібні вакансії для пар?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'couples_true' }],
          [{ text: 'Ні', callback_data: 'couples_false' }],
          [{ text: 'Не важливо', callback_data: 'couples_any' }]
        ]
      }
    }
  )
}

async function sendAdvancesStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}
✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}
✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}
✅ Зарплата: ${getSalaryLabel(current.salary_min)}
✅ Для пар: ${getBooleanFilterLabel(current.couples === 'any' ? null : current.couples === 'true')}

Чи потрібні вакансії з авансами?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'advances_true' }],
          [{ text: 'Ні', callback_data: 'advances_false' }],
          [{ text: 'Не важливо', callback_data: 'advances_any' }]
        ]
      }
    }
  )
}

async function sendInsuranceStep(chatId, messageId, current) {
  return bot.editMessageText(
    `✅ Місто: ${current.city === 'any' ? 'Будь-яке' : current.city}
✅ Галузь: ${current.industry === 'any' ? 'Будь-яка' : current.industry}
✅ Житло: ${getHousingLabel(current.housing === 'any' ? null : current.housing)}
✅ Зарплата: ${getSalaryLabel(current.salary_min)}
✅ Для пар: ${getBooleanFilterLabel(current.couples === 'any' ? null : current.couples === 'true')}
✅ Аванси: ${getBooleanFilterLabel(current.advances === 'any' ? null : current.advances === 'true')}

Чи потрібна медстраховка?`,
    {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Так', callback_data: 'insurance_true' }],
          [{ text: 'Ні', callback_data: 'insurance_false' }],
          [{ text: 'Не важливо', callback_data: 'insurance_any' }]
        ]
      }
    }
  )
}

async function saveSubscription(chatId, current) {
  const cityValue = current.city === 'any' ? null : current.city
  const industryValue = current.industry === 'any' ? null : current.industry
  const housingValue = current.housing === 'any' ? null : current.housing
  const salaryMinValue =
    current.salary_min === 'any' || current.salary_min == null
      ? null
      : Number(current.salary_min)

  const couplesValue =
    current.couples === 'any' || current.couples == null
      ? null
      : current.couples === 'true'

  const advancesValue =
    current.advances === 'any' || current.advances == null
      ? null
      : current.advances === 'true'

  const insuranceValue =
    current.medical_insurance === 'any' || current.medical_insurance == null
      ? null
      : current.medical_insurance === 'true'

  return supabase
    .from('telegram_subscriptions')
    .upsert(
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
        updated_at: new Date().toISOString()
      },
      { onConflict: 'chat_id' }
    )
}

function buildFiltersText(filters) {
  const status = filters.is_active ? 'Увімкнені' : 'Вимкнені'

  return `📋 Твої фільтри:

📍 Місто: ${filters.city || 'Будь-яке'}
🏭 Галузь: ${filters.industry || 'Будь-яка'}
🏠 Житло: ${getHousingLabel(filters.housing)}
💰 Зарплата: ${getSalaryLabel(filters.salary_min)}
👫 Для пар: ${getBooleanFilterLabel(filters.couples)}
💸 Аванси: ${getBooleanFilterLabel(filters.advances)}
🏥 Медстраховка: ${getBooleanFilterLabel(filters.medical_insurance)}
🔔 Сповіщення: ${status}`
}

async function showSavedFilters(chatId) {
  const filters = await loadExistingFilters(chatId)

  if (!filters) {
    await bot.sendMessage(
      chatId,
      'У тебе ще немає збережених фільтрів.\n\nНатисни /start щоб налаштувати сповіщення.'
    )
    return
  }

  await bot.sendMessage(chatId, buildFiltersText(filters), getMainMenu(filters.is_active))
}

async function isUserSubscribed(userId) {
  try {
    const member = await bot.getChatMember(officialChannel, userId)
    const allowedStatuses = ['member', 'administrator', 'creator']
    return allowedStatuses.includes(member.status)
  } catch (error) {
    console.error('Subscription check error:', error.message)
    return false
  }
}

async function sendSubscriptionGate(chatId, messageId = null, mode = 'send') {
  const text = `👋 Привіт!

Я бот Robota-CZ, який надсилає нові вакансії саме за твоїми фільтрами.

Що я вмію:
📍 вакансії по місту
🏭 по галузі
🏠 з житлом або без
💰 по зарплаті
👫 для пар
💸 з авансами
🏥 з медстраховкою

Спочатку підпишись на наш офіційний Telegram-канал, а потім натисни "Перевірити підписку".`

  const replyMarkup = {
    inline_keyboard: [
      [{ text: '📢 Підписатися на канал', url: 'https://t.me/robotacz_cz' }],
      [{ text: '✅ Перевірити підписку', callback_data: 'check_subscription' }]
    ]
  }

  if (mode === 'edit' && messageId) {
    return bot.editMessageText(text, {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: replyMarkup
    })
  }

  return bot.sendMessage(chatId, text, {
    reply_markup: replyMarkup
  })
}

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id
  const username = msg.from.username || null
  const telegramUserId = msg.from.id

  await supabase.from('telegram_users').upsert({
    chat_id: chatId,
    username
  })

  userState.set(chatId, {})
  const subscribed = await isUserSubscribed(telegramUserId)

  if (!subscribed) {
    await sendSubscriptionGate(chatId)
    return
  }

  await sendCityStep(chatId)
})

bot.onText(/\/myfilters/, async (msg) => {
  await showSavedFilters(msg.chat.id)
})

bot.onText(/\/stop/, async (msg) => {
  const chatId = msg.chat.id

  const { error } = await supabase
    .from('telegram_subscriptions')
    .update({
      is_active: false,
      updated_at: new Date().toISOString()
    })
    .eq('chat_id', chatId)

  if (error) {
    console.error('Error disabling notifications:', error)
    await bot.sendMessage(chatId, '❌ Не вдалося вимкнути сповіщення')
    return
  }

  await bot.sendMessage(chatId, '🔕 Сповіщення вимкнено.', getMainMenu(false))
})

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id
  const data = query.data
  const messageId = query.message.message_id

  try {
    if (data === 'check_subscription') {
      const telegramUserId = query.from.id
      const subscribed = await isUserSubscribed(telegramUserId)

      if (!subscribed) {
        await bot.answerCallbackQuery(query.id, {
          text: 'Спочатку підпишись на канал',
          show_alert: true
        })
        return
      }

      userState.set(chatId, {})
      await sendCityStep(chatId, messageId, 'edit')
      await bot.answerCallbackQuery(query.id, {
        text: 'Підписку підтверджено'
      })
      return
    }

    if (!userState.has(chatId)) {
      userState.set(chatId, {})
    }

    const current = userState.get(chatId)

    if (data === 'change_filters') {
      userState.set(chatId, {})
      await sendCityStep(chatId, messageId, 'edit')
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data === 'show_my_filters') {
      const filters = await loadExistingFilters(chatId)

      if (!filters) {
        await bot.editMessageText(
          'У тебе ще немає збережених фільтрів.\n\nНатисни /start щоб налаштувати сповіщення.',
          {
            chat_id: chatId,
            message_id: messageId
          }
        )
        await bot.answerCallbackQuery(query.id)
        return
      }

      await bot.editMessageText(buildFiltersText(filters), {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: getMainMenu(filters.is_active).reply_markup
      })

      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data === 'disable_notifications') {
      const { error } = await supabase
        .from('telegram_subscriptions')
        .update({
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('chat_id', chatId)

      if (error) {
        console.error(error)
        await bot.answerCallbackQuery(query.id, {
          text: 'Не вдалося вимкнути сповіщення'
        })
        return
      }

      const filters = await loadExistingFilters(chatId)

      await bot.editMessageText(
        filters ? buildFiltersText({ ...filters, is_active: false }) : '🔕 Сповіщення вимкнено.',
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getMainMenu(false).reply_markup
        }
      )

      await bot.answerCallbackQuery(query.id, {
        text: 'Сповіщення вимкнено'
      })
      return
    }

    if (data === 'enable_notifications') {
      const { error } = await supabase
        .from('telegram_subscriptions')
        .update({
          is_active: true,
          updated_at: new Date().toISOString()
        })
        .eq('chat_id', chatId)

      if (error) {
        console.error(error)
        await bot.answerCallbackQuery(query.id, {
          text: 'Не вдалося увімкнути сповіщення'
        })
        return
      }

      const filters = await loadExistingFilters(chatId)

      if (!filters) {
        await sendCityStep(chatId, messageId, 'edit')
        await bot.answerCallbackQuery(query.id, { text: 'Спочатку налаштуй фільтри' })
        return
      }

      await bot.editMessageText(buildFiltersText({ ...filters, is_active: true }), {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: getMainMenu(true).reply_markup
      })

      await bot.answerCallbackQuery(query.id, {
        text: 'Сповіщення увімкнено'
      })
      return
    }

    if (data.startsWith('city_')) {
      current.city = data.replace('city_', '')
      userState.set(chatId, current)
      await sendIndustryStep(chatId, messageId, current.city)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('industry_')) {
      current.industry = data.replace('industry_', '')
      userState.set(chatId, current)
      await sendHousingStep(chatId, messageId, current)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('housing_')) {
      current.housing = data.replace('housing_', '')
      userState.set(chatId, current)
      await sendSalaryStep(chatId, messageId, current)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('salary_')) {
      current.salary_min = data.replace('salary_', '')
      userState.set(chatId, current)
      await sendCouplesStep(chatId, messageId, current)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('couples_')) {
      current.couples = data.replace('couples_', '')
      userState.set(chatId, current)
      await sendAdvancesStep(chatId, messageId, current)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('advances_')) {
      current.advances = data.replace('advances_', '')
      userState.set(chatId, current)
      await sendInsuranceStep(chatId, messageId, current)
      await bot.answerCallbackQuery(query.id)
      return
    }

    if (data.startsWith('insurance_')) {
      current.medical_insurance = data.replace('insurance_', '')
      userState.set(chatId, current)

      const { error } = await saveSubscription(chatId, current)

      if (error) {
        console.error(error)
        await bot.editMessageText(
          '❌ Помилка при збереженні фільтрів. Спробуй ще раз через /start',
          {
            chat_id: chatId,
            message_id: messageId
          }
        )
        await bot.answerCallbackQuery(query.id)
        return
      }

      const savedFilters = await loadExistingFilters(chatId)

      await bot.editMessageText(
        `🔥 Готово!

${buildFiltersText({ ...savedFilters, is_active: true })}

Тепер я буду надсилати тільки відповідні вакансії.`,
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: getMainMenu(true).reply_markup
        }
      )

      await bot.answerCallbackQuery(query.id, {
        text: 'Фільтри збережено'
      })
      return
    }

    await bot.answerCallbackQuery(query.id)
  } catch (error) {
    console.error('Callback query error:', error)

    try {
      await bot.answerCallbackQuery(query.id, {
        text: 'Сталася помилка'
      })
    } catch {}
  }
})

async function startBot() {
  try {
    console.log('🚀 Starting bot...')
    console.log('TELEGRAM_BOT_TOKEN exists:', Boolean(process.env.TELEGRAM_BOT_TOKEN))
    console.log('TELEGRAM_CHANNEL_USERNAME:', officialChannel || 'missing')

    const webhookInfo = await bot.getWebHookInfo()
    console.log('Current webhook info:', webhookInfo)

    if (webhookInfo?.url) {
      console.log('🧹 Removing existing webhook...')
      await bot.deleteWebHook()
      console.log('✅ Webhook removed')
    }

    await bot.startPolling({
      restart: true,
      polling: {
        interval: 1000,
        autoStart: false,
        params: {
          timeout: 10
        }
      }
    })

    console.log('✅ Telegram polling started successfully')
  } catch (error) {
    console.error('❌ Failed to start Telegram polling:', error.message)
    console.error(error)
  }
}

setInterval(async () => {
  try {
    await pollNewJobs(bot)
  } catch (error) {
    console.error('Polling jobs error:', error)
  }
}, 30000)

const app = express()

app.get('/', async (req, res) => {
  res.send('🤖 Bot is running')
})

app.get('/health', async (req, res) => {
  try {
    const webhookInfo = await bot.getWebHookInfo()
    res.json({
      ok: true,
      polling: bot.isPolling(),
      webhook: webhookInfo,
      uptime: process.uptime()
    })
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error.message
    })
  }
})

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`)
  await startBot()
})

process.on('SIGINT', async () => {
  console.log('SIGINT received, stopping bot...')
  try {
    await bot.stopPolling()
  } catch {}
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, stopping bot...')
  try {
    await bot.stopPolling()
  } catch {}
  process.exit(0)
})