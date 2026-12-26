import { useId, useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { field } from '../detail/ApplyModal';
import { contactType } from '../detail/contactTypes';
import { CITIES, CONTACTS } from './options';
import { splitSkills } from '../../utils/skills';

const wrong = '!border-[#E5697D] !bg-[#FFF1F3]';

export function ErrorText({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} data-error="true" className="text-[15px] font-medium text-[#B4233B]">
      {children}
    </p>
  );
}

export function TextField({ label, hint, error, className = '', ...input }) {
  const id = useId();
  return (
    <div className="grid min-w-0 content-start gap-2">
      <label htmlFor={id} className="text-base font-semibold">
        {label}
        {hint && <span className="font-normal text-[#48655C]"> {hint}</span>}
      </label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${field} h-14 ${error ? wrong : ''} ${className}`}
        {...input}
      />
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}

// Група з підписом для кнопок вибору
export function Group({ label, hint, error, children }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="grid min-w-0 content-start gap-2.5">
      <span id={id} className="text-base font-semibold">
        {label}
        {hint && <span className="font-normal text-[#48655C]"> {hint}</span>}
      </span>
      {children}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

// Усі варіанти видно одразу, без випадних списків.
// Необов'язковий вибір знімається повторним натисканням
export function Choices({ options, value, onChange, optional = false }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(({ id, label, hint, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(optional && value === id ? '' : id)}
          className="choice"
        >
          {Icon && <Icon size={18} strokeWidth={2} className="choice__icon" />}
          <span>
            {label}
            {hint && <span className="choice__hint"> {hint}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

// Перемикач із двох-трьох коротких варіантів в одному рядку
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex w-fit shrink-0 rounded-[18px] bg-[#E1F3EC] p-1">
      {options.map(({ id, label: text }) => (
        <button
          key={String(id)}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`press min-h-11 whitespace-nowrap rounded-[14px] px-4 text-[15px] font-semibold transition ${
            value === id
              ? 'bg-white text-emerald-800 shadow-[0_6px_14px_-8px_rgba(4,90,72,0.7)]'
              : 'text-[#48655C] hover:text-ink'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

const YES_NO = [
  { id: true, label: 'Так' },
  { id: false, label: 'Ні' },
];

export function YesNo({ icon: Icon, label, value, onChange }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon size={21} strokeWidth={1.9} className="shrink-0 text-emerald-700" />
      <span className="min-w-0 flex-1 text-base font-medium leading-snug">{label}</span>
      <Segmented
        label={label}
        options={YES_NO}
        value={value}
        onChange={(next) => onChange(next === value ? null : next)}
      />
    </div>
  );
}

export function Switch({ icon: Icon, label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[20px] bg-[#F2FAF7] px-4 py-3 text-left transition hover:bg-[#E3F8EF]"
    >
      <Icon size={21} strokeWidth={1.9} className="shrink-0 text-emerald-700" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-base font-semibold">{label}</span>
        <span className="block text-[15px] text-[#48655C]">{hint}</span>
      </span>
      <span
        aria-hidden="true"
        className={`h-8 w-[54px] shrink-0 rounded-full p-1 transition-colors duration-300 ${checked ? 'bg-emerald-700' : 'bg-[#B9D3CA]'}`}
      >
        <span
          className={`block h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] ${checked ? 'translate-x-[22px]' : ''}`}
        />
      </span>
    </button>
  );
}

export function CityField({ value, onChange, error }) {
  return (
    <div className="grid gap-2.5">
      <TextField
        label="Місто"
        value={value}
        error={error}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Почніть писати або оберіть нижче"
      />
      <div className="flex flex-wrap gap-1.5">
        {CITIES.map((city) => (
          <button
            key={city}
            type="button"
            aria-pressed={value === city}
            onClick={() => onChange(city)}
            className="choice choice--small"
          >
            {city}
          </button>
        ))}
      </div>
    </div>
  );
}

const digits = (value) => value.replace(/\D/g, '').slice(0, 7);
const spaced = (value) => value.replace(/\B(?=(\d{3})+$)/g, ' ');

export function MoneyInput({ value, onChange, invalid, ...input }) {
  return (
    <span className="relative block min-w-0">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={spaced(value)}
        onChange={(event) => onChange(digits(event.target.value))}
        aria-invalid={invalid}
        className={`${field} h-14 !pr-11 ${invalid ? wrong : ''}`}
        {...input}
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base text-[#48655C]">
        Kč
      </span>
    </span>
  );
}

export function SalaryRange({ form, set, invalid, example }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <label className="grid gap-1.5 text-[15px] text-[#48655C]">
        Від
        <MoneyInput
          value={form.salaryFrom}
          onChange={(salaryFrom) => set({ salaryFrom })}
          invalid={invalid}
          placeholder={example[0]}
        />
      </label>
      <label className="grid gap-1.5 text-[15px] text-[#48655C]">
        До, якщо є
        <MoneyInput
          value={form.salaryTo}
          onChange={(salaryTo) => set({ salaryTo })}
          invalid={invalid}
          placeholder={example[1]}
        />
      </label>
    </div>
  );
}

export function Description({ value, onChange, error, placeholder, template }) {
  const id = useId();
  const ref = useRef(null);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <label htmlFor={id} className="text-base font-semibold">
          Опис
        </label>
        {!value.trim() && (
          <button
            type="button"
            onClick={() => {
              onChange(template);
              requestAnimationFrame(() => ref.current?.focus());
            }}
            className="link-line min-h-11 text-[15px] font-semibold text-emerald-700"
          >
            Вставити заготовку
          </button>
        )}
      </div>
      <textarea
        ref={ref}
        id={id}
        rows={8}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        className={`detail-scroll ${field} resize-y py-3.5 !font-normal leading-relaxed ${error ? wrong : ''}`}
      />
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

export function TagsField({ label, hint, value, onChange, placeholder, ideas }) {
  const [draft, setDraft] = useState('');
  const has = (tag) => value.some((item) => item.toLowerCase() === tag.toLowerCase());
  const add = (text) => {
    const next = splitSkills(text).filter((tag) => !has(tag));
    if (next.length) onChange([...value, ...next]);
    setDraft('');
  };
  const rest = ideas.filter((idea) => !has(idea));

  return (
    <Group label={label} hint={hint}>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex max-w-full items-center rounded-[22px] bg-emerald-700 pl-4 text-[15px] font-semibold text-white"
            >
              <span className="min-w-0 break-words py-2">{tag}</span>
              <button
                type="button"
                aria-label={`Прибрати ${tag}`}
                onClick={() => onChange(value.filter((item) => item !== tag))}
                className="close-btn grid h-11 w-10 shrink-0 place-items-center"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input
          type="text"
          aria-label={label}
          autoComplete="off"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => add(draft)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || !draft.trim()) return;
            event.preventDefault();
            add(draft);
          }}
          placeholder={placeholder}
          className={`${field} h-14 !pr-14`}
        />
        <button
          type="button"
          aria-label="Додати"
          disabled={!draft.trim()}
          onClick={() => add(draft)}
          className="press absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-[14px] bg-emerald-700 text-white transition disabled:opacity-0"
        >
          <Plus size={20} />
        </button>
      </div>
      {rest.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {rest.map((idea) => (
            <button key={idea} type="button" onClick={() => add(idea)} className="choice choice--small">
              <Plus size={15} className="choice__icon" />
              {idea}
            </button>
          ))}
        </div>
      )}
    </Group>
  );
}

