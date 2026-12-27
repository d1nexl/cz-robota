import { supabase } from '../supabase.js'
import { sendFilteredJob } from './sendFilteredJob.js'

// Старіші за добу не надсилаємо: інакше після перерви людині прийшла б купа старих вакансій одразу
const FRESH = 24 * 60 * 60 * 1000

let busy = false

export async function pollNewJobs(bot) {
  // Попередня розсилка ще триває, друга поруч надіслала б те саме двічі
  if (busy) return
  busy = true
  try {
    await sendNewJobs(bot)
  } finally {
    busy = false
  }
}

async function sendNewJobs(bot) {
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select('*')
    .gte('created_at', new Date(Date.now() - FRESH).toISOString())
    .order('created_at', { ascending: true })
    .limit(200)

  if (error) {
    console.error('Error loading jobs:', error.message)
    return
  }
  if (!jobs?.length) return

  const { data: processedRows, error: processedError } = await supabase
    .from('telegram_processed_jobs')
    .select('job_id')
    .in('job_id', jobs.map((job) => job.id))

  if (processedError) {
    console.error('Error loading processed jobs:', processedError.message)
    return
  }

  const processed = new Set((processedRows || []).map((row) => row.job_id))

  // Старіші спочатку, щоб повідомлення йшли в правильному порядку
  for (const job of jobs.filter((item) => !processed.has(item.id))) {
    try {
      const { matched, sent } = await sendFilteredJob(bot, job)
      // Позначаємо й ті, що нікому не підійшли: інакше перевіряли б їх кожні 30 секунд
      const { error: insertError } = await supabase
        .from('telegram_processed_jobs')
        .insert({ job_id: job.id })
      if (insertError) console.error(`Error marking job ${job.id} as processed:`, insertError.message)
      console.log(`Processed job ${job.id}: matched ${matched}, sent ${sent}`)
    } catch (err) {
      console.error(`Error processing job ${job.id}:`, err.message)
    }
  }
}
