import { supabase } from '../supabase.js';

export const channel = process.env.TELEGRAM_CHANNEL_USERNAME || '';
export const channelUrl = `https://t.me/${channel.replace('@', '')}`;

// true, false або null, коли Telegram не відповів. Через збій зв'язку сповіщення не вимикаємо
export async function isChannelMember(bot, userId) {
  try {
    const member = await bot.getChatMember(channel, userId);
    if (member.status === 'restricted') return member.is_member === true;
    return ['member', 'administrator', 'creator'].includes(member.status);
  } catch (error) {
    console.error('Subscription check failed:', error.message);
    return /user not found|participant_id_invalid/i.test(error.message) ? false : null;
  }
}

export const gateKeyboard = {
  inline_keyboard: [
    [{ text: 'Підписатися на канал', url: channelUrl, style: 'primary' }],
    [{ text: 'Я підписався', callback_data: 'check_subscription', style: 'success' }],
  ],
};

export async function loadFilters(chatId) {
  const { data, error } = await supabase
    .from('telegram_subscriptions')
    .select('*')
    .eq('chat_id', chatId)
    .maybeSingle();
  if (error) throw new Error(`Filters: ${error.message}`);
  return data || null;
}

export async function saveFilters(chatId, change) {
  const { error } = await supabase
    .from('telegram_subscriptions')
    .upsert({ chat_id: chatId, ...change, updated_at: new Date().toISOString() }, { onConflict: 'chat_id' });
  if (error) throw new Error(`Save filters: ${error.message}`);
}