const MAX_PHOTO = 5 * 1024 * 1024;

export function PhotoField({ preview, onChange }) {
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const take = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Можна додати тільки зображення');
    if (file.size > MAX_PHOTO) return setError('Фото завелике, потрібно до 5 МБ');
    setError('');
    if (preview) URL.revokeObjectURL(preview);
    onChange({ imageFile: file, imagePreview: URL.createObjectURL(file) });
  };
  const input = (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      onChange={(event) => {
        take(event.target.files?.[0]);
        event.target.value = '';
      }}
    />
  );

  return (
    <Group label="Фото" hint="якщо є" error={error}>
      {preview ? (
        <div className="relative overflow-hidden rounded-[24px] bg-[#0A4A3E]">
          <img src={preview} alt="Ваше фото" className="mx-auto max-h-[260px] w-auto max-w-full object-contain" />
          <div className="absolute bottom-3 right-3 flex gap-2">
            <label className="press relative inline-flex min-h-11 cursor-pointer items-center rounded-full bg-white px-4 text-[15px] font-semibold text-ink focus-within:ring-4 focus-within:ring-[#34D399]">
              {input}
              Замінити
            </label>
            <button
              type="button"
              aria-label="Прибрати фото"
              onClick={() => {
                URL.revokeObjectURL(preview);
                onChange({ imageFile: null, imagePreview: '' });
              }}
              className="press grid h-11 w-11 place-items-center rounded-full bg-white text-[#B4233B]"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      ) : (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            take(event.dataTransfer.files?.[0]);
          }}
          className={`group relative flex min-h-[104px] cursor-pointer items-center gap-4 rounded-[24px] border-2 border-dashed px-5 transition focus-within:border-emerald-600 ${
            over ? 'border-emerald-600 bg-[#D5F6E9]' : 'border-[#A9DCC9] bg-[#F2FAF7] hover:border-emerald-500 hover:bg-[#E3F8EF]'
          }`}
        >
          {input}
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-white text-emerald-700 transition-transform duration-500 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-hover:-rotate-6 group-hover:scale-110">
            <ImagePlus size={25} strokeWidth={1.8} />
          </span>
          <span className="leading-snug">
            <span className="block text-base font-semibold">Додати фото</span>
            <span className="block text-[15px] text-[#48655C]">Оберіть або перетягніть сюди, до 5 МБ</span>
          </span>
        </label>
      )}
    </Group>
  );
}

