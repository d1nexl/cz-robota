// Поля вакансії для списків і карток. Без службової колонки пошуку fts,
// яка робила відповідь бази вдвічі важчою і на сайті не потрібна
export const JOB_FIELDS = [
  'id, title, company, city, normalized_city, salary, schedule, tags, contacts, description',
  'contract_type, work_type, experience, language, remote, industry, image_url',
  'housing, housing_payment_type, housing_price, housing_price_period, housing_note',
  'medical_insurance, advances, couples, gender_audience',
  'is_vip, is_top, top_at, views, date, created_at, edited_at, confirmed_at, user_id',
].join(', ');
