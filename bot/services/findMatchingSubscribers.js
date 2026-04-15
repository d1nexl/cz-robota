import { supabase } from '../supabase.js'

function parseSalaryNumber(salary) {
  if (!salary) return 0
  const match = String(salary).match(/\d+/)
  return match ? parseInt(match[0], 10) : 0
}

export async function findMatchingSubscribers(job) {
  const { data: subs, error } = await supabase
    .from('telegram_subscriptions')
    .select(`
      chat_id,
      city,
      industry,
      housing,
      salary_min,
      couples,
      advances,
      medical_insurance,
      is_active
    `)
    .eq('is_active', true)

  if (error) {
    console.error('Error loading telegram subscriptions:', error)
    return []
  }

  console.log('JOB CHECK', {
  id: job.id,
  city: job.city,
  industry: job.industry,
  housing: job.housing,
  salary: job.salary,
  couples: job.couples,
  advances: job.advances,
  medical_insurance: job.medical_insurance
})

const normalizedJob = {
  ...job,
  city: job.city?.trim(),
  industry:
    job.industry === 'sklad' ? 'Склад' :
    job.industry === 'zavod' ? 'Завод' :
    job.industry === 'budivnyctvo' ? 'Будівництво' :
    job.industry?.trim(),
  housing:
    job.housing === 'Надається житло' ? 'provide' :
    job.housing === 'Допомога з пошуком' ? 'help' :
    job.housing === 'Без житла' ? 'not' :
    job.housing,
  couples: job.couples === 'true' ? true : job.couples === 'false' ? false : job.couples,
  advances: job.advances === 'true' ? true : job.advances === 'false' ? false : job.advances,
  medical_insurance: job.medical_insurance === 'true' ? true : job.medical_insurance === 'false' ? false : job.medical_insurance
}

  return (subs || []).filter((sub) => {
  const cityMatch =
  !sub.city ||
  sub.city.toLowerCase().trim() === String(normalizedJob.city || '').toLowerCase().trim()

const industryMatch =
  !sub.industry ||
  sub.industry.toLowerCase().trim() === String(normalizedJob.industry || '').toLowerCase().trim()

const housingMatch =
  !sub.housing || sub.housing === normalizedJob.housing

const salaryMatch =
  !sub.salary_min || parseSalaryNumber(normalizedJob.salary) >= sub.salary_min

const couplesMatch =
  sub.couples === null || sub.couples === normalizedJob.couples

const advancesMatch =
  sub.advances === null || sub.advances === normalizedJob.advances

const insuranceMatch =
  sub.medical_insurance === null || sub.medical_insurance === normalizedJob.medical_insurance

  console.log('SUB MATCH', {
    chat_id: sub.chat_id,
    sub,
    normalizedJob,
    cityMatch,
    industryMatch,
    housingMatch,
    salaryMatch,
    couplesMatch,
    advancesMatch,
    insuranceMatch
  })

  return (
    cityMatch &&
    industryMatch &&
    housingMatch &&
    salaryMatch &&
    couplesMatch &&
    advancesMatch &&
    insuranceMatch
  )
})
}