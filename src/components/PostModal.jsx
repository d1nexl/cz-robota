import { useState, useRef, useEffect, useMemo } from 'react';
import {
  X,
  Briefcase,
  Users,
  Building2,
  MapPin,
  DollarSign,
  Clock,
  Globe,
  Home,
  Shield,
  Check,
  User,
  Building,
  ArrowLeft,
  Briefcase as BriefcaseIcon,
  GraduationCap,
  Languages,
  Building as BuildingIcon,
  HelpCircle,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  School,
  ChevronDown,
  Image as ImageIcon,
  Upload,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext';
import { useToast } from './ToastContainer';
import { useJobs } from '../components/contexts/JobsContext';
import { useResumes } from '../components/contexts/ResumesContext';
import { supabase } from '../lib/supabase';

const CONTRACT_TYPES = [
  { id: 'hpp', label: 'HPP (повна офіційна)' },
  { id: 'dpc', label: 'DPČ (через агентуру)' },
  { id: 'dpp', label: 'DPP (підробіток)' },
];

const EMPLOYMENT_TYPES = [
  { id: 'full', label: 'Повна зайнятість' },
  { id: 'part', label: 'Часткова зайнятість' },
  { id: 'shift', label: 'Змінний графік' },
];

const INDUSTRIES = [
  { id: 'sklad', label: 'Склад / логістика' },
  { id: 'vodiy', label: 'Водій' },
  { id: 'zavod', label: 'Завод / виробництво' },
  { id: 'budivn', label: 'Будівництво' },
  { id: 'kuhnia', label: 'Кухня / ресторан' },
  { id: 'pryb', label: 'Прибирання' },
  { id: 'it', label: 'IT / Технології' },
  { id: 'office', label: 'Офіс / Адміністрування' },
  { id: 'med', label: 'Медицина / Фармацевтика' },
  { id: 'education', label: 'Освіта / Наука' },
];

const WORK_TYPES = [
  { id: 'direct', label: 'Прямий роботодавець' },
  { id: 'agency', label: 'Через агентство' },
];

const EXPERIENCE_LEVELS = [
  { id: 'no', label: 'Без досвіду' },
  { id: 'junior', label: '1-3 роки' },
  { id: 'senior', label: '3+ роки' },
];

const LANGUAGES = [
  { id: 'bez', label: 'Без чеської' },
  { id: 'bazova', label: 'Базова чеська' },
  { id: 'vilna', label: 'Вільна чеська' },
];

const HOUSING_OPTIONS = [
  { id: 'provide', label: 'Житло надається' },
  { id: 'help', label: 'Допомога з житлом' },
  { id: 'not', label: 'Житло не надається' },
];

const HOUSING_PAYMENT_OPTIONS = [
  { id: 'free', label: 'Безкоштовно' },
  { id: 'paid', label: 'Платно' },
];

const HOUSING_PRICE_PERIOD_OPTIONS = [
  { id: 'month', label: 'Kč/міс' },
  { id: 'day', label: 'Kč/доба' },
];

const GENDER_AUDIENCE_OPTIONS = [
  { id: 'male', label: 'Для чоловіків' },
  { id: 'female', label: 'Для жінок' },
  { id: 'all', label: 'Для всіх' },
];

const EDUCATION_LEVELS = [
  { id: 'basic', label: 'Середня освіта' },
  { id: 'vocational', label: 'Професійно-технічна' },
  { id: 'bachelor', label: 'Бакалавр' },
  { id: 'master', label: 'Магістр' },
  { id: 'other', label: 'Інше' },
];

const CONTACT_TYPES = [
  { id: 'phone', label: 'Телефон', icon: Phone },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'viber', label: 'Viber', icon: MessageSquare },
  { id: 'telegram', label: 'Telegram', icon: MessageCircle },
  { id: 'email', label: 'Email', icon: Mail },
];

const USD_TO_CZK = 21;
const HOURS_PER_MONTH = 160;

const inputBaseClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const fieldGroupClass =
  'post-form-group grid min-w-0 content-start gap-2 [&>label]:text-[13px] [&>label]:font-black [&>label]:leading-snug [&>label]:text-slate-700 [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-2xl [&_input]:border [&_input]:border-slate-200 [&_input]:bg-white [&_input]:px-4 [&_input]:py-3 [&_input]:text-sm [&_input]:font-bold [&_input]:text-slate-900 [&_input]:outline-none [&_input]:transition [&_input]:placeholder:text-slate-400 [&_input]:hover:border-emerald-200 [&_input]:focus:border-emerald-300 [&_input]:focus:bg-white [&_input]:focus:ring-4 [&_input]:focus:ring-emerald-100 [&_input.error]:border-red-300 [&_input.error]:bg-red-50 [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-none [&_textarea]:rounded-2xl [&_textarea]:border [&_textarea]:border-slate-200 [&_textarea]:bg-white [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-sm [&_textarea]:font-semibold [&_textarea]:leading-6 [&_textarea]:text-slate-900 [&_textarea]:outline-none [&_textarea]:transition [&_textarea]:placeholder:text-slate-400 [&_textarea]:hover:border-emerald-200 [&_textarea]:focus:border-emerald-300 [&_textarea]:focus:bg-white [&_textarea]:focus:ring-4 [&_textarea]:focus:ring-emerald-100 [&_textarea.error]:border-red-300 [&_textarea.error]:bg-red-50';

const smallErrorClass = 'text-[11px] font-bold text-red-500';
const sectionClass =
  'post-form-section relative grid gap-4 rounded-[24px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_32%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.045)] max-[380px]:rounded-[20px] max-[380px]:p-3';
const sectionTitleClass =
  'post-section-title inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700';

