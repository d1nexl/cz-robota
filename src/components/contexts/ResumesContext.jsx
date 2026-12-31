import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { fetchRow } from '../../utils/fetchRow';
import { splitSkills } from '../../utils/skills';

const ResumesContext = createContext();

const transformResume = (resume, userName) => ({
  id: resume.id,
  title: resume.title,
  name: userName || resume.name,
  city: resume.city,
  salary: resume.salary,
  schedule: resume.schedule,
  experience: resume.experience,
  language: resume.language,
  education: resume.education,
  skills: splitSkills(resume.skills),
  contacts: resume.contacts || [],
  description: resume.description || '',
  isVip: resume.is_vip || false,
  date: resume.date || new Date(resume.created_at).toLocaleDateString('uk-UA'),
  created_at: resume.created_at,
  user_id: resume.user_id,
});

// Імена всіх людей одним запитом, а не окремим для кожного резюме
async function withNames(rows) {
  const people = [...new Set(rows.map((row) => row.user_id).filter(Boolean))];
  if (!people.length) return rows.map((row) => transformResume(row));
  const { data } = await supabase.from('profiles').select('id, name').in('id', people);
  const names = new Map((data || []).map(({ id, name }) => [id, name]));
  return rows.map((row) => transformResume(row, names.get(row.user_id)));
}

// null: такого резюме немає. Якщо база не відповіла, кидає помилку
async function getResumeById(id) {
  const row = await fetchRow('resumes', '*', id);
  return row && (await withNames([row]))[0];
}

export function ResumesProvider({ children }) {
  const [resumes, setResumes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshResumes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: loadError } = await supabase
        .from('resumes')
        .select('*')
        .order('created_at', { ascending: false });
      if (loadError) throw loadError;
      setResumes(await withNames(data || []));
    } catch (loadError) {
      console.error('Resumes load error:', loadError);
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshResumes();
  }, [refreshResumes]);

  const addResume = useCallback(async (resumeData) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) throw new Error('Користувач не авторизований');
    const now = new Date().toISOString();

    const { data, error: addError } = await supabase
      .from('resumes')
      .insert([
        {
          title: resumeData.title,
          name: resumeData.name,
          city: resumeData.city,
          salary: resumeData.salary,
          schedule: resumeData.schedule,
          experience: resumeData.experience,
          language: resumeData.language,
          education: resumeData.education,
          skills: resumeData.skills || [],
          contacts: resumeData.contacts || [],
          description: resumeData.description || '',
          is_vip: resumeData.is_vip || false,
          user_id: session.user.id,
          created_at: now,
          updated_at: now,
        },
      ])
      .select()
      .single();
    if (addError) throw addError;

    const [resume] = await withNames([data]);
    setResumes((list) => [resume, ...list]);
    return resume;
  }, []);

  const value = useMemo(
    () => ({ resumes, isLoading, error, addResume, getResumeById, refreshResumes }),
    [resumes, isLoading, error, addResume, refreshResumes],
  );

  return <ResumesContext.Provider value={value}>{children}</ResumesContext.Provider>;
}

export const useResumes = () => {
  const context = useContext(ResumesContext);
  if (!context) {
    throw new Error('useResumes must be used within a ResumesProvider');
  }
  return context;
};
