import {
  CONTRACTS,
  EDUCATION,
  EXPERIENCE,
  HOUSING,
  LANGUAGES,
  AUDIENCE,
  SCHEDULES,
  savedLabel,
} from './options.js';

const common = {
  title: '',
  company: '',
  city: '',
  salaryFrom: '',
  salaryTo: '',
  description: '',
  tags: [],
  contacts: [{ type: 'phone', value: '' }],
};

export const blank = (type, name = '') => {
  if (type === 'job') {
    return {
      ...common,
      salaryPeriod: 'hour',
      industry: '',
      workType: '',
      schedule: '',
      contractType: '',
      experience: '',
      language: '',
      genderAudience: '',
      housing: '',
      housingPaymentType: '',
      housingPrice: '',
      housingPricePeriod: 'month',
      housingNote: '',
      medicalInsurance: null,
      advances: null,
      couples: null,
      remote: false,
      imageFile: null,
      imagePreview: '',
    };
  }
  if (type === 'resume') {
    return {
      ...common,
      company: name,
      salaryPeriod: 'hour',
      schedule: '',
      experience: '',
      language: '',
      education: '',
    };
  }
  return {
    ...common,
    company: name,
    salaryType: 'fixed',
    paymentTiming: 'immediate',
    transport: 'none',
    startDate: '',
    endDate: '',
    remote: false,
  };
};

export const isDirty = (form, type, name) =>
  Boolean(form) && JSON.stringify(form) !== JSON.stringify(blank(type, name));

const range = ({ salaryFrom, salaryTo }) =>
  salaryTo && salaryTo !== salaryFrom ? `${salaryFrom}-${salaryTo}` : salaryFrom;

const salaryText = (form) =>
  form.salaryFrom ? `${range(form)} ${form.salaryPeriod === 'hour' ? 'Kč/год' : 'Kč/міс'}` : '';

const filledContacts = (form) =>
  form.contacts
    .map((contact) => ({ ...contact, value: contact.value.trim() }))
    .filter((contact) => contact.value);

