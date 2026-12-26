// src/components/contexts/JobsContext.jsx
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { supabase } from '../../lib/supabase';
import { JOB_FIELDS } from '../../utils/jobFields';

const JobsContext = createContext();

export function JobsProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // ─────────────────────────────────────────────
  // Допоміжні функції
  // ─────────────────────────────────────────────
  function extractSalaryNumber(salaryString) {
    if (!salaryString) return null;
    const numbers = salaryString.toString().match(/\d+/g);
    if (!numbers) return null;
    return parseInt(numbers[0], 10);
  }

  function transformJob(job) {
    return {
      id: job.id,
      title: job.title,
      company: job.company,
      city: job.city,
      normalized_city: job.normalized_city || null,
      salary: job.salary,
      salary_value: extractSalaryNumber(job.salary),
      schedule: job.schedule,
      tags: job.tags || [],
      contacts: job.contacts || [],
      description: job.description || '',
      contractType: job.contract_type,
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
      days_old: Math.floor(
        (Date.now() - new Date(job.created_at).getTime()) / (1000 * 3600 * 24)
      ),
      user_id: job.user_id,
      employerId: job.user_id,
      employerName: job.profiles?.name || job.company,
      employerRating: 4.5,
      employerJoined: job.created_at,
    };
  }

  // ─────────────────────────────────────────────
  // fetchJobs — початкове завантаження для списку
  // ─────────────────────────────────────────────
  const fetchJobs = useCallback(async () => {
    console.log('🔵 FETCH JOBS - STARTED');
    setIsLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('jobs')
        .select(JOB_FIELDS)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} jobs from DB`);

      if (!data || data.length === 0) {
        setJobs([]);
        return;
      }

      setJobs(data.map(transformJob));
    } catch (error) {
      console.error('❌ Error fetching jobs:', error);
      setError(error.message);
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    console.log('🟢 JobsProvider mounted');
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const handleRefreshJobs = () => {
      console.log('🔄 Global refresh jobs event received');
      fetchJobs();
    };
    window.addEventListener('refresh-jobs', handleRefreshJobs);
    return () => window.removeEventListener('refresh-jobs', handleRefreshJobs);
  }, [fetchJobs]);

  // ─────────────────────────────────────────────
  // addJob
  // ─────────────────────────────────────────────
  const addJob = async (jobData) => {
    console.log('🔵 addJob received industry:', jobData.industry);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Користувач не авторизований');

      const newJob = {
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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('jobs')
        .insert([newJob])
        .select()
        .single();

      if (error) throw error;

      await fetchJobs();
      return data;
    } catch (error) {
      console.error('Error adding job:', error);
      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // getJobById
  // ─────────────────────────────────────────────
  const getJobById = async (id) => {
    try {
      if (!id) return null;

      const localJob = jobs.find((job) => job.id === id);
      if (localJob) return localJob;

      const isShortId =
        id && !id.includes('-') && id.length >= 6 && id.length <= 12;

      let query = supabase.from('jobs').select(JOB_FIELDS);

      if (isShortId) {
        console.log(`🔍 Searching for job with ID starting with: ${id}`);
        query = query.ilike('id', `${id}%`);
      } else {
        query = query.eq('id', id);
      }

      const { data, error } = await query.maybeSingle();

      if (error) {
        console.error('❌ Error fetching job:', error);
        return null;
      }

      if (!data) {
        console.log(`⚠️ Job not found for ID: ${id}`);
        return null;
      }

      return transformJob(data);
    } catch (error) {
      console.error('❌ Error fetching job:', error);
      return null;
    }
  };

  return (
    <JobsContext.Provider
      value={{
        jobs,
        isLoading,
        error,
        addJob,
        getJobById,
        fetchJobs,
        refreshJobs: fetchJobs,
      }}
    >
      {children}
    </JobsContext.Provider>
  );
}

export const useJobs = () => {
  const context = useContext(JobsContext);
  if (!context) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return context;
};
