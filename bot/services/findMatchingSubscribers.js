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

  return (subs || []).filter((sub) => {
    const cityMatch =
      !sub.city ||
      sub.city.toLowerCase().trim() === String(job.city || '').toLowerCase().trim()

    const industryMatch =
      !sub.industry ||
      sub.industry.toLowerCase().trim() === String(job.industry || '').toLowerCase().trim()

    const housingMatch =
      !sub.housing || sub.housing === job.housing

    const salaryMatch =
      !sub.salary_min || parseSalaryNumber(job.salary) >= sub.salary_min

    const couplesMatch =
      sub.couples === null || sub.couples === job.couples

    const advancesMatch =
      sub.advances === null || sub.advances === job.advances

    const insuranceMatch =
      sub.medical_insurance === null || sub.medical_insurance === job.medical_insurance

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