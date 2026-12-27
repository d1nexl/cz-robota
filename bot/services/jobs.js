import { supabase } from '../supabase.js';
import { fits } from './filters.js';

const FIELDS =
  'id, title, company, city, salary, schedule, industry, housing, housing_payment_type, housing_price, housing_price_period, medical_insurance, advances, couples, description, created_at';
const FRESH = 60 * 1000;

let cache = { at: 0, jobs: [] };

// Список для меню «Вакансії». Хвилину тримаємо в пам'яті, щоб гортання було миттєвим
async function allJobs() {
  if (Date.now() - cache.at < FRESH) return cache.jobs;
  const { data, error } = await supabase
    .from('jobs')
    .select(FIELDS)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Jobs: ${error.message}`);
  cache = { at: Date.now(), jobs: data || [] };
  return cache.jobs;
}

export const jobsFor = async (filters) => (await allJobs()).filter((job) => fits(filters, job));
