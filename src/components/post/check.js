import { cleanDescription } from './model';

// ШІ дивиться на вакансію перед публікацією (api/check-job.js).
// step: крок форми, де це виправити. Якщо ШІ не відповів, публікуємо як завжди
const NOTES = {
  salary: { step: 1, text: 'Зарплата схожа на помилку. Перевірте, чи немає зайвого нуля і чи правильно вибрано «за годину» або «за місяць».' },
  salary_text: { step: 1, text: 'Зарплата в полі й в описі різна. Люди не зрозуміють, скільки ви платите.' },
  city: { step: 0, text: 'В описі інше місто, ніж у полі «Місто».' },
  housing: { step: 1, text: 'Про житло в полі й в описі написано різне.' },
  title: { step: 0, text: 'З назви не видно, кого ви шукаєте. Напишіть посаду, наприклад «Пакувальник».' },
  money: { step: 2, text: 'Схоже, що в людей просять гроші, картку або код наперед. Так часто роблять шахраї, тому на таку вакансію поскаржаться.' },
  not_job: { step: 2, text: 'Це не схоже на вакансію. Тут публікують лише роботу.' },
  nonsense: { step: 2, text: 'З опису не зрозуміло, що робити. Додайте хоча б кілька простих речень.' },
};

const HOUSING = { provide: 'Є житло', help: 'Допоможуть знайти житло', not: 'Без житла' };

export async function checkJob(form, job) {
  try {
    const response = await fetch('/api/check-job', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        job: {
          title: job.title,
          company: job.company,
          city: job.city,
          salary: job.salary,
          housing: HOUSING[form.housing] || '',
          description: cleanDescription(form.description),
        },
      }),
    });
    if (!response.ok) return [];
    const { problems } = await response.json();
    return (problems || []).filter((kind) => NOTES[kind]).map((kind) => ({ kind, ...NOTES[kind] }));
  } catch (error) {
    console.error('Job check error:', error);
    return [];
  }
}
