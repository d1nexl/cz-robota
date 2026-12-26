export const toDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const dayMonth = (date) =>
  date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });

export const dateRange = (start, end) => {
  if (!start && !end) return 'Дата не вказана';
  if (!start || !end) return dayMonth(start || end);
  if (start.toDateString() === end.toDateString()) return `${dayMonth(start)}, один день`;
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()}–${dayMonth(end)}`;
  }
  return `${dayMonth(start)} – ${dayMonth(end)}`;
};
