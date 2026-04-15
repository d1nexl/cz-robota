import { findMatchingSubscribers } from './findMatchingSubscribers.js'
import { supabase } from '../supabase.js'

export async function sendFilteredJob(bot, job) {
  const matchedUsers = await findMatchingSubscribers(job)

  if (!matchedUsers.length) {
    console.log('No matching subscribers for this job')
    return
  }

  const text = formatJobMessage(job)

  for (const user of matchedUsers) {
    try {
      const { error: existsError, data: exists } = await supabase
        .from('telegram_job_notifications')
        .select('id')
        .eq('job_id', job.id)
        .eq('chat_id', user.chat_id)
        .maybeSingle()

      if (existsError) {
        console.error('Check existing notification error:', existsError)
        continue
      }

      if (exists) {
        continue
      }

      await bot.sendMessage(user.chat_id, text, {
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      })

      await supabase
        .from('telegram_job_notifications')
        .insert({
          job_id: job.id,
          chat_id: user.chat_id
        })

      console.log(`Job sent to ${user.chat_id}`)
    } catch (error) {
      console.error(`Failed to send job to ${user.chat_id}:`, error.message)
    }
  }
}

function formatJobMessage(job) {
  const title = job.title || 'Нова вакансія'
  const company = job.company || 'Не вказано'
  const city = job.city || 'Не вказано'
  const salary = job.salary || 'Не вказано'
  const schedule = job.schedule || 'Не вказано'
  const industry = job.industry || 'Не вказано'

  const housingMap = {
    provide: 'Надається житло',
    help: 'Допомога з пошуком',
    not: 'Без житла'
  }

  const housing = housingMap[job.housing] || 'Не вказано'
  const url = `https://www.robota-cz.cz/job/${job.id}`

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
  `.trim()
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}