const normalizeSalary = (salary, period) => {
  const clean = String(salary || '')
    .trim()
    .replace(/[–—]/g, '-');
  const parts = clean.split('-').map((n) => Number(n.trim()));

  if (parts.some((n) => Number.isNaN(n))) return salary;

  // Якщо ввели дуже велику "годинну" ставку, скоріш за все це USD/міс
  if (period === 'hour' && parts[0] >= 1000) {
    return `${Math.round(parts[0] * USD_TO_CZK)}-${Math.round(
      parts[1] * USD_TO_CZK,
    )} Kč/міс`;
  }

  // Якщо вибрали місяць і сума 1000-5000 — скоріш за все USD/міс
  if (period === 'month' && parts[0] >= 1000 && parts[0] <= 5000) {
    return `${Math.round(parts[0] * USD_TO_CZK)}-${Math.round(
      parts[1] * USD_TO_CZK,
    )} Kč/міс`;
  }

  // Нормальна годинна ставка в кронах
  if (period === 'hour') {
    return `${clean} Kč/год`;
  }

  return `${clean} Kč/міс`;
};

function IconInput({ icon: Icon, error, className = '', ...props }) {
  return (
    <div className="relative min-w-0">
      <span className="pointer-events-none absolute left-4 top-[24px] z-10 flex h-5 w-5 -translate-y-1/2 items-center justify-center text-slate-400 max-[640px]:top-1/2">
        <Icon size={16} strokeWidth={2.2} />
      </span>

      <input
        {...props}
        className={`${error ? 'error' : ''} !pl-11 ${className}`}
      />
    </div>
  );
}

