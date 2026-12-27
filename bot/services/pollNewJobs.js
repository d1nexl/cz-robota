import { supabase } from '../supabase.js'
import { JOB_FIELDS } from './jobs.js'
import { sendFilteredJob } from './sendFilteredJob.js'

// Старіші за добу не надсилаємо: інакше після перерви людині прийшла б купа старих вакансій одразу
const FRESH = 24 * 60 * 60 * 1000
// Список на сайті оновлюється до 10 хвилин (api/jobs.js). Чекаємо, щоб вакансія вже була там у всіх,
// а роботодавець встиг виправити чи прибрати помилкову
const WAIT = 10 * 60 * 1000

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
  // Спершу лише номери: повні вакансії беремо тільки тоді, коли є що надсилати
  const { data: recent, error } = await supabase
    .from('jobs')
    .select('id')
    .gte('created_at', new Date(Date.now() - FRESH).toISOString())
    .lte('created_at', new Date(Date.now() - WAIT).toISOString())
    .limit(200)

  if (error) {
    console.error('Error loading jobs:', error.message)
    return
  }
  if (!recent?.length) return

  const { data: processedRows, error: processedError } = await supabase
    .from('telegram_processed_jobs')
    .select('job_id')
    .in('job_id', recent.map((job) => job.id))

  if (processedError) {
    console.error('Error loading processed jobs:', processedError.message)
    return
  }

  const processed = new Set((processedRows || []).map((row) => row.job_id))
  const fresh = recent.map((job) => job.id).filter((id) => !processed.has(id))
  if (!fresh.length) return

  // Старіші спочатку, щоб повідомлення йшли в правильному порядку
  const { data: jobs, error: jobsError } = await supabase
    .from('jobs')
    .select(JOB_FIELDS)
    .in('id', fresh)
    .order('created_at', { ascending: true })

  if (jobsError) {
    console.error('Error loading new jobs:', jobsError.message)
    return
  }

  for (const job of jobs) {
    try {
      const { matched, sent } = await sendFilteredJob(bot, job)
      // Позначаємо й ті, що нікому не підійшли: інакше перевіряли б їх щоразу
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
