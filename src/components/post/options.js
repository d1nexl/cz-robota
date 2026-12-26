import {
  Ban,
  Building2,
  CalendarClock,
  Clock,
  Clock4,
  DoorOpen,
  House,
  KeyRound,
  RefreshCw,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

export const INDUSTRIES = [
  { id: 'zavod', label: 'Завод' },
  { id: 'sklad', label: 'Склад' },
  { id: 'budivn', label: 'Будівництво' },
  { id: 'pryb', label: 'Прибирання' },
  { id: 'vodiy', label: 'Водій' },
  { id: 'kuhnia', label: 'Кухня' },
  { id: 'office', label: 'Офіс' },
  { id: 'it', label: 'IT' },
  { id: 'med', label: 'Медицина' },
  { id: 'education', label: 'Освіта' },
];

export const CITIES = ['Praha', 'Brno', 'Plzeň', 'Ostrava', 'Mladá Boleslav', 'Liberec'];

export const WORK_TYPES = [
  { id: 'direct', label: 'Ми роботодавець', icon: Building2 },
  { id: 'agency', label: 'Ми агентство', icon: Users },
];

export const SALARY_PERIODS = [
  { id: 'hour', label: 'за годину' },
  { id: 'month', label: 'за місяць' },
];

export const SCHEDULES = [
  { id: 'full', label: 'Повний день', saved: 'Повна зайнятість', icon: Clock },
  { id: 'part', label: 'Неповний день', saved: 'Часткова зайнятість', icon: Clock4 },
  { id: 'shift', label: 'Зміни', saved: 'Змінний графік', icon: RefreshCw },
];

export const CONTRACTS = [
  { id: 'hpp', label: 'HPP', hint: 'повна офіційна', saved: 'HPP (повна офіційна)' },
  { id: 'dpc', label: 'DPČ', hint: 'через агентуру', saved: 'DPČ (через агентуру)' },
  { id: 'dpp', label: 'DPP', hint: 'підробіток', saved: 'DPP (підробіток)' },
];

export const HOUSING = [
  { id: 'provide', label: 'Надаємо', saved: 'Житло надається', icon: House },
  { id: 'help', label: 'Допоможемо знайти', saved: 'Допомога з житлом', icon: KeyRound },
  { id: 'not', label: 'Без житла', saved: 'Житло не надається', icon: DoorOpen },
];

export const HOUSING_PAYMENT = [
  { id: 'free', label: 'Безкоштовно' },
  { id: 'paid', label: 'Платно' },
];

export const HOUSING_PERIODS = [
  { id: 'month', label: 'за місяць' },
  { id: 'day', label: 'за добу' },
];

export const EXPERIENCE = [
  { id: 'no', label: 'Без досвіду' },
  { id: 'junior', label: '1–3 роки', saved: '1-3 роки' },
  { id: 'senior', label: 'Від 3 років', saved: '3+ роки' },
];

export const LANGUAGES = [
  { id: 'bez', label: 'Без чеської' },
  { id: 'bazova', label: 'Базова чеська' },
  { id: 'vilna', label: 'Вільна чеська' },
];

export const AUDIENCE = [
  { id: 'all', label: 'Для всіх' },
  { id: 'male', label: 'Для чоловіків' },
  { id: 'female', label: 'Для жінок' },
];

export const EDUCATION = [
  { id: 'basic', label: 'Середня', saved: 'Середня освіта' },
  { id: 'vocational', label: 'Професійно-технічна' },
  { id: 'bachelor', label: 'Бакалавр' },
  { id: 'master', label: 'Магістр' },
  { id: 'other', label: 'Інше' },
];

export const GIG_PAY = [
  { id: 'fixed', label: 'за все' },
  { id: 'hour', label: 'за годину' },
  { id: 'day', label: 'за день' },
];

export const PAYMENT_TIMING = [
  { id: 'immediate', label: 'Одразу після роботи', icon: Wallet },
  { id: 'next_day', label: 'Наступного дня' },
  { id: 'within_3_days', label: 'За 3 дні' },
  { id: 'weekly', label: 'Щотижня', icon: CalendarClock },
  { id: 'negotiable', label: 'Домовимось' },
];

export const TRANSPORT = [
  { id: 'none', label: 'Без довозу', icon: Ban },
  { id: 'provided', label: 'Довеземо', icon: Truck },
  { id: 'compensation', label: 'Оплатимо дорогу', icon: Wallet },
];

export const CONTACTS = ['phone', 'whatsapp', 'viber', 'telegram', 'email'];

// Текст, який зберігаємо в оголошенні: він має лишатись таким, як у старих записах
export const savedLabel = (options, id) => {
  const option = options.find((item) => item.id === id);
  return option ? option.saved || option.label : '';
};
