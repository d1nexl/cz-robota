// Вакансії роботодавців, які зазвичай відповідають протягом доби (quick_employers у базі), отримують quick_reply
export const markQuick = (jobs, employers) => {
  if (!Array.isArray(employers) || !employers.length) return jobs;
  const quick = new Set(employers);
  return jobs.map((job) => (quick.has(job.user_id) ? { ...job, quick_reply: true } : job));
};
