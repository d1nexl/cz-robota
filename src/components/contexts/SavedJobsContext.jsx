import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'savedJobs';
const SavedJobsContext = createContext();

// Зіпсований запис у браузері не має ламати весь сайт
function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((item) => item?.id) : [];
  } catch {
    return [];
  }
}

export function SavedJobsProvider({ children }) {
  const [savedJobs, setSavedJobs] = useState(readSaved);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(savedJobs));
    } catch (error) {
      console.error('Saved jobs error:', error);
    }
  }, [savedJobs]);

  const addToSaved = useCallback(
    (job) => setSavedJobs((list) => (list.some(({ id }) => id === job.id) ? list : [...list, job])),
    [],
  );

  // Один id або одразу кілька
  const removeFromSaved = useCallback((ids) => {
    const gone = [].concat(ids);
    setSavedJobs((list) => list.filter(({ id }) => !gone.includes(id)));
  }, []);

  const value = useMemo(() => {
    const isSaved = (jobId) => savedJobs.some(({ id }) => id === jobId);
    const toggleSaved = (job) => (isSaved(job.id) ? removeFromSaved(job.id) : addToSaved(job));
    return { savedJobs, addToSaved, removeFromSaved, isSaved, toggleSaved };
  }, [savedJobs, addToSaved, removeFromSaved]);

  return <SavedJobsContext.Provider value={value}>{children}</SavedJobsContext.Provider>;
}

export const useSavedJobs = () => {
  const context = useContext(SavedJobsContext);
  if (!context) {
    throw new Error('useSavedJobs must be used within a SavedJobsProvider');
  }
  return context;
};
