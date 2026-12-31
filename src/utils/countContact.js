import { supabase } from '../lib/supabase';

// Людина натиснула телефон чи месенджер вакансії. Роботодавець побачить лише кількість людей.
// Дзвінок не чекає на відповідь бази, а збій людині не показуємо
export function countContact(jobId, type) {
  supabase.rpc('count_contact', { job: jobId, contact: type }).then(({ error }) => {
    if (error) console.error('Contact count error:', error);
  });
}
