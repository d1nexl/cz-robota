import { supabase } from '../supabase.js';
import { gateKeyboard, isChannelMember } from './access.js';
import { findMatchingSubscribers } from './findMatchingSubscribers.js';
import { jobButton, jobText } from './jobCard.js';

const GATE_PAUSE = 12 * 60 * 60 * 1000;

const update = async (chatId, change) => {
  const { error } = await supabase
    .from('telegram_subscriptions')
    .update({ ...change, updated_at: new Date().toISOString() })
    .eq('chat_id', chatId);
  if (error) console.error('Update subscription error:', error.message);
};

// Людина відписалась від каналу: вимикаємо сповіщення й раз на 12 годин можемо нагадати
async function pause(bot, chatId) {
  const { data: sub } = await supabase
    .from('telegram_subscriptions')
    .select('channel_gate_sent_at')
    .eq('chat_id', chatId)
    .maybeSingle();
  const last = sub?.channel_gate_sent_at;
  const remind = !last || Date.now() - new Date(last).getTime() > GATE_PAUSE;

  await update(chatId, { is_active: false, ...(remind && { channel_gate_sent_at: new Date().toISOString() }) });
  if (!remind) return;
  await bot.sendMessage(
    chatId,
    '<b>Є нова вакансія за вашими фільтрами</b>\n\nВи відписались від нашого каналу, тому сповіщення на паузі. Підпишіться знову, і вакансії приходитимуть далі.',
    { parse_mode: 'HTML', reply_markup: gateKeyboard },
  );
}

export async function sendFilteredJob(bot, job) {
  const people = await findMatchingSubscribers(job);
  let sent = 0;

  for (const { chat_id: chatId } of people) {
    try {
      if ((await isChannelMember(bot, chatId)) === false) {
        await pause(bot, chatId);
        continue;
      }

      const { error: checkError, data: already } = await supabase
        .from('telegram_job_notifications')
        .select('id')
        .eq('job_id', job.id)
        .eq('chat_id', chatId)
        .limit(1)
        .maybeSingle();
      if (checkError || already) continue;

      await bot.sendMessage(chatId, jobText(job, '🔔 Нова вакансія для вас'), {
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [
            [jobButton(job)],
            [
              { text: '🔎 Усі вакансії', callback_data: 'new:jobs' },
              { text: '⚙️ Фільтри', callback_data: 'new:filters' },
            ],
          ],
        },
      });
      sent++;

      const { error } = await supabase
        .from('telegram_job_notifications')
        .insert({ job_id: job.id, chat_id: chatId });
      if (error) console.error('Save notification error:', error.message);
    } catch (error) {
      console.error('Failed to send job:', error.message);
      // Людина заблокувала бота або видалила акаунт
      if (error.response?.statusCode === 403) await update(chatId, { is_active: false });
    }
  }

  return { matched: people.length, sent };
}
