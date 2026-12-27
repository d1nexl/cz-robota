import { supabase } from '../supabase.js'
import { fits } from './filters.js'

export async function findMatchingSubscribers(job) {
  const { data: subs, error } = await supabase
    .from('telegram_subscriptions')
    .select('chat_id, city, industry, housing, salary_min, couples, advances, medical_insurance')
    .eq('is_active', true)

  // Помилка бази це не «нікому не підходить»: вакансію треба спробувати ще раз
  if (error) throw new Error(`Subscriptions: ${error.message}`)

  return (subs || []).filter((sub) => fits(sub, job))
}
