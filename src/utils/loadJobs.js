import { supabase } from '../lib/supabase';
import { JOB_FIELDS } from './jobFields';
import { markQuick } from './quickReplies';

// Усі відвідувачі беруть список із готової копії (api/jobs.js), щоб не навантажувати базу.
// Хто щойно додав, змінив чи видалив вакансію, читає прямо з бази, доки копія точно не оновиться.
const COPY_AGE = 10 * 60 * 1000;
const KEY = 'jobs_changed_at';

const markChanged = () => {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Без пам'яті браузера людина просто побачить зміну трохи пізніше
  }
};

const changedLately = () => {
  try {
    const age = Date.now() - Number(localStorage.getItem(KEY) || 0);
    return age >= 0 && age < COPY_AGE;
  } catch {
    return false;
  }
};

async function fromCopy() {
  try {
    const response = await fetch('/api/jobs', { signal: AbortSignal.timeout(10000) });
    const jobs = response.ok ? await response.json() : null;
    return Array.isArray(jobs) ? jobs : null;
  } catch (error) {
    console.error('Jobs copy error:', error);
    return null;
  }
}

export async function loadJobs({ changed = false } = {}) {
  if (changed) markChanged();
  const copy = changed || changedLately() ? null : await fromCopy();
  if (copy) return copy;

  const [{ data, error }, quick] = await Promise.all([
    supabase.from('jobs').select(JOB_FIELDS).order('created_at', { ascending: false }),
    supabase.rpc('quick_employers'),
  ]);
  if (error) throw error;
  // Без позначок список однаково потрібен
  if (quick.error) console.error('Quick employers error:', quick.error);
  return markQuick(data || [], quick.data);
}