// Прибирає із заготовки те, що не заповнили: порожні пункти й підзаголовки без тексту
export function cleanDescription(text) {
  const lines = text.split(/\r?\n/).filter((line) => !/^\s*[•*·–—-]\s*$/.test(line));
  const isHeading = (line) => /^[^:]{1,40}:\s*$/.test(line);
  return lines
    .filter((line, index) => {
      if (!isHeading(line)) return true;
      const next = lines.slice(index + 1).find((item) => item.trim());
      return next !== undefined && !isHeading(next);
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildJob(form) {
  const paid = form.housing === 'provide' && form.housingPaymentType === 'paid';
  return {
    title: form.title.trim(),
    company: form.company.trim(),
    city: form.city.trim(),
    salary: salaryText(form),
    schedule: savedLabel(SCHEDULES, form.schedule),
    industry: form.industry,
    tags: [
      savedLabel(LANGUAGES, form.language),
      savedLabel(CONTRACTS, form.contractType),
      savedLabel(EXPERIENCE, form.experience),
      savedLabel(HOUSING, form.housing),
      form.medicalInsurance === true && 'Медстраховка',
      form.advances === true && 'Є аванси',
      savedLabel(AUDIENCE, form.genderAudience),
      ...form.tags,
      form.remote && 'Віддалена робота',
    ].filter(Boolean),
    contacts: filledContacts(form),
    description: cleanDescription(form.description),
    contract_type: form.contractType,
    work_type: form.workType,
    experience: form.experience,
    language: form.language,
    housing: form.housing,
    housing_payment_type:
      form.housing === 'provide' ? form.housingPaymentType || null : null,
    housing_price: paid && form.housingPrice ? Number(form.housingPrice) : null,
    housing_price_period: paid ? form.housingPricePeriod : null,
    housing_note: form.housing === 'help' ? form.housingNote.trim() || null : null,
    medical_insurance: form.medicalInsurance,
    advances: form.advances,
    couples: form.couples,
    gender_audience: form.genderAudience || null,
    remote: form.remote,
    image_url: null,
    is_vip: false,
  };
}

export function buildResume(form) {
  return {
    title: form.title.trim(),
    name: form.company.trim(),
    city: form.city.trim(),
    salary: salaryText(form),
    schedule: savedLabel(SCHEDULES, form.schedule),
    experience: form.experience,
    language: form.language,
    education: savedLabel(EDUCATION, form.education),
    skills: form.tags,
    contacts: filledContacts(form),
    description: cleanDescription(form.description),
    is_vip: false,
  };
}

export function buildGig(form, user) {
  const expires = new Date(form.endDate);
  expires.setHours(23, 59, 59, 999);
  return {
    title: form.title.trim(),
    company: form.company.trim() || user?.name || 'Користувач',
    city: form.city.trim(),
    salary: form.salaryFrom ? `${range(form)} Kč` : '',
    salary_type: form.salaryType,
    payment_timing: form.paymentTiming,
    transport: form.transport,
    start_date: form.startDate,
    end_date: form.endDate,
    expires_at: Number.isNaN(expires.getTime()) ? null : expires.toISOString(),
    description: cleanDescription(form.description),
    tags: form.tags,
    contacts: filledContacts(form),
    remote: form.remote,
    user_id: user?.id,
    views: 0,
    is_vip: false,
    created_at: new Date().toISOString(),
  };
}

// Сума мусить відповідати періоду, інакше на сайті з'являються
// оголошення на кшталт «945 000 Kč за місяць»
export function salaryProblem(form) {
  const from = Number(form.salaryFrom);
  const to = Number(form.salaryTo || 0);
  if (!from) return { text: 'Вкажіть суму' };
  if (to && to < from) return { text: 'Друга сума має бути більшою за першу' };
  const top = Math.max(from, to);
  if (form.salaryPeriod === 'hour' && top >= 1000) {
    return top >= 10000
      ? { text: 'Це схоже на оплату за місяць', switchTo: 'month', action: 'Так, за місяць' }
      : { text: 'Забагато за годину. Перевірте суму, вона має бути в кронах' };
  }
  if (form.salaryPeriod === 'month' && from < 3000) {
    return from < 1000
      ? { text: 'Це схоже на оплату за годину', switchTo: 'hour', action: 'Так, за годину' }
      : { text: 'Замало за місяць. Перевірте суму, вона має бути в кронах' };
  }
  if (top > 300000) return { text: 'Перевірте суму, схоже на зайвий нуль' };
  return null;
}

const contactProblem = ({ type, value }) => {
  const text = value.trim();
  if (!text) return '';
  if (type === 'email') return /^\S+@\S+\.\S+$/.test(text) ? '' : 'Перевірте адресу';
  if (type === 'telegram') return text.length >= 4 ? '' : "Вкажіть @ім'я або номер";
  return text.replace(/\D/g, '').length >= 9 ? '' : 'Перевірте номер, замало цифр';
};

function contactErrors(form) {
  const filled = form.contacts.filter((contact) => contact.value.trim());
  if (!filled.length) return { contacts: 'Додайте хоча б один контакт' };
  const rows = form.contacts.map(contactProblem);
  return rows.some(Boolean) ? { contactRows: rows } : {};
}

const need = (form, fields) =>
  Object.fromEntries(
    Object.entries(fields).filter(([key]) => !String(form[key] || '').trim()),
  );

const needDescription = (form, text) =>
  cleanDescription(form.description) ? {} : { description: text };

const salaryErrors = (form) => {
  const problem = salaryProblem(form);
  return problem ? { salary: problem.text } : {};
};

// Перевірка кроку: { поле: що виправити }
export function validate(type, step, form) {
  if (step === 3) return contactErrors(form);

  if (type === 'job') {
    if (step === 0) {
      return need(form, {
        title: 'Напишіть, кого шукаєте',
        industry: 'Оберіть галузь',
        city: 'Вкажіть місто',
        company: 'Вкажіть назву компанії',
        workType: 'Оберіть, хто ви',
      });
    }
    if (step === 1) {
      return {
        ...salaryErrors(form),
        ...need(form, { schedule: 'Оберіть графік', housing: 'Оберіть, чи є житло' }),
        ...(form.housing === 'provide' &&
          need(form, { housingPaymentType: 'Оберіть, чи житло платне' })),
        ...(form.housing === 'provide' &&
          form.housingPaymentType === 'paid' &&
          need(form, { housingPrice: 'Вкажіть ціну житла' })),
      };
    }
    return needDescription(form, 'Додайте опис');
  }

  if (type === 'resume') {
    if (step === 0) {
      return need(form, {
        title: 'Напишіть, яку роботу шукаєте',
        company: "Вкажіть ваше ім'я",
        city: 'Вкажіть місто',
      });
    }
    if (step === 1) {
      return {
        ...salaryErrors(form),
        ...need(form, {
          schedule: 'Оберіть графік',
          experience: 'Оберіть досвід',
          language: 'Оберіть рівень чеської',
          education: 'Оберіть освіту',
        }),
      };
    }
    return needDescription(form, 'Розкажіть кілька слів про себе');
  }

  if (step === 0) {
    return need(form, {
      title: 'Напишіть, що треба зробити',
      city: 'Вкажіть місто',
      startDate: 'Оберіть день',
    });
  }
  if (step === 1) {
    const from = Number(form.salaryFrom);
    const to = Number(form.salaryTo || 0);
    if (!from) return { salary: 'Вкажіть суму' };
    return to && to < from ? { salary: 'Друга сума має бути більшою за першу' } : {};
  }
  return needDescription(form, 'Додайте опис');
}

// Перший крок вакансії, де ще чогось бракує. Якщо все заповнено, останній
export function jobStep(form) {
  const index = [0, 1, 2].find((step) => Object.keys(validate('job', step, form)).length);
  return index ?? 3;
}

const GAPS = {
  title: 'Кого шукаєте',
  industry: 'Галузь роботи',
  city: 'Місто',
  company: 'Назва компанії',
  workType: 'Ви роботодавець чи агентство',
  salary: 'Зарплата',
  schedule: 'Графік',
  housing: 'Чи є житло',
  housingPaymentType: 'Чи платне житло',
  housingPrice: 'Ціна житла',
  description: 'Опис роботи',
  contacts: 'Телефон або інший контакт',
  contactRows: 'Перевірити контакти',
};

// Усе, чого ще бракує вакансії перед публікацією
export const jobGaps = (form) =>
  [0, 1, 2, 3].flatMap((step) => Object.keys(validate('job', step, form)).map((key) => GAPS[key] || key));
