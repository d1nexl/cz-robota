import { supabase } from '../supabase.js'

function parseSalaryNumber(salary) {
  if (!salary) return 0
  const match = String(salary).replace(/\s+/g, '').match(/\d+/)
  return match ? parseInt(match[0], 10) : 0
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function normalizeBoolean(value) {
  if (value === true || value === false) return value
  if (value === 'true') return true
  if (value === 'false') return false
  return value ?? null
}

function normalizeIndustry(value) {
  const raw = normalizeText(value)

  if (!raw) return ''

  const map = {
  sklad: 'склад',
  'склад': 'склад',

  zavod: 'завод',
  'завод': 'завод',

  budivn: 'будівництво',
  budivnyctvo: 'будівництво',
  'будівництво': 'будівництво',

  pryb: 'прибирання',
  'прибирання': 'прибирання',

  kuhnia: 'кухня',
  'кухня': 'кухня'
}

  return map[raw] || raw
}

function normalizeHousing(value) {
  const raw = normalizeText(value)

  if (!raw) return ''

  const map = {
    provide: 'provide',
    'надається житло': 'provide',

    help: 'help',
    'допомога з пошуком': 'help',

    not: 'not',
    'без житла': 'not'
  }

  return map[raw] || raw
}

function simplifyCity(value) {
  if (!value) return ''

  let city = normalizeText(value)
    .replace(/[()]/g, ' ')
    .replace(/район|край|область/g, ' ')
    .replace(/-/g, ' ')
    .replace(/[0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  city = city
    .replace(/\bpraha\b/g, 'прага')
    .replace(/\bprague\b/g, 'прага')
    .replace(/\bprag\b/g, 'прага')
    .replace(/\bпрага\b/g, 'прага')

  city = city
    .replace(/\bbrno\b/g, 'брно')
    .replace(/\bбрно\b/g, 'брно')

  city = city
    .replace(/\bplzen\b/g, 'плзень')
    .replace(/\bpilsen\b/g, 'плзень')
    .replace(/\bпльзень\b/g, 'плзень')
    .replace(/\bплзень\b/g, 'плзень')

  return city.trim()
}

function cityMatches(subCity, jobCity) {
  if (!subCity) return true

  const normalizedSubCity = simplifyCity(subCity)
  const normalizedJobCity = simplifyCity(jobCity)

  if (!normalizedSubCity) return true
  if (!normalizedJobCity) return false

  if (normalizedJobCity === normalizedSubCity) return true
  if (normalizedJobCity.includes(normalizedSubCity)) return true
  if (normalizedSubCity.includes(normalizedJobCity)) return true

  return false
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

  const normalizedJob = {
    ...job,
    city: simplifyCity(job.city),
    industry: normalizeIndustry(job.industry),
    housing: normalizeHousing(job.housing),
    salaryNumber: parseSalaryNumber(job.salary),
    couples: normalizeBoolean(job.couples),
    advances: normalizeBoolean(job.advances),
    medical_insurance: normalizeBoolean(job.medical_insurance)
  }

  console.log('JOB CHECK', {
    id: job.id,
    original_city: job.city,
    normalized_city: normalizedJob.city,
    industry: normalizedJob.industry,
    housing: normalizedJob.housing,
    salary: job.salary,
    salaryNumber: normalizedJob.salaryNumber,
    couples: normalizedJob.couples,
    advances: normalizedJob.advances,
    medical_insurance: normalizedJob.medical_insurance
  })

  return (subs || []).filter((sub) => {
    const normalizedSub = {
      ...sub,
      city: simplifyCity(sub.city),
      industry: normalizeIndustry(sub.industry),
      housing: normalizeHousing(sub.housing),
      couples: normalizeBoolean(sub.couples),
      advances: normalizeBoolean(sub.advances),
      medical_insurance: normalizeBoolean(sub.medical_insurance)
    }

    const cityMatch = cityMatches(normalizedSub.city, normalizedJob.city)

    const industryMatch =
      !normalizedSub.industry ||
      normalizedSub.industry === normalizedJob.industry

    const housingMatch =
      !normalizedSub.housing ||
      normalizedSub.housing === normalizedJob.housing

    const salaryMatch =
      !normalizedSub.salary_min ||
      normalizedJob.salaryNumber >= normalizedSub.salary_min

    const couplesMatch =
      normalizedSub.couples === null ||
      normalizedSub.couples === normalizedJob.couples

    const advancesMatch =
      normalizedSub.advances === null ||
      normalizedSub.advances === normalizedJob.advances

    const insuranceMatch =
      normalizedSub.medical_insurance === null ||
      normalizedSub.medical_insurance === normalizedJob.medical_insurance

    console.log('SUB MATCH', {
      chat_id: sub.chat_id,
      sub: normalizedSub,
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