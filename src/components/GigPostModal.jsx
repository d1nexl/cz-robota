// src/components/Gigs/GigPostModal.jsx
import { useState, useRef, useEffect, useMemo } from 'react';
import {
  X,
  MapPin,
  DollarSign,
  Calendar,
  Clock,
  Truck,
  ArrowLeft,
  Check,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Briefcase,
  HelpCircle,
  ChevronDown,
  User,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import { useGigs } from './contexts/GigsContext';

const PAYMENT_TIMINGS = [
  { id: 'immediate', label: 'Одразу після роботи' },
  { id: 'next_day', label: 'Наступного дня' },
  { id: 'within_3_days', label: 'Протягом 3 днів' },
  { id: 'weekly', label: 'Щотижнево' },
  { id: 'negotiable', label: 'Домовляємось' },
];

const TRANSPORT_OPTIONS = [
  { id: 'none', label: 'Не надається' },
  { id: 'provided', label: 'Надається' },
  { id: 'compensation', label: 'Компенсація проїзду' },
];

const CONTACT_TYPES = [
  { id: 'phone', label: 'Телефон', icon: Phone },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'viber', label: 'Viber', icon: MessageSquare },
  { id: 'telegram', label: 'Telegram', icon: Send },
  { id: 'email', label: 'Email', icon: Mail },
];

const inputBaseClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const fieldGroupClass =
  'post-form-group grid min-w-0 content-start gap-2 [&>label]:text-[13px] [&>label]:font-black [&>label]:leading-snug [&>label]:text-slate-700 [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-2xl [&_input]:border [&_input]:border-slate-200 [&_input]:bg-white [&_input]:px-4 [&_input]:py-3 [&_input]:text-sm [&_input]:font-bold [&_input]:text-slate-900 [&_input]:outline-none [&_input]:transition [&_input]:placeholder:text-slate-400 [&_input]:hover:border-emerald-200 [&_input]:focus:border-emerald-300 [&_input]:focus:bg-white [&_input]:focus:ring-4 [&_input]:focus:ring-emerald-100 [&_input.error]:border-red-300 [&_input.error]:bg-red-50 [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-none [&_textarea]:rounded-2xl [&_textarea]:border [&_textarea]:border-slate-200 [&_textarea]:bg-white [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-sm [&_textarea]:font-semibold [&_textarea]:leading-6 [&_textarea]:text-slate-900 [&_textarea]:outline-none [&_textarea]:transition [&_textarea]:placeholder:text-slate-400 [&_textarea]:hover:border-emerald-200 [&_textarea]:focus:border-emerald-300 [&_textarea]:focus:bg-white [&_textarea]:focus:ring-4 [&_textarea]:focus:ring-emerald-100 [&_textarea.error]:border-red-300 [&_textarea.error]:bg-red-50';

const smallErrorClass = 'text-[11px] font-bold text-red-500';
const sectionClass =
  'post-form-section relative grid gap-4 rounded-[24px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_32%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.045)] max-[380px]:rounded-[20px] max-[380px]:p-3';
