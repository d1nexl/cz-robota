import { findMatchingSubscribers } from './findMatchingSubscribers.js';
import { supabase } from '../supabase.js';

const officialChannel = process.env.TELEGRAM_CHANNEL_USERNAME;
console.log('OFFICIAL CHANNEL:', officialChannel);
console.log(
  'CHANNEL URL:',
  `https://t.me/${officialChannel?.replace('@', '')}`,
);

async function isStillSubscribed(bot, chatId) {
  try {
    const member = await bot.getChatMember(officialChannel, chatId);
    return ['member', 'administrator', 'creator'].includes(member.status);
  } catch (e) {
    console.error('Subscription check failed:', e.message);
    return false;
  }
}

export async function sendFilteredJob(bot, job) {
  const matchedUsers = await findMatchingSubscribers(job);

  if (!matchedUsers.length) {
    console.log('No matching subscribers for this job');
    return { matched: 0, sent: 0 };
  }

  const text = formatJobMessage(job);
  let sent = 0;

  for (const user of matchedUsers) {
    try {
      // 🔥 1. Перевірка підписки
      const subscribed = await isStillSubscribed(bot, user.chat_id);

      if (!subscribed) {
        const { data: sub } = await supabase
          .from('telegram_subscriptions')
          .select('channel_gate_sent_at')
          .eq('chat_id', user.chat_id)
          .maybeSingle();

        const lastGate = sub?.channel_gate_sent_at;
        const now = new Date();

        const shouldSendGate =
          !lastGate || now - new Date(lastGate) > 1000 * 60 * 60 * 12; // 12 годин

        await supabase
          .from('telegram_subscriptions')
          .update({
            is_active: false,
            updated_at: now.toISOString(),
            ...(shouldSendGate && { channel_gate_sent_at: now.toISOString() }),
          })
          .eq('chat_id', user.chat_id);

        if (shouldSendGate) {
          try {
            await bot.sendMessage(
              user.chat_id,
              '❗ Ви більше не підписані на канал.\n\nЩоб знову отримувати вакансії — підпишіться та натисніть "Перевірити підписку".',
              {
                reply_markup: {
                  inline_keyboard: [
                    [
                      {
                        text: '📢 Підписатися',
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
          } catch (e) {
            console.error('Gate send error:', e.message);
          }
        }

        continue;
      }

      // 🔥 2. Перевірка чи вже надсилали
      const { error: existsError, data: exists } = await supabase
        .from('telegram_job_notifications')
        .select('id')
        .eq('job_id', job.id)
        .eq('chat_id', user.chat_id)
        .maybeSingle();

      if (existsError || exists) continue;

      // 🔥 3. Відправка вакансії
      await bot.sendMessage(user.chat_id, text, {
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      });

      await supabase.from('telegram_job_notifications').insert({
        job_id: job.id,
        chat_id: user.chat_id,
      });

      sent++;
    } catch (error) {
      console.error(`Failed to send job to ${user.chat_id}:`, error.message);
    }
  }

  return { matched: matchedUsers.length, sent };
}

function formatJobMessage(job) {
  const title = job.title || 'Нова вакансія';
  const company = job.company || 'Не вказано';
  const city = job.city || 'Не вказано';
  const salary = job.salary || 'Не вказано';
  const schedule = job.schedule || 'Не вказано';

  const industryMap = {
    sklad: 'Склад',
    zavod: 'Завод',
    budivn: 'Будівництво',
    budivnyctvo: 'Будівництво',
    pryb: 'Прибирання',
    kuhnia: 'Кухня',
  };

  const industry = industryMap[job.industry] || job.industry || 'Не вказано';

  const housingMap = {
    provide: 'Надається житло',
    help: 'Допомога з пошуком',
    not: 'Без житла',
  };

  const housing = housingMap[job.housing] || 'Не вказано';
  const url = `https://www.robota-cz.cz/job/${job.id}`;

  return `
<b>🔥 Нова вакансія</b>

<b>${escapeHtml(title)}</b>
🏢 Компанія: ${escapeHtml(company)}
📍 Місто: ${escapeHtml(city)}
🏭 Галузь: ${escapeHtml(industry)}
💰 Зарплата: ${escapeHtml(String(salary))}
🕒 Графік: ${escapeHtml(String(schedule))}
🏠 Житло: ${escapeHtml(housing)}

<a href="${url}">Відкрити вакансію</a>
  `.trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

//test
