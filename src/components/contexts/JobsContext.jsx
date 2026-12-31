import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { fetchRow } from '../../utils/fetchRow';
import { JOB_FIELDS } from '../../utils/jobFields';
import { loadJobs } from '../../utils/loadJobs';

const JobsContext = createContext();

function transformJob(job) {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    city: job.city,
    normalized_city: job.normalized_city || null,
    salary: job.salary,
    schedule: job.schedule,
    tags: job.tags || [],
    contacts: job.contacts || [],
    description: job.description || '',
    contract_type: job.contract_type,
    contractType: job.contract_type,
    work_type: job.work_type,
    workType: job.work_type,
    experience: job.experience,
    language: job.language,
    housing: job.housing,
    housing_payment_type: job.housing_payment_type || null,
    housing_price: job.housing_price ?? null,
    housing_price_period: job.housing_price_period || null,
    housing_note: job.housing_note || null,
    medical_insurance: job.medical_insurance,
    advances: job.advances,
    couples: job.couples,
    gender_audience: job.gender_audience,
    remote: job.remote,
    industry: job.industry,
    image_url: job.image_url || null,
    isVip: job.is_vip || false,
    is_top: job.is_top || false,
    top_at: job.top_at || null,
    views: job.views ?? 0,
    date: job.date || new Date(job.created_at).toLocaleDateString('uk-UA'),
    created_at: job.created_at,
    confirmed_at: job.confirmed_at,
    user_id: job.user_id,
    quick_reply: job.quick_reply || false,
  };
}

async function addJob(jobData) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) throw new Error('Користувач не авторизований');
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('jobs')
    .insert([
      {
        title: jobData.title,
        company: jobData.company,
        city: jobData.city,
        salary: jobData.salary,
        schedule: jobData.schedule,
        industry: jobData.industry,
        tags: jobData.tags || [],
        contacts: jobData.contacts || [],
        description: jobData.description || '',
        contract_type: jobData.contract_type,
        work_type: jobData.work_type,
        experience: jobData.experience,
        language: jobData.language,
        housing: jobData.housing,
        housing_payment_type: jobData.housing_payment_type || null,
        housing_price: jobData.housing_price ?? null,
        housing_price_period: jobData.housing_price_period || null,
        housing_note: jobData.housing_note || null,
        medical_insurance: jobData.medical_insurance ?? null,
        advances: jobData.advances ?? null,
        couples: jobData.couples ?? null,
        gender_audience: jobData.gender_audience || null,
        remote: jobData.remote || false,
        image_url: jobData.image_url || null,
        is_vip: jobData.is_vip || false,
        is_top: false,
        top_at: null,
        user_id: session.user.id,
        created_at: now,
        updated_at: now,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  // Список оновить подія refresh-jobs, яку надсилає вікно публікації
  return data;
}

export function JobsProvider({ children }) {
  // rows: рядки бази як є, для карток на сторінках міст і категорій. jobs: вони ж для решти сайту
  const [rows, setRows] = useState([]);
  const jobs = useMemo(() => rows.map(transformJob), [rows]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  // changed: людина щойно щось змінила, тому читаємо прямо з бази.
  // Якщо не вийшло, лишаємо на екрані те, що вже завантажили
  const fetchJobs = useCallback(async (options) => {
    setIsLoading(true);
    setError(null);
    try {
      setRows(await loadJobs(options));
    } catch (loadError) {
      console.error('Jobs load error:', loadError);
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
    const onRefresh = () => fetchJobs({ changed: true });
    window.addEventListener('refresh-jobs', onRefresh);
    return () => window.removeEventListener('refresh-jobs', onRefresh);
  }, [fetchJobs]);

  // null: такої вакансії немає. Якщо база не відповіла, кидає помилку
  const getJobById = useCallback(async (id) => {
    const known = jobsRef.current.find((job) => job.id === id);
    if (known) return known;
    const row = await fetchRow('jobs', JOB_FIELDS, id);
    return row && transformJob(row);
  }, []);

  const value = useMemo(
    () => ({ jobs, rows, isLoading, error, addJob, getJobById, refreshJobs: () => fetchJobs() }),
    [jobs, rows, isLoading, error, getJobById, fetchJobs],
  );

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export const useJobs = () => {
  const context = useContext(JobsContext);
  if (!context) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return context;
};