const sectionTitleClass =
  'post-section-title inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700';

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

      if (bottomInside + 16 > visibleBottom) {
        modalBody.scrollTo({
          top: bottomInside - modalBody.clientHeight + 16,
          behavior: 'smooth',
        });
      } else if (topInside - 12 < visibleTop) {
        modalBody.scrollTo({
          top: Math.max(0, topInside - 12),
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
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border bg-white px-3.5 py-3 text-left text-sm font-bold shadow-sm outline-none transition hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px] ${
          error
            ? 'border-red-300 bg-red-50'
            : isOpen
              ? 'border-emerald-300 ring-4 ring-emerald-100'
              : 'border-slate-200'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {icon && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              {icon}
            </span>
          )}

          <span
            className={`min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap ${
              selectedOption ? 'text-slate-900' : 'text-slate-400'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <div className="flex h-5 w-5 shrink-0 items-center justify-center">
          <ChevronDown
            size={18}
            className={`text-slate-400 transition duration-200 ${
              isOpen ? 'rotate-180 text-emerald-600' : ''
            }`}
          />
        </div>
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
              onClick={() => handleSelect(option.value)}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left text-sm font-bold transition max-[380px]:text-[15px] ${
                value === option.value
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="min-w-0 flex-1 break-words leading-snug">
                {option.label}
              </span>

              {value === option.value && (
                <Check
                  size={16}
                  strokeWidth={3}
                  className="shrink-0 text-emerald-600"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function GigPostModal({ isOpen, onClose, onSuccess }) {
  const { user, setIsLoginOpen } = useAuth();
  const { showToast } = useToast();
  const { addGig } = useGigs();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const modalRef = useRef(null);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    city: '',
    salary: '',
    salaryType: 'fixed',
    paymentTiming: 'immediate',
    transport: 'none',
    startDate: '',
    endDate: '',
    description: '',
    tags: [],
    contacts: [],
    remote: false,
  });
  const [customTag, setCustomTag] = useState('');
  const [newContact, setNewContact] = useState({ type: 'phone', value: '' });
  const [errors, setErrors] = useState({});

  const salaryTypeOptions = [
    { value: 'fixed', label: 'Фіксована' },
    { value: 'hour', label: 'Погодинна' },
    { value: 'day', label: 'Поденна' },
  ];

  const paymentTimingOptions = PAYMENT_TIMINGS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const transportOptions = TRANSPORT_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const contactTypeOptions = CONTACT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  useEffect(() => {
    if (!isOpen) {
      setFormData({
        title: '',
        company: '',
        city: '',
        salary: '',
        salaryType: 'fixed',
        paymentTiming: 'immediate',
        transport: 'none',
        startDate: '',
        endDate: '',
        description: '',
        tags: [],
        contacts: [],
        remote: false,
      });
      setCustomTag('');
      setNewContact({ type: 'phone', value: '' });
      setErrors({});
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && user?.name && !formData.company) {
      setFormData((prev) => ({ ...prev, company: user.name }));
    }
  }, [isOpen, user?.name, formData.company]);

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
              <Briefcase size={48} />
            </div>
            <h3>Увійдіть в акаунт</h3>
            <p>Щоб створити фушку, потрібно авторизуватися</p>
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

    if (!formData.title.trim()) {
      newErrors.title = 'Вкажіть назву';
      errorMessages.push('Вкажіть назву фушки');
    }
    if (!formData.city.trim()) {
      newErrors.city = 'Вкажіть місто';
      errorMessages.push('Вкажіть місто');
    }
    if (!formData.salary.trim()) {
      newErrors.salary = 'Вкажіть оплату';
      errorMessages.push('Вкажіть оплату');
    } else {
      const salaryPattern = /^\d+([\-–—]\d+)?$/;
      if (!salaryPattern.test(formData.salary.trim())) {
        newErrors.salary = 'Оплата має бути числом або діапазоном (наприклад: 500 або 500-1000)';
        errorMessages.push('Оплата має бути числом або діапазоном (наприклад: 500 або 500-1000)');
      }
    }
    if (!formData.startDate) {
      newErrors.startDate = 'Вкажіть дату початку';
      errorMessages.push('Вкажіть дату початку');
    }
    if (!formData.endDate) {
      newErrors.endDate = 'Вкажіть дату закінчення';
      errorMessages.push('Вкажіть дату закінчення');
    }
    if (formData.startDate && formData.endDate && new Date(formData.startDate) > new Date(formData.endDate)) {
      newErrors.endDate = 'Дата завершення має бути пізнішою за дату початку';
      errorMessages.push('Дата завершення має бути пізнішою за дату початку');
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Додайте опис';
      errorMessages.push('Додайте опис');
    }
    if (formData.contacts.length === 0) {
      newErrors.contacts = "Додайте хоча б один спосіб зв'язку";
      errorMessages.push("Додайте хоча б один спосіб зв'язку");
    }

    setErrors(newErrors);
    if (errorMessages.length > 0) {
      showToast(errorMessages[0], 'warning', 4000);
    }
    return errorMessages.length === 0;
  };

  const handleAddContact = () => {
    if (newContact.value.trim()) {
      setFormData((prev) => ({
        ...prev,
        contacts: [...prev.contacts, { ...newContact, value: newContact.value.trim() }],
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

  const handleCustomSelectChange = (name) => (e) => {
  const { value } = e.target;
  setFormData((prev) => ({ ...prev, [name]: value }));
  if (errors[name]) {
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }
};

const handleSalaryTypeChange = (e) => {
  const { value } = e.target;
  setFormData((prev) => ({ ...prev, salaryType: value }));
  if (errors.salaryType) {
    setErrors((prev) => ({ ...prev, salaryType: '' }));
  }
};

const handlePaymentTimingChange = (e) => {
  const { value } = e.target;
  setFormData((prev) => ({ ...prev, paymentTiming: value }));
  if (errors.paymentTiming) {
    setErrors((prev) => ({ ...prev, paymentTiming: '' }));
  }
};

const handleTransportChange = (e) => {
  const { value } = e.target;
  setFormData((prev) => ({ ...prev, transport: value }));
  if (errors.transport) {
    setErrors((prev) => ({ ...prev, transport: '' }));
  }
};

const handleContactTypeChange = (e) => {
  const { value } = e.target;
  setNewContact((prev) => ({ ...prev, type: value }));
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        showToast('Невірний формат дати', 'error', 3000);
        setIsSubmitting(false);
        return;
      }

      const expiresAt = new Date(endDate);
      expiresAt.setHours(23, 59, 59, 999);

      const formattedStartDate = startDate.toISOString().split('T')[0];
      const formattedEndDate = endDate.toISOString().split('T')[0];
      const formattedExpiresAt = expiresAt.toISOString();

      const newGig = {
        title: formData.title.trim(),
        company: formData.company?.trim() || user.name || 'Користувач',
        city: formData.city.trim(),
        salary: `${formData.salary.trim()} Kč`,
        salary_type: formData.salaryType,
        payment_timing: formData.paymentTiming,
        transport: formData.transport,
        start_date: formattedStartDate,
        end_date: formattedEndDate,
        expires_at: formattedExpiresAt,
        description: formData.description?.trim() || '',
        tags: formData.tags,
        contacts: formData.contacts,
        remote: formData.remote,
        user_id: user.id,
        views: 0,
        is_vip: false,
        created_at: new Date().toISOString(),
      };

      await addGig(newGig);
      showToast('Фушку успішно опубліковано!', 'success', 3000);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error details:', error);
      showToast(`Помилка: ${error.message || 'Невідома помилка'}`, 'error', 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    let nextValue = type === 'checkbox' ? checked : value;

    if (name === 'salary') {
      nextValue = value.replace(/[^\d\s\-–—]/g, '').replace(/\s+/g, '');
    }

    setFormData((prev) => ({ ...prev, [name]: nextValue }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2100] flex items-center justify-center overflow-hidden bg-slate-950/55 px-2 backdrop-blur-md max-[640px]:items-end">
      <div
        className="relative flex max-h-[90dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-[32px] border border-white/70 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:max-h-[94dvh] max-[640px]:rounded-t-[30px] max-[640px]:rounded-b-none"
        ref={modalRef}
      >
        <form onSubmit={handleSubmit} className="flex max-h-[90dvh] min-h-0 flex-1 flex-col max-[640px]:max-h-[94dvh]">
          <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-2xl max-[380px]:px-3">
  <div className="w-10" /> {/* Пустий div для симетрії */}
  <h2 className="truncate text-center text-lg font-black tracking-[-0.03em] text-slate-950 max-[380px]:text-base">
    Нова фушка (підробіток)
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
                <label>Назва фушки *</label>
                <input
                  type="text"
                  name="title"
                  placeholder="Наприклад: Допомога з переїздом"
                  value={formData.title}
                  onChange={handleInputChange}
                  className={errors.title ? 'error' : ''}
                />
                {errors.title && <div className={smallErrorClass}>{errors.title}</div>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={fieldGroupClass}>
                  <label>Ваше ім'я або назва *</label>
                  <input
                    type="text"
                    name="company"
                    placeholder="Введіть ваше ім'я"
                    value={formData.company}
                    onChange={handleInputChange}
                    className={errors.company ? 'error' : ''}
                  />
                </div>

                <div className={fieldGroupClass}>
                  <label>Місто *</label>
                  <input
                    type="text"
                    name="city"
                    placeholder="Наприклад: Praha, Brno..."
                    value={formData.city}
                    onChange={handleInputChange}
                    className={errors.city ? 'error' : ''}
                  />
                  {errors.city && <div className={smallErrorClass}>{errors.city}</div>}
                </div>
              </div>
            </div>

            {/* 2. ОПЛАТА ТА ГРАФІК */}
            <div className={sectionClass}>
              <div className={sectionTitleClass}>
                <DollarSign size={14} />
                Оплата та графік
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={fieldGroupClass}>
                  <label>Сума оплати *</label>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
                    <input
                      type="text"
                      name="salary"
                      placeholder="Наприклад: 500 або 500-1000"
                      value={formData.salary}
                      onChange={handleInputChange}
                      className={errors.salary ? 'error' : ''}
                    />
                    <CustomSelect
  value={formData.salaryType}
  onChange={handleSalaryTypeChange}
  options={salaryTypeOptions}
  placeholder="Тип"
/>
                  </div>
                  {errors.salary && <div className={smallErrorClass}>{errors.salary}</div>}
                </div>

                <div className={fieldGroupClass}>
                  <label>Коли оплата *</label>
                  <CustomSelect
  value={formData.paymentTiming}
  onChange={handlePaymentTimingChange}
  options={paymentTimingOptions}
  placeholder="Виберіть"
  icon={<Clock size={14} />}
  error={!!errors.paymentTiming}
/>
                </div>
              </div>

              <div className={fieldGroupClass}>
                <label>Транспорт/довіз</label>
                <CustomSelect
  value={formData.transport}
  onChange={handleTransportChange}
  options={transportOptions}
  placeholder="Виберіть"
  icon={<Truck size={14} />}
/>
              </div>
            </div>

            {/* 3. ДАТИ */}
            <div className={sectionClass}>
              <div className={sectionTitleClass}>
                <Calendar size={14} />
                Дати проведення
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={fieldGroupClass}>
                  <label>Дата початку *</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleInputChange}
                    className={`${errors.startDate ? 'error' : ''} w-full min-w-0 appearance-none`}
                  />
                  {errors.startDate && <div className={smallErrorClass}>{errors.startDate}</div>}
                </div>

                <div className={fieldGroupClass}>
                  <label>Дата завершення *</label>
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleInputChange}
                    className={`${errors.endDate ? 'error' : ''} w-full min-w-0 appearance-none`}
                  />
                  {errors.endDate && <div className={smallErrorClass}>{errors.endDate}</div>}
                </div>
              </div>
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
                  placeholder="Опишіть що потрібно зробити, умови роботи..."
                  value={formData.description}
                  onChange={handleInputChange}
                  className={errors.description ? 'error' : ''}
                />
                {errors.description && <div className={smallErrorClass}>{errors.description}</div>}
              </div>
            </div>

            {/* 5. ТЕГИ */}
            <div className={sectionClass}>
              <div className={sectionTitleClass}>
                <Check size={14} />
                Теги
              </div>

              <div className={fieldGroupClass}>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input
                    type="text"
                    placeholder="Наприклад: терміново, допомога, переїзд..."
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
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
                      <button type="button" onClick={() => handleRemoveTag(tag)}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 6. ВІДДАЛЕНА РОБОТА */}
            <div className={sectionClass}>
              <div className={sectionTitleClass}>
                <Check size={14} />
                Формат роботи
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 max-[640px]:w-full">
                <input type="checkbox" name="remote" checked={formData.remote} onChange={handleInputChange} />
                <span>Віддалена робота (онлайн)</span>
              </label>
            </div>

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
  onChange={handleContactTypeChange}
  options={contactTypeOptions}
  placeholder="Тип контакту"
  className="min-w-0"
/>

                    <input
                      type="text"
                      placeholder={newContact.type === 'email' ? 'example@email.com' : '+420 XXX XXX XXX'}
                      value={newContact.value}
                      onChange={(e) => setNewContact({ ...newContact, value: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddContact())}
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
                      const ContactIcon = CONTACT_TYPES.find((t) => t.id === contact.type)?.icon || Phone;
                      const contactLabel = CONTACT_TYPES.find((t) => t.id === contact.type)?.label || contact.type;

                      return (
                        <span
                          key={index}
                          className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 max-[640px]:w-full max-[640px]:rounded-2xl max-[640px]:py-2 [&_button]:ml-auto [&_button]:flex [&_button]:h-5 [&_button]:w-5 [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:text-red-500 hover:[&_button]:bg-red-100"
                        >
                          <ContactIcon size={14} />
                          <span>{contact.value}</span>
                          <span className="shrink-0 text-[10px] font-bold text-slate-400">({contactLabel})</span>
                          <button type="button" onClick={() => handleRemoveContact(index)}>×</button>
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
              {isSubmitting ? 'Публікація...' : 'Опублікувати фушку'}
              {!isSubmitting && <Check size={16} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default GigPostModal;