function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Виберіть',
  icon = null,
  className = '',
  error = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const dropdownRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !rootRef.current) return;

    const scrollIntoViewNicely = () => {
      const modalBody = rootRef.current.closest('.post-modal-form-body');
      const dropdownEl = dropdownRef.current;
      const triggerEl = rootRef.current;

      if (!modalBody || !dropdownEl || !triggerEl) return;

      const bodyRect = modalBody.getBoundingClientRect();
      const dropdownRect = dropdownEl.getBoundingClientRect();
      const triggerRect = triggerEl.getBoundingClientRect();

      const currentScroll = modalBody.scrollTop;
      const topInside = triggerRect.top - bodyRect.top + currentScroll;
      const bottomInside = dropdownRect.bottom - bodyRect.top + currentScroll;

      const visibleTop = currentScroll;
      const visibleBottom = currentScroll + modalBody.clientHeight;
      const offsetTop = 12;
      const offsetBottom = 16;

      if (bottomInside + offsetBottom > visibleBottom) {
        modalBody.scrollTo({
          top: bottomInside - modalBody.clientHeight + offsetBottom,
          behavior: 'smooth',
        });
      } else if (topInside - offsetTop < visibleTop) {
        modalBody.scrollTo({
          top: Math.max(0, topInside - offsetTop),
          behavior: 'smooth',
        });
      }
    };

    requestAnimationFrame(() => {
      scrollIntoViewNicely();
      setTimeout(scrollIntoViewNicely, 140);
    });
  }, [isOpen]);

  const handleSelect = (nextValue) => {
    onChange({ target: { value: nextValue } });
    setIsOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        className={`flex min-h-12 w-full items-center gap-2 rounded-2xl border bg-white px-3.5 py-3 text-left text-sm font-bold shadow-sm outline-none transition hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px] ${
          error
            ? 'border-red-300 bg-red-50'
            : isOpen
              ? 'border-emerald-300 ring-4 ring-emerald-100'
              : 'border-slate-200'
        }`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        {icon && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            {icon}
          </span>
        )}

        <span
          className={`min-w-0 flex-1 whitespace-normal break-normal leading-snug ${
            selectedOption ? 'text-slate-900' : 'text-slate-400'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <ChevronDown
          size={18}
          className={`shrink-0 text-slate-400 transition ${
            isOpen ? 'rotate-180 text-emerald-600' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-[80] max-h-[240px] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-2 shadow-[0_24px_60px_rgba(15,23,42,0.18)] backdrop-blur-2xl"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left text-sm font-bold transition max-[380px]:text-[15px] ${
                value === option.value
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => handleSelect(option.value)}
            >
              <span className="min-w-0 whitespace-normal break-normal leading-snug">
                {option.label}
              </span>
              {value === option.value && <Check size={16} strokeWidth={3} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PostModal({ isOpen, onClose, onSuccess }) {
  const { user, setIsLoginOpen } = useAuth();
  const { showToast } = useToast();
  const { addJob } = useJobs();
  const { addResume } = useResumes();
  const [postType, setPostType] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const modalRef = useRef(null);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    city: '',
    salary: '',
    salaryPeriod: 'hour',
    schedule: '',
    contractType: '',
    industry: '',
    workType: '',
    experience: '',
    language: '',
    education: '',
    housing: '',
    housingPaymentType: '',
    housingPrice: '',
    housingPricePeriod: 'month',
    housingNote: '',
    medicalInsurance: null,
    advances: null,
    couples: null,
    genderAudience: '',
    description: '',
    tags: [],
    remote: false,
    contacts: [],
    imageFile: null,
    imagePreview: '',
  });
  const [customTag, setCustomTag] = useState('');
  const [newContact, setNewContact] = useState({ type: 'phone', value: '' });
  const [errors, setErrors] = useState({});

  const salaryPeriodOptions = [
    { value: 'hour', label: 'Kč/год' },
    { value: 'month', label: 'Kč/міс' },
  ];

  const employmentOptions = EMPLOYMENT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const industryOptions = INDUSTRIES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const contractOptions = CONTRACT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const workTypeOptions = WORK_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const experienceOptions = EXPERIENCE_LEVELS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const languageOptions = LANGUAGES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingOptions = HOUSING_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingPaymentOptions = HOUSING_PAYMENT_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingPricePeriodOptions = HOUSING_PRICE_PERIOD_OPTIONS.map(
    (item) => ({
      value: item.id,
      label: item.label,
    }),
  );

  const genderAudienceOptions = GENDER_AUDIENCE_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const educationOptions = EDUCATION_LEVELS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const contactTypeOptions = CONTACT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  useEffect(() => {
    if (!isOpen) {
      setPostType(null);
      setFormData({
        title: '',
        company: '',
        city: '',
        salary: '',
        salaryPeriod: 'hour',
        schedule: '',
        contractType: '',
        industry: '',
        workType: '',
        experience: '',
        language: '',
        education: '',
        housing: '',
        housingPaymentType: '',
        housingPrice: '',
        housingPricePeriod: 'month',
        housingNote: '',
        medicalInsurance: null,
        advances: null,
        couples: null,
        genderAudience: '',
        description: '',
        tags: [],
        remote: false,
        contacts: [],
        imageFile: null,
        imagePreview: '',
      });
      setCustomTag('');
      setNewContact({ type: 'phone', value: '' });
      setErrors({});
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (postType === 'resume' && user?.name && !formData.company) {
      setFormData((prev) => ({
        ...prev,
        company: user.name,
      }));
    }
  }, [postType, user?.name, formData.company]);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-[2100] flex items-center justify-center overflow-hidden bg-slate-950/55 px-2 backdrop-blur-md max-[640px]:items-end">
        <div className="relative flex max-h-[90dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-[32px] border border-white/70 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:max-h-[94dvh] max-[640px]:rounded-t-[30px] max-[640px]:rounded-b-none">
          <button
            className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-500 shadow-sm backdrop-blur transition hover:rotate-90 hover:bg-slate-50 hover:text-slate-900 max-[380px]:right-3 max-[380px]:top-3"
            onClick={onClose}
          >
            <X size={20} />
          </button>
          <div className="px-6 py-12 text-center max-[380px]:px-4 max-[380px]:py-10 [&_h3]:mt-5 [&_h3]:text-2xl [&_h3]:font-black [&_h3]:tracking-[-0.03em] [&_h3]:text-slate-950 [&_p]:mx-auto [&_p]:mt-2 [&_p]:max-w-sm [&_p]:text-sm [&_p]:font-semibold [&_p]:leading-6 [&_p]:text-slate-500">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-[0_14px_32px_rgba(16,185,129,0.12)]">
              <Users size={48} />
            </div>
            <h3>Увійдіть в акаунт</h3>
            <p>Щоб створити оголошення, потрібно авторизуватися</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
                onClick={() => {
                  onClose();
                  setIsLoginOpen(true);
                }}
              >
                Увійти
              </button>
              <button
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-sm font-black text-slate-600 shadow-sm transition hover:bg-slate-50"
                onClick={onClose}
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors = {};
    const errorMessages = [];

    // Загальні обов'язкові поля
    if (!formData.title.trim()) {
      newErrors.title = 'Вкажіть назву';
      errorMessages.push('Вкажіть назву оголошення');
    }

    if (!formData.city.trim()) {
      newErrors.city = 'Вкажіть місто';
      errorMessages.push('Вкажіть місто');
    }

    if (!formData.salary.trim()) {
      newErrors.salary = 'Вкажіть зарплату';
      errorMessages.push('Вкажіть зарплату');
    } else {
      const salaryPattern = /^\d+([\-–—]\d+)?$/;
      if (!salaryPattern.test(formData.salary.trim())) {
        newErrors.salary =
          'Зарплата має бути числом або діапазоном (наприклад: 150 або 150-170)';
        errorMessages.push(
          'Зарплата має бути числом або діапазоном (наприклад: 150 або 150-170)',
        );
      }
    }

    if (!formData.schedule) {
      newErrors.schedule = 'Оберіть тип зайнятості';
      errorMessages.push('Оберіть тип зайнятості');
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Додайте опис';
      errorMessages.push('Додайте опис оголошення');
    }

    if (formData.contacts.length === 0) {
      newErrors.contacts = "Додайте хоча б один спосіб зв'язку";
      errorMessages.push("Додайте хоча б один спосіб зв'язку");
    }

    // Специфічні для вакансій
    if (postType === 'job') {
      if (!formData.company.trim()) {
        newErrors.company = 'Вкажіть назву компанії';
        errorMessages.push('Вкажіть назву компанії');
      }

      // Перевірка: хоча б один з полів (тип контракту або тип роботодавця) має бути заповнений
      const hasContractOrWorkType = formData.contractType || formData.workType;
      if (!hasContractOrWorkType) {
        newErrors.typeRequired =
          'Оберіть хоча б один: Тип контракту або Тип роботодавця';
        errorMessages.push(
          'Оберіть хоча б один: Тип контракту або Тип роботодавця',
        );
      }

      // Житло - обов'язкове поле
      if (!formData.housing) {
        newErrors.housing = 'Оберіть варіант із житлом';
        errorMessages.push('Оберіть варіант із житлом');
      } else if (formData.housing === 'provide') {
        if (!formData.housingPaymentType) {
          newErrors.housingPaymentType = 'Оберіть, житло безкоштовне чи платне';
          errorMessages.push('Оберіть, житло безкоштовне чи платне');
        }

        if (
          formData.housingPaymentType === 'paid' &&
          !formData.housingPrice.trim()
        ) {
          newErrors.housingPrice = 'Вкажіть ціну житла';
          errorMessages.push('Вкажіть ціну житла');
        }
      }

      // Медстраховка - обов'язкове поле
      if (formData.medicalInsurance === null) {
        newErrors.medicalInsurance = 'Оберіть наявність медстраховки';
        errorMessages.push('Оберіть наявність медстраховки');
      }

      // Аванси - обов'язкове поле
      if (formData.advances === null) {
        newErrors.advances = 'Оберіть наявність авансів';
        errorMessages.push('Оберіть наявність авансів');
      }

      // Для сімейних пар - обов'язкове поле
      if (formData.couples === null) {
        newErrors.couples = 'Оберіть, чи підходить вакансія для сімейних пар';
        errorMessages.push('Оберіть, чи підходить вакансія для сімейних пар');
      }
    }

    // Специфічні для резюме
    if (postType === 'resume') {
      if (!formData.company.trim()) {
        newErrors.company = "Вкажіть ваше ім'я";
        errorMessages.push("Вкажіть ваше ім'я");
      }

      if (!formData.experience) {
        newErrors.experience = 'Оберіть досвід роботи';
        errorMessages.push('Оберіть досвід роботи');
      }

      if (!formData.language) {
        newErrors.language = 'Оберіть рівень мови';
        errorMessages.push('Оберіть рівень мови');
      }

      if (!formData.education) {
        newErrors.education = 'Оберіть освіту';
        errorMessages.push('Оберіть освіту');
      }
    }

    setErrors(newErrors);

    // Показуємо першу помилку у вигляді тосту
    if (errorMessages.length > 0) {
      showToast(errorMessages[0], 'warning', 4000);
    }

    return errorMessages.length === 0;
  };

  const handleAddContact = () => {
    if (newContact.value.trim()) {
      setFormData((prev) => ({
        ...prev,
        contacts: [
          ...prev.contacts,
          { ...newContact, value: newContact.value.trim() },
        ],
      }));
      setNewContact({ type: 'phone', value: '' });
      if (errors.contacts) {
        setErrors((prev) => ({ ...prev, contacts: '' }));
      }
    } else {
      showToast('Введіть контактні дані', 'warning', 3000);
    }
  };

  const handleRemoveContact = (index) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
  };

  const handleAddTag = () => {
    if (customTag.trim() && !formData.tags.includes(customTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, customTag.trim()],
      }));
      setCustomTag('');
    } else if (customTag.trim() && formData.tags.includes(customTag.trim())) {
      showToast('Такий тег вже додано', 'info', 2000);
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Можна завантажити тільки зображення', 'error', 3000);
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      showToast('Фото має бути до 5 MB', 'error', 3000);
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    setFormData((prev) => ({
      ...prev,
      imageFile: file,
      imagePreview: previewUrl,
    }));

    showToast('Фото успішно завантажено', 'success', 2000);
  };

  const handleRemoveImage = () => {
    if (formData.imagePreview) {
      URL.revokeObjectURL(formData.imagePreview);
    }

    setFormData((prev) => ({
      ...prev,
      imageFile: null,
      imagePreview: '',
    }));

    showToast('Фото видалено', 'info', 2000);
  };

  const uploadJobImage = async (file) => {
    if (!file || !user?.id) return null;

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${user.id}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('job-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('job-images').getPublicUrl(fileName);

    return data?.publicUrl || null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (postType === 'job') {
        const salaryDisplay = `${formData.salary} ${formData.salaryPeriod === 'hour' ? 'Kč/год' : 'Kč/міс'}`;

        const tags = [
          ...(formData.language
            ? [LANGUAGES.find((l) => l.id === formData.language)?.label]
            : []),
          ...(formData.contractType
            ? [
                CONTRACT_TYPES.find((c) => c.id === formData.contractType)
                  ?.label,
              ]
            : []),
          ...(formData.experience
            ? [
                EXPERIENCE_LEVELS.find((e) => e.id === formData.experience)
                  ?.label,
              ]
            : []),
          ...(formData.housing
            ? [HOUSING_OPTIONS.find((h) => h.id === formData.housing)?.label]
            : []),
          ...(formData.medicalInsurance === true ? ['Медстраховка'] : []),
          ...(formData.advances === true ? ['Є аванси'] : []),
          ...(formData.genderAudience
            ? [
                GENDER_AUDIENCE_OPTIONS.find(
                  (g) => g.id === formData.genderAudience,
                )?.label,
              ]
            : []),
          ...formData.tags,
          ...(formData.remote ? ['Віддалена робота'] : []),
        ].filter(Boolean);

        let imageUrl = null;

        if (formData.imageFile) {
          try {
            imageUrl = await uploadJobImage(formData.imageFile);
          } catch (uploadError) {
            console.error('Image upload error:', uploadError);
            showToast(
              'Не вдалося завантажити фото, але оголошення буде створено',
              'warning',
              4000,
            );
          }
        }

        const newJob = {
          title: formData.title,
          company: formData.company,
          city: formData.city,
          salary: normalizeSalary(formData.salary, formData.salaryPeriod),
          schedule:
            EMPLOYMENT_TYPES.find((t) => t.id === formData.schedule)?.label ||
            formData.schedule,
          industry: formData.industry,
          tags: tags,
          contacts: formData.contacts,
          description: formData.description,
          contract_type: formData.contractType,
          work_type: formData.workType,
          experience: formData.experience,
          language: formData.language,
          housing: formData.housing,
          housing_payment_type: formData.housingPaymentType || null,
          housing_price:
            formData.housingPaymentType === 'paid' && formData.housingPrice
              ? Number(formData.housingPrice)
              : null,
          housing_price_period:
            formData.housingPaymentType === 'paid'
              ? formData.housingPricePeriod
              : null,
          housing_note:
            formData.housing === 'help'
              ? formData.housingNote?.trim() || null
              : null,
          medical_insurance: formData.medicalInsurance,
          advances: formData.advances,
          couples: formData.couples,
          gender_audience: formData.genderAudience || null,
          remote: formData.remote,
          image_url: imageUrl,
          is_vip: false,
        };

        await addJob(newJob);
      } else {
        const salaryDisplay = `${formData.salary} ${formData.salaryPeriod === 'hour' ? 'Kč/год' : 'Kč/міс'}`;

        const newResume = {
          title: formData.title,
          name: formData.company,
          city: formData.city,
          salary: salaryDisplay,
          schedule:
            EMPLOYMENT_TYPES.find((t) => t.id === formData.schedule)?.label ||
            formData.schedule,
          experience: formData.experience,
          language: formData.language,
          education:
            EDUCATION_LEVELS.find((e) => e.id === formData.education)?.label ||
            formData.education,
          skills: formData.tags,
          contacts: formData.contacts,
          description: formData.description,
          is_vip: false,
        };

        await addResume(newResume);
      }

      showToast(
        'Оголошення успішно створено! Сторінка оновиться...',
        'success',
        3000,
      );
      onSuccess?.();

      setTimeout(() => {
        window.location.reload();
      }, 1500);

      onClose();
    } catch (error) {
      console.error('Error creating post:', error);

      // Детальне повідомлення про помилку
      let errorMessage = 'Помилка при створенні оголошення';

      if (error.message) {
        if (error.message.includes('duplicate')) {
          errorMessage = 'Таке оголошення вже існує';
        } else if (error.message.includes('permission')) {
          errorMessage = 'Немає прав для створення оголошення';
        } else if (error.message.includes('network')) {
          errorMessage = "Проблема з мережею. Перевірте з'єднання";
        } else {
          errorMessage = `Помилка: ${error.message}`;
        }
      }

      showToast(errorMessage, 'error', 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBooleanFieldChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    let nextValue = type === 'checkbox' ? checked : value;

    if (name === 'salary') {
      nextValue = value.replace(/[^\d\s\-–—]/g, '').replace(/\s+/g, '');
    }

    if (name === 'housingPrice') {
      nextValue = value.replace(/[^\d]/g, '');
    }

    if (
      name === 'housing' ||
      name === 'housingPaymentType' ||
      name === 'housingPrice'
    ) {
      setErrors((prev) => ({
        ...prev,
        housingPaymentType: '',
        housingPrice: '',
      }));
    }

    // Очищаємо помилки для boolean полів при зміні
    if (
      name === 'medicalInsurance' ||
      name === 'advances' ||
      name === 'couples'
    ) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: nextValue,
      };

      if (name === 'housing') {
        if (value !== 'provide') {
          updated.housingPaymentType = '';
          updated.housingPrice = '';
          updated.housingPricePeriod = 'month';
        }

        if (value !== 'help') {
          updated.housingNote = '';
        }
      }

      if (name === 'housingPaymentType' && value !== 'paid') {
        updated.housingPrice = '';
        updated.housingPricePeriod = 'month';
      }

      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleClose = () => {
    onClose();
  };

  const renderJobFilters = () => (
    <>
      <div className={fieldGroupClass}>
        <label>Галузь</label>
        <CustomSelect
          value={formData.industry}
          onChange={(e) =>
            handleInputChange({
              target: {
                name: 'industry',
                value: e.target.value,
              },
            })
          }
          options={industryOptions}
          placeholder="Виберіть галузь"
          icon={<BriefcaseIcon size={14} />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={fieldGroupClass}>
          <label>Тип контракту</label>
          <CustomSelect
            value={formData.contractType}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'contractType',
                  value: e.target.value,
                },
              })
            }
            options={contractOptions}
            placeholder="Виберіть тип"
            icon={<Shield size={14} />}
          />
        </div>

        <div className={fieldGroupClass}>
          <label>Тип роботодавця</label>
          <CustomSelect
            value={formData.workType}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'workType',
                  value: e.target.value,
                },
              })
            }
            options={workTypeOptions}
            placeholder="Виберіть тип"
            icon={<BuildingIcon size={14} />}
          />
        </div>
      </div>

      {errors.typeRequired && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-600">
          {errors.typeRequired}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={fieldGroupClass}>
          <label>Досвід</label>
          <CustomSelect
            value={formData.experience}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'experience',
                  value: e.target.value,
                },
              })
            }
            options={experienceOptions}
            placeholder="Виберіть досвід"
            icon={<GraduationCap size={14} />}
          />
        </div>

        <div className={fieldGroupClass}>
          <label>Рівень мови</label>
          <CustomSelect
            value={formData.language}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'language',
                  value: e.target.value,
                },
              })
            }
            options={languageOptions}
            placeholder="Виберіть рівень"
            icon={<Languages size={14} />}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={fieldGroupClass}>
          <label>Житло *</label>
          <CustomSelect
            value={formData.housing}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'housing',
                  value: e.target.value,
                },
              })
            }
            options={housingOptions}
            placeholder="Виберіть варіант"
            icon={<Home size={14} />}
            error={!!errors.housing}
          />
          {errors.housing && (
            <div className={smallErrorClass}>{errors.housing}</div>
          )}

          {formData.housing === 'provide' && (
            <div className="mt-3 grid gap-3">
              <CustomSelect
                value={formData.housingPaymentType}
                onChange={(e) =>
                  handleInputChange({
                    target: {
                      name: 'housingPaymentType',
                      value: e.target.value,
                    },
                  })
                }
                options={housingPaymentOptions}
                placeholder="Безкоштовно чи платно"
                error={!!errors.housingPaymentType}
              />

              {errors.housingPaymentType && (
                <div className={smallErrorClass}>
                  {errors.housingPaymentType}
                </div>
              )}

              {formData.housingPaymentType === 'paid' && (
                <>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_145px]">
                    <input
                      type="text"
                      name="housingPrice"
                      value={formData.housingPrice}
                      onChange={handleInputChange}
                      placeholder="Ціна"
                      inputMode="numeric"
                      className={errors.housingPrice ? 'error' : ''}
                    />

                    <CustomSelect
                      value={formData.housingPricePeriod}
                      onChange={(e) =>
                        handleInputChange({
                          target: {
                            name: 'housingPricePeriod',
                            value: e.target.value,
                          },
                        })
                      }
                      options={housingPricePeriodOptions}
                      placeholder="Період"
                    />
                  </div>

                  {errors.housingPrice && (
                    <div className={smallErrorClass}>{errors.housingPrice}</div>
                  )}
                </>
              )}
            </div>
          )}

          {formData.housing === 'help' && (
            <div className="mt-3 grid gap-3">
              <input
                type="text"
                name="housingNote"
                value={formData.housingNote}
                onChange={handleInputChange}
                placeholder="Наприклад: Допомагаємо знайти житло"
              />
            </div>
          )}
        </div>

        <div className={fieldGroupClass}>
          <label>Для кого вакансія</label>
          <CustomSelect
            value={formData.genderAudience}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                genderAudience: e.target.value,
              }))
            }
            options={genderAudienceOptions}
            placeholder="Оберіть"
            icon={<Users size={16} />}
          />
        </div>
      </div>

      <div className={fieldGroupClass}>
        <label>Медстраховка *</label>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.medicalInsurance === true ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('medicalInsurance', true)}
          >
            Є
          </button>
          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.medicalInsurance === false ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('medicalInsurance', false)}
          >
            Немає
          </button>
          {formData.medicalInsurance !== null && (
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500 transition hover:bg-red-100"
              onClick={() => handleBooleanFieldChange('medicalInsurance', null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.medicalInsurance && (
          <div className={smallErrorClass}>{errors.medicalInsurance}</div>
        )}
      </div>

      <div className={fieldGroupClass}>
        <label>Аванси *</label>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.advances === true ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('advances', true)}
          >
            Є
          </button>
          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.advances === false ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('advances', false)}
          >
            Немає
          </button>
          {formData.advances !== null && (
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500 transition hover:bg-red-100"
              onClick={() => handleBooleanFieldChange('advances', null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.advances && (
          <div className={smallErrorClass}>{errors.advances}</div>
        )}
      </div>

      <div className={fieldGroupClass}>
        <label>Для сімейних пар *</label>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.couples === true ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('couples', true)}
          >
            Так
          </button>

          <button
            type="button"
            className={`min-h-10 rounded-xl px-4 text-sm font-black transition ${formData.couples === false ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100' : 'text-slate-500 hover:bg-white hover:text-slate-800'}`}
            onClick={() => handleBooleanFieldChange('couples', false)}
          >
            Ні
          </button>

          {formData.couples !== null && (
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500 transition hover:bg-red-100"
              onClick={() => handleBooleanFieldChange('couples', null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.couples && (
          <div className={smallErrorClass}>{errors.couples}</div>
        )}
      </div>
    </>
  );

  const renderResumeFilters = () => (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={fieldGroupClass}>
          <label>Досвід роботи *</label>
          <CustomSelect
            value={formData.experience}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'experience',
                  value: e.target.value,
                },
              })
            }
            options={experienceOptions}
            placeholder="Виберіть досвід"
            icon={<GraduationCap size={14} />}
            error={!!errors.experience}
          />
          {errors.experience && (
            <div className={smallErrorClass}>{errors.experience}</div>
          )}
        </div>

        <div className={fieldGroupClass}>
          <label>Рівень мови *</label>
          <CustomSelect
            value={formData.language}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: 'language',
                  value: e.target.value,
                },
              })
            }
            options={languageOptions}
            placeholder="Виберіть рівень"
            icon={<Languages size={14} />}
            error={!!errors.language}
          />
          {errors.language && (
            <div className={smallErrorClass}>{errors.language}</div>
          )}
        </div>
      </div>

      <div className={fieldGroupClass}>
        <label>Освіта *</label>
        <CustomSelect
          value={formData.education}
          onChange={(e) =>
            handleInputChange({
              target: {
                name: 'education',
                value: e.target.value,
              },
            })
          }
          options={educationOptions}
          placeholder="Виберіть освіту"
          icon={<School size={14} />}
          error={!!errors.education}
        />
        {errors.education && (
          <div className={smallErrorClass}>{errors.education}</div>
        )}
      </div>
    </>
  );

  return (
    <div className="fixed inset-0 z-[2100] flex items-center justify-center overflow-hidden bg-slate-950/55 px-2 backdrop-blur-md max-[640px]:items-end">
      <div
        className="relative flex max-h-[90dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-[32px] border border-white/70 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:max-h-[94dvh] max-[640px]:rounded-t-[30px] max-[640px]:rounded-b-none"
        ref={modalRef}
      >
        {!postType ? (
          <div className="relative max-h-[90dvh] overflow-y-auto px-8 py-9 max-[640px]:max-h-[88dvh] max-[640px]:px-4 max-[640px]:py-5 max-[380px]:px-3 max-[380px]:py-4">
            <button
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-500 shadow-sm backdrop-blur transition hover:rotate-90 hover:bg-slate-50 hover:text-slate-900 max-[640px]:right-3 max-[640px]:top-3 max-[640px]:h-9 max-[640px]:w-9 max-[380px]:h-8 max-[380px]:w-8"
              onClick={handleClose}
            >
              <X size={18} />
            </button>
            <div className="mb-7 pr-12 text-center max-[640px]:mb-4 max-[380px]:mb-3">
              <h2 className="text-[28px] font-black leading-tight tracking-[-0.045em] text-slate-950 max-[640px]:text-[22px] max-[380px]:text-[20px]">
                Створити оголошення
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500 max-[640px]:mt-1 max-[640px]:text-xs">
                Оберіть тип оголошення
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                className="group relative overflow-hidden rounded-[28px] border border-slate-200 bg-white/80 p-6 text-left shadow-[0_14px_34px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_22px_50px_rgba(15,23,42,0.10)] max-[640px]:rounded-[22px] max-[640px]:p-4 max-[380px]:p-3"
                onClick={() => setPostType('job')}
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner transition group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white max-[640px]:mb-3 max-[640px]:h-12 max-[640px]:w-12">
                  <Briefcase size={26} />
                </div>
                <h3 className="text-lg font-black tracking-[-0.02em] text-slate-950">
                  Я шукаю працівника
                </h3>
                <p>Розмістіть вакансію та знайдіть співробітників</p>
                <span className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.08em] text-emerald-700">
                  Для роботодавців
                </span>
              </button>
              <button
                className="group relative overflow-hidden rounded-[28px] border border-slate-200 bg-white/80 p-6 text-left shadow-[0_14px_34px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_22px_50px_rgba(15,23,42,0.10)] max-[640px]:rounded-[22px] max-[640px]:p-4 max-[380px]:p-3"
                onClick={() => setPostType('resume')}
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner transition group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white max-[640px]:mb-3 max-[640px]:h-12 max-[640px]:w-12">
                  <Users size={26} />
                </div>
                <h3 className="text-lg font-black tracking-[-0.02em] text-slate-950">
                  Я шукаю роботу
                </h3>
                <p>Розмістіть резюме та знайдіть роботодавця</p>
                <span className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.08em] text-emerald-700">
                  Для шукачів
                </span>
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex max-h-[90dvh] min-h-0 flex-1 flex-col max-[640px]:max-h-[94dvh]"
          >
            <div className="sticky top-0 z-30 grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-2xl max-[380px]:px-3">
              <button
                type="button"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 text-sm font-black text-emerald-700 transition hover:bg-emerald-100 max-[420px]:w-10 max-[420px]:px-0 max-[420px]:[&_span]:hidden"
                onClick={() => setPostType(null)}
              >
                <ArrowLeft size={18} />
                <span>Назад</span>
              </button>
              <h2 className="truncate text-center text-lg font-black tracking-[-0.03em] text-slate-950 max-[380px]:text-base">
                {postType === 'job' ? 'Нова вакансія' : 'Нове резюме'}
              </h2>
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:rotate-90 hover:bg-slate-100 hover:text-slate-900"
                onClick={handleClose}
              >
                <X size={20} />
              </button>
            </div>

            <div className="post-modal-form-body flex-1 space-y-4 overflow-y-auto px-5 py-5 [-webkit-overflow-scrolling:touch] max-[380px]:px-3 max-[380px]:py-4">
              {/* 1. ОСНОВНЕ */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <Briefcase size={14} />
                  Основне
                </div>

                <div className={fieldGroupClass}>
                  <label>
                    {postType === 'job'
                      ? 'Назва вакансії *'
                      : 'Бажана посада *'}
                  </label>
                  <input
                    type="text"
                    name="title"
                    placeholder={
                      postType === 'job'
                        ? 'Наприклад: Складський працівник'
                        : 'Наприклад: Водій, Кухар...'
                    }
                    value={formData.title}
                    onChange={handleInputChange}
                    className={errors.title ? 'error' : ''}
                  />
                  {errors.title && (
                    <div className={smallErrorClass}>{errors.title}</div>
                  )}
                </div>

                {postType === 'job' ? (
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] max-[640px]:grid-cols-1">
                    <div className="grid min-w-0 content-start gap-4">
                      <div className={fieldGroupClass}>
                        <label>Назва компанії *</label>
                        <IconInput
                          icon={Building}
                          type="text"
                          name="company"
                          placeholder="Введіть назву компанії"
                          value={formData.company}
                          onChange={handleInputChange}
                          error={!!errors.company}
                        />
                        {errors.company && (
                          <div className={smallErrorClass}>
                            {errors.company}
                          </div>
                        )}
                      </div>

                      <div className={fieldGroupClass}>
                        <label>Місто *</label>
                        <IconInput
                          icon={MapPin}
                          type="text"
                          name="city"
                          placeholder="Наприклад: Praha, Brno, Ostrava..."
                          value={formData.city}
                          onChange={handleInputChange}
                          error={!!errors.city}
                        />
                        {errors.city && (
                          <div className={smallErrorClass}>{errors.city}</div>
                        )}
                      </div>
                    </div>

                    <div className={`${fieldGroupClass} sm:text-center`}>
                      <label>
                        Фото вакансії <span>(необов’язково)</span>
                      </label>

                      {!formData.imagePreview ? (
                        <label className="block w-full cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            hidden
                          />
                          <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-[24px] border-2 border-dashed border-emerald-200 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.12),transparent_55%),linear-gradient(180deg,#ffffff,#f0fdf4)] p-4 text-center transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_30px_rgba(16,185,129,0.10)]">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                              <Upload size={20} />
                            </div>

                            <div className="grid gap-1 [&_span]:text-sm [&_span]:font-black [&_span]:text-slate-900 [&_small]:mx-auto [&_small]:max-w-[180px] [&_small]:text-xs [&_small]:font-semibold [&_small]:leading-5 [&_small]:text-slate-500">
                              <span>Додати фото</span>
                              <small>
                                Перетягніть або натисніть для вибору
                              </small>
                            </div>

                            <div className="grid justify-items-center gap-1">
                              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-700 ring-1 ring-emerald-100">
                                PNG / JPG / WEBP
                              </span>
                              <span className="text-[11px] font-semibold text-slate-400">
                                до 5 MB
                              </span>
                            </div>
                          </div>
                        </label>
                      ) : (
                        <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
                          <img
                            src={formData.imagePreview}
                            alt="Попередній перегляд"
                            className="h-44 w-full object-cover"
                          />

                          <div className="grid gap-2 p-2">
                            <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 px-3 text-sm font-black text-emerald-700 transition hover:bg-emerald-100">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                hidden
                              />
                              Змінити
                            </label>

                            <button
                              type="button"
                              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 text-sm font-black text-red-600 transition hover:bg-red-100"
                              onClick={handleRemoveImage}
                            >
                              <Trash2 size={16} />
                              Видалити
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={fieldGroupClass}>
                      <label>Ваше ім'я *</label>
                      <div className="relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-1/2 [&>svg]:z-10 [&>svg]:-translate-y-1/2 [&>svg]:text-slate-400 [&>input]:pl-11">
                        <User size={16} />
                        <input
                          type="text"
                          name="company"
                          placeholder="Введіть ваше ім'я"
                          value={formData.company}
                          onChange={handleInputChange}
                          className={errors.company ? 'error' : ''}
                        />
                      </div>
                      {errors.company && (
                        <div className={smallErrorClass}>{errors.company}</div>
                      )}
                    </div>

                    <div className={fieldGroupClass}>
                      <label>Місто *</label>
                      <div className="relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-1/2 [&>svg]:z-10 [&>svg]:-translate-y-1/2 [&>svg]:text-slate-400 [&>input]:pl-11">
                        <MapPin size={16} />
                        <input
                          type="text"
                          name="city"
                          placeholder="Наприклад: Praha, Brno, Ostrava..."
                          value={formData.city}
                          onChange={handleInputChange}
                          className={`${errors.city ? 'error' : ''} !pl-11`}
                        />
                      </div>
                      {errors.city && (
                        <div className={smallErrorClass}>{errors.city}</div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* 2. ЗАРПЛАТА І ГРАФІК */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <DollarSign size={14} />
                  Зарплата і графік
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className={fieldGroupClass}>
                    <label>Зарплата *</label>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
                      <input
                        type="text"
                        name="salary"
                        placeholder={
                          formData.salaryPeriod === 'hour'
                            ? 'Наприклад: 150 або 150-170'
                            : 'Наприклад: 35000 або 35000-42000'
                        }
                        value={formData.salary}
                        onChange={handleInputChange}
                        className={errors.salary ? 'error' : ''}
                      />
                      <CustomSelect
                        value={formData.salaryPeriod}
                        onChange={(e) =>
                          handleInputChange({
                            target: {
                              name: 'salaryPeriod',
                              value: e.target.value,
                            },
                          })
                        }
                        options={salaryPeriodOptions}
                        placeholder="Період"
                      />
                    </div>
                    {errors.salary && (
                      <div className={smallErrorClass}>{errors.salary}</div>
                    )}
                  </div>

                  <div className={fieldGroupClass}>
                    <label>Тип зайнятості *</label>
                    <CustomSelect
                      value={formData.schedule}
                      onChange={(e) =>
                        handleInputChange({
                          target: {
                            name: 'schedule',
                            value: e.target.value,
                          },
                        })
                      }
                      options={employmentOptions}
                      placeholder="Виберіть тип"
                      icon={<Clock size={14} />}
                      error={!!errors.schedule}
                    />
                    {errors.schedule && (
                      <div className={smallErrorClass}>{errors.schedule}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. ДЕТАЛІ */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <Shield size={14} />
                  Деталі
                </div>

                {postType === 'job' && renderJobFilters()}
                {postType === 'resume' && renderResumeFilters()}
              </div>

              {/* 4. ОПИС */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <HelpCircle size={14} />
                  Опис
                </div>

                <div className={fieldGroupClass}>
                  <label>Опис *</label>
                  <textarea
                    name="description"
                    rows="4"
                    placeholder={
                      postType === 'job'
                        ? "Опишіть обов'язки, вимоги до кандидата, умови роботи..."
                        : 'Розкажіть про себе, свій досвід, навички...'
                    }
                    value={formData.description}
                    onChange={handleInputChange}
                    className={errors.description ? 'error' : ''}
                  />
                  {errors.description && (
                    <div className={smallErrorClass}>{errors.description}</div>
                  )}
                </div>
              </div>

              {/* 5. ТЕГИ */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <Check size={14} />
                  Теги і навички
                </div>

                <div className={fieldGroupClass}>
                  <label>Теги</label>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <input
                      type="text"
                      placeholder="Наприклад: водійські права, англійська мова..."
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === 'Enter' &&
                        (e.preventDefault(), handleAddTag())
                      }
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 max-[640px]:w-full"
                    >
                      + Додати
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {formData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 [&_button]:flex [&_button]:h-5 [&_button]:w-5 [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:text-red-500 [&_button]:transition hover:[&_button]:bg-red-100"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6. ВІДДАЛЕНА РОБОТА */}
              {postType === 'job' && (
                <div className={sectionClass}>
                  <div className={sectionTitleClass}>
                    <Globe size={14} />
                    Формат роботи
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 max-[640px]:w-full">
                      <input
                        type="checkbox"
                        name="remote"
                        checked={formData.remote}
                        onChange={handleInputChange}
                      />
                      <Globe size={16} />
                      <span>Віддалена робота</span>
                    </label>
                  </div>
                </div>
              )}

              {/* 7. КОНТАКТИ */}
              <div className={sectionClass}>
                <div className={sectionTitleClass}>
                  <Phone size={14} />
                  Контакти
                </div>

                <div className={fieldGroupClass}>
                  <label>Контакти для зв'язку *</label>

                  <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-3">
                    <div className="grid gap-3 sm:grid-cols-[210px_minmax(0,1fr)_auto]">
                      <CustomSelect
                        value={newContact.type}
                        onChange={(e) =>
                          setNewContact({
                            ...newContact,
                            type: e.target.value,
                          })
                        }
                        options={contactTypeOptions}
                        placeholder="Тип контакту"
                        className="min-w-0"
                      />

                      <input
                        type="text"
                        placeholder={
                          newContact.type === 'email'
                            ? 'example@email.com'
                            : '+420 XXX XXX XXX'
                        }
                        value={newContact.value}
                        onChange={(e) =>
                          setNewContact({
                            ...newContact,
                            value: e.target.value,
                          })
                        }
                        onKeyDown={(e) =>
                          e.key === 'Enter' &&
                          (e.preventDefault(), handleAddContact())
                        }
                        className={inputBaseClass}
                      />

                      <button
                        type="button"
                        onClick={handleAddContact}
                        className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 max-[640px]:w-full"
                      >
                        + Додати
                      </button>
                    </div>
                  </div>

                  {formData.contacts.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {formData.contacts.map((contact, index) => {
                        const ContactIcon =
                          CONTACT_TYPES.find((t) => t.id === contact.type)
                            ?.icon || Phone;
                        const contactLabel =
                          CONTACT_TYPES.find((t) => t.id === contact.type)
                            ?.label || contact.type;

                        return (
                          <span
                            key={index}
                            className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 max-[640px]:w-full max-[640px]:rounded-2xl max-[640px]:py-2 [&_button]:ml-auto [&_button]:flex [&_button]:h-5 [&_button]:w-5 [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:text-red-500 hover:[&_button]:bg-red-100"
                          >
                            <ContactIcon size={14} />
                            <span>{contact.value}</span>
                            <span className="shrink-0 text-[10px] font-bold text-slate-400">
                              ({contactLabel})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveContact(index)}
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {errors.contacts && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-600">
                      {errors.contacts}
                    </div>
                  )}

                  <div className="mt-3 rounded-2xl border-l-4 border-emerald-500 bg-emerald-50 px-3 py-2 text-xs font-semibold leading-5 text-emerald-700">
                    * Додайте хоча б один спосіб зв&apos;язку
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 z-30 border-t border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-2xl max-[380px]:px-3 max-[380px]:pb-[calc(12px+env(safe-area-inset-bottom))]">
              <button
                type="submit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-base font-black text-white shadow-[0_16px_36px_rgba(16,185,129,0.30)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Публікація...' : 'Опублікувати'}
                {!isSubmitting && <Check size={16} />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default PostModal;
