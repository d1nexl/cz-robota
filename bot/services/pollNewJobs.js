import { supabase } from '../supabase.js'
import { sendFilteredJob } from './sendFilteredJob.js'

export async function pollNewJobs(bot) {
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error('Error loading jobs:', error)
    return
  }

  if (!jobs?.length) {
    return
  }

  const jobIds = jobs.map((job) => job.id)

  const { data: processedRows, error: processedError } = await supabase
    .from('telegram_processed_jobs')
    .select('job_id')
    .in('job_id', jobIds)

  if (processedError) {
    console.error('Error loading processed jobs:', processedError)
    return
  }

  const processedSet = new Set((processedRows || []).map((row) => row.job_id))

  const newJobs = jobs.filter((job) => !processedSet.has(job.id))

  if (!newJobs.length) {
    return
  }

  // Старіші спочатку, щоб повідомлення йшли в правильному порядку
  newJobs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  for (const job of newJobs) {
  try {
    const result = await sendFilteredJob(bot, job)

    // позначаємо як processed тільки після успішної обробки
    // можна навіть завжди, але краще логувати result
    const { error: insertError } = await supabase
      .from('telegram_processed_jobs')
      .insert({ job_id: job.id })

    if (insertError) {
      console.error(`Error marking job ${job.id} as processed:`, insertError)
      continue
    }

    console.log(`Processed job ${job.id}`, result)
  } catch (err) {
    console.error(`Error processing job ${job.id}:`, err)
  }
}
}