const CONTACT_HINT = {
  phone: '+420 777 123 456',
  whatsapp: '+420 777 123 456',
  viber: '+420 777 123 456',
  telegram: "@ім'я або номер",
  email: 'name@email.cz',
};

export function ContactsField({ contacts, onChange, error, rowErrors = [] }) {
  const listRef = useRef(null);
  const update = (index, value) =>
    onChange(contacts.map((contact, i) => (i === index ? { ...contact, value } : contact)));

  const add = (type) => {
    // Той самий номер зазвичай і у WhatsApp, і у Viber
    const phone = contacts.find((contact) => contact.type === 'phone')?.value || '';
    const value = type === 'whatsapp' || type === 'viber' ? phone : '';
    onChange([...contacts, { type, value }]);
    setTimeout(() => {
      const inputs = listRef.current?.querySelectorAll('input');
      inputs?.[inputs.length - 1]?.focus();
    }, 40);
  };

  return (
    <div className="grid gap-6">
      <div ref={listRef} className="grid gap-3">
        {contacts.map(({ type, value }, index) => {
          const { label, icon: Icon, tone } = contactType(type);
          return (
            <div key={index} className="grid gap-1.5">
              <div className="flex items-center gap-2.5">
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-[18px] ${tone}`}>
                  <Icon size={23} />
                </span>
                <input
                  type={type === 'email' ? 'email' : 'text'}
                  inputMode={type === 'email' ? 'email' : type === 'telegram' ? 'text' : 'tel'}
                  aria-label={label}
                  value={value}
                  onChange={(event) => update(index, event.target.value)}
                  placeholder={CONTACT_HINT[type]}
                  aria-invalid={Boolean(rowErrors[index])}
                  className={`${field} h-14 min-w-0 flex-1 ${rowErrors[index] ? wrong : ''}`}
                />
                {contacts.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Прибрати ${label}`}
                    onClick={() => onChange(contacts.filter((_, i) => i !== index))}
                    className="press grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#48655C] transition hover:bg-rose-50 hover:text-[#B4233B]"
                  >
                    <Trash2 size={19} />
                  </button>
                )}
              </div>
              <ErrorText>{rowErrors[index]}</ErrorText>
            </div>
          );
        })}
        <ErrorText>{error}</ErrorText>
      </div>

      <Group label="Додати ще">
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-5">
          {CONTACTS.map((type, index) => {
            const { label, icon: Icon, tone } = contactType(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => add(type)}
                className={`press group flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[20px] bg-[#F2FAF7] text-[15px] font-semibold transition hover:-translate-y-1 hover:bg-[#DDF7EC] sm:col-span-1 ${index < 3 ? 'col-span-2' : 'col-span-3'}`}
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-[13px] transition-transform duration-500 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-hover:-rotate-6 group-hover:scale-110 ${tone}`}
                >
                  <Icon size={19} />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </Group>
    </div>
  );
}
