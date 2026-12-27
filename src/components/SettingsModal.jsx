import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Settings, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { loadOwnContacts } from '../utils/contacts';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import Icon3D from './Icon3D';
import Modal from './Modal';
import SlideTabs from './SlideTabs';
import { field } from './detail/ApplyModal';
import { ErrorText, Group, TagsField, TextField } from './post/fields';
import { CITIES } from './post/options';
import { mainButton, softButton } from './profile/ProfileText';

const TABS = [
  { id: 'main', label: 'Основне', icon: 'people' },
  { id: 'about', label: 'Про мене', icon: 'star' },
  { id: 'account', label: 'Акаунт', icon: 'shield' },
];

const ROLES = [
  { id: 'jobseeker', icon: 'budivn', tone: 'bg-[#FFF1CC]', title: 'Шукаю роботу', text: 'Відгукуюсь на вакансії' },
  { id: 'employer', icon: 'work', tone: 'bg-[#D5F6E9]', title: 'Роботодавець', text: 'Даю вакансії, шукаю людей' },
];

const SKILLS = ['Права категорії B', 'Своє авто', 'Навантажувач', 'Зварювання', 'Чеська мова'];
const TEXTS = ['name', 'phone', 'email', 'location', 'bio', 'experience'];
const SHOWS = ['showPhone', 'showEmail', 'showLocation'];
const CONFIRM = 'ВИДАЛИТИ';

const toForm = (profile) => ({
  ...Object.fromEntries(TEXTS.map((key) => [key, profile[key] || ''])),
  ...Object.fromEntries(SHOWS.map((key) => [key, Boolean(profile.privacy_settings?.[key])])),
  skills: profile.skills || [],
  role: profile.role || '',
});

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Лише те, що людина справді змінила
function changesOf(form, profile) {
  const start = toForm(profile);
  const patch = {};
  TEXTS.forEach((key) => {
    if (form[key].trim() !== start[key].trim()) patch[key] = form[key].trim();
  });
  if (!same(form.skills, start.skills)) patch.skills = form.skills;
  if (form.role !== start.role) Object.assign(patch, { role: form.role, role_selected: true });
  if (SHOWS.some((key) => form[key] !== start[key])) {
    patch.privacy_settings = {
      ...profile.privacy_settings,
      ...Object.fromEntries(SHOWS.map((key) => [key, form[key]])),
    };
  }
  return patch;
}

function findErrors(form, changes) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Напишіть ім'я";
  if (changes.email && !/^\S+@\S+\.\S+$/.test(changes.email)) errors.email = 'Перевірте адресу, має бути як name@email.cz';
  if (changes.phone && changes.phone.replace(/\D/g, '').length < 9) errors.phone = 'У номері замало цифр';
  return errors;
}

// Ім'я міняють раз на місяць. Повертає дату, з якої знову можна
function nameLockedUntil(profile) {
  if (!profile.last_name_change) return null;
  const next = new Date(profile.last_name_change);
  next.setMonth(next.getMonth() + 1);
  return next > new Date() ? next : null;
}

// Поле контакту з оком: показувати його в профілі чи ні
function ContactField({ label, shown, onShow, error, children, ...input }) {
  const id = useId();
  const filled = Boolean(input.value.trim());
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        {filled && (
          <span className="text-[15px] text-[#48655C]">{shown ? 'видно в профілі' : 'приховано'}</span>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          type="text"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${field} h-14 !pr-16 ${error ? '!border-[#E5697D] !bg-[#FFF1F3]' : ''}`}
          {...input}
        />
        {filled && (
          <button
            type="button"
            aria-pressed={shown}
            aria-label={`${label}: показувати в профілі`}
            title={shown ? 'Сховати' : 'Показати в профілі'}
            onClick={() => onShow(!shown)}
            className={`press absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-[14px] transition ${
              shown ? 'bg-emerald-700 text-white' : 'bg-white text-[#48655C] hover:text-emerald-700'
            }`}
          >
            {shown ? <Eye size={19} /> : <EyeOff size={19} />}
          </button>
        )}
      </div>
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
      {children}
    </div>
  );
}

function LongField({ label, ...input }) {
  return (
    <label className="grid gap-2 text-base font-semibold">
      {label}
      <textarea
        rows={4}
        maxLength={1500}
        className={`detail-scroll ${field} resize-y py-3.5 !font-normal leading-relaxed`}
        {...input}
      />
    </label>
  );
}

function MainTab({ form, set, errors, lockedUntil }) {
  const text = (key) => ({ value: form[key], onChange: (event) => set({ [key]: event.target.value }), error: errors[key] });
  return (
    <div className="grid gap-6">
      <TextField
        label="Ім'я"
        hint={
          lockedUntil
            ? `можна змінити з ${lockedUntil.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}`
            : 'можна міняти раз на місяць'
        }
        disabled={Boolean(lockedUntil)}
        className="disabled:cursor-not-allowed disabled:text-[#48655C]"
        maxLength={80}
        autoComplete="name"
        {...text('name')}
      />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <ContactField
          label="Телефон"
          type="tel"
          autoComplete="tel"
          placeholder="+420 777 123 456"
          shown={form.showPhone}
          onShow={(showPhone) => set({ showPhone })}
          {...text('phone')}
        />
        <ContactField
          label="Пошта"
          type="email"
          autoComplete="email"
          placeholder="name@email.cz"
          shown={form.showEmail}
          onShow={(showEmail) => set({ showEmail })}
          {...text('email')}
        />
      </div>
      <p className="-mt-3 text-[15px] leading-snug text-[#48655C]">
        Це пошта для зв'язку. Вхід на сайт лишається з тією, що й був.
      </p>
      <ContactField
        label="Місто"
        autoComplete="off"
        placeholder="Почніть писати або оберіть нижче"
        shown={form.showLocation}
        onShow={(showLocation) => set({ showLocation })}
        {...text('location')}
      >
        <div className="flex flex-wrap gap-1.5">
          {CITIES.map((city) => (
            <button
              key={city}
              type="button"
              aria-pressed={form.location === city}
              onClick={() => set({ location: city })}
              className="choice choice--small"
            >
              {city}
            </button>
          ))}
        </div>
      </ContactField>
    </div>
  );
}

function AboutTab({ form, set }) {
  return (
    <div className="grid gap-6">
      <LongField
        label="Про себе"
        value={form.bio}
        onChange={(event) => set({ bio: event.target.value })}
        placeholder={
          form.role === 'employer'
            ? 'Чим займається ваша фірма і кого зазвичай шукаєте'
            : 'Хто ви, яку роботу шукаєте і коли можете почати'
        }
      />
      <LongField
        label="Досвід"
        value={form.experience}
        onChange={(event) => set({ experience: event.target.value })}
        placeholder="Де працювали, що робили, скільки часу"
      />
      <TagsField
        label="Навички"
        value={form.skills}
        onChange={(skills) => set({ skills })}
        placeholder="Своя навичка"
        ideas={SKILLS}
      />
    </div>
  );
}

function DeleteAccount({ onDelete }) {
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!asking) return undefined;
    // Після автофокуса, інакше браузер прокрутить лише до поля
    const timer = setTimeout(() => boxRef.current?.scrollIntoView({ block: 'end' }), 60);
    return () => clearTimeout(timer);
  }, [asking]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    await onDelete();
    setBusy(false);
  };

  return (
    <section ref={boxRef} className="scroll-mb-6 rounded-[24px] bg-[#FFF1F3] p-4 sm:p-5">
      <div className="flex items-center gap-3.5">
        <Icon3D name="warn" className="h-14 w-14 shrink-0" />
        <div className="min-w-0 leading-snug">
          <h3 className="text-[17px] font-bold">Видалити акаунт</h3>
          <p className="mt-0.5 text-[15px] text-[#6B3540]">
            Зникнуть профіль, вакансії, фушки, резюме й відгуки про вас. Повернути їх не вийде.
          </p>
        </div>
      </div>
      {asking ? (
        <form onSubmit={submit} className="mt-4 grid gap-3">
          <TextField
            label={`Щоб підтвердити, напишіть ${CONFIRM}`}
            value={word}
            onChange={(event) => setWord(event.target.value)}
            autoFocus
            className="!bg-white"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAsking(false);
                setWord('');
              }}
              className={`${softButton} !min-h-[52px] !rounded-[18px] !bg-white`}
            >
              Залишити
            </button>
            <button
              type="submit"
              disabled={busy || word.trim().toUpperCase() !== CONFIRM}
              className="press min-h-[52px] rounded-[18px] bg-[#C22F49] px-4 text-base font-semibold text-white transition hover:bg-[#A92039] disabled:opacity-50"
            >
              {busy ? 'Видаляємо' : 'Видалити'}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="press mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[18px] bg-white text-base font-semibold text-[#B4233B] transition hover:bg-[#FFE1E6]"
        >
          <Trash2 size={18} />
          Видалити акаунт
        </button>
      )}
    </section>
  );
}

function AccountTab({ form, set, onDelete }) {
  return (
    <div className="grid gap-7">
      <Group label="Хто ви на сайті">
        <div className="grid grid-cols-2 gap-2.5">
          {ROLES.map(({ id, icon, tone, title, text }) => (
            <button
              key={id}
              type="button"
              aria-pressed={form.role === id}
              onClick={() => set({ role: id })}
              className="choice choice--tile group !min-h-[178px] !px-3"
            >
              <span className={`choice__tile !h-[72px] !w-[72px] !rounded-[22px] ${tone}`}>
                <Icon3D name={icon} className="h-[64px] w-[64px]" />
              </span>
              <span className="leading-snug">
                <span className="block text-[17px] font-bold">{title}</span>
                <span className="mt-0.5 block text-[15px] font-normal opacity-85">{text}</span>
              </span>
            </button>
          ))}
        </div>
      </Group>
      <DeleteAccount onDelete={onDelete} />
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" aria-label="Завантаження налаштувань" className="grid gap-5">
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton h-[84px] rounded-[20px]" />
      ))}
    </div>
  );
}

function SettingsModal({ isOpen, onClose }) {
  const { user, patchUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState('main');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const bodyRef = useRef(null);

  const userId = user?.id;
  useEffect(() => {
    if (!isOpen || !userId) return undefined;
    let live = true;
    setProfile(null);
    setForm(null);
    setFailed(false);
    setErrors({});
    setLeaving(false);
    setTab('main');
    (async () => {
      const [{ data, error }, contacts] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        loadOwnContacts(userId),
      ]);
      if (error) throw error;
      if (!live) return;
      const next = { ...data, ...contacts };
      setProfile(next);
      setForm(toForm(next));
    })().catch((error) => {
      console.error('Settings load error:', error);
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [isOpen, userId, attempt]);

  const changes = form ? changesOf(form, profile) : {};
  const dirty = Object.keys(changes).length > 0;

  const set = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setLeaving(false);
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const openTab = (next) => {
    setTab(next);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  // Незбережене не губимо мовчки: спершу питаємо
  const close = () => {
    if (busy) return;
    if (dirty && !leaving) setLeaving(true);
    else onClose();
  };

  const save = async () => {
    const found = findErrors(form, changes);
    setErrors(found);
    if (Object.keys(found).length) {
      openTab('main');
      setLeaving(false);
      return;
    }
    setBusy(true);
    const now = new Date().toISOString();
    const patch = { ...changes, updated_at: now, ...(changes.name && { last_name_change: now }) };
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('id');
    setBusy(false);
    if (error || !data?.length) {
      console.error('Settings save error:', error || 'nothing was updated');
      showToast('Не вдалося зберегти. Спробуйте ще раз', 'error', 3500);
      return;
    }
    patchUser({ ...(changes.name && { name: changes.name }), ...(changes.role && { role: changes.role, role_selected: true, isNew: false }) });
    window.dispatchEvent(new CustomEvent('profile-changed', { detail: patch }));
    showToast('Налаштування збережено', 'success', 2500);
    onClose();
  };

  const remove = async () => {
    try {
      // Профіль останнім: якщо щось не видалилось, людина ще може спробувати знову
      const steps = [
        ['jobs', 'user_id'],
        ['gigs', 'user_id'],
        ['resumes', 'user_id'],
        ['profile_reviews', 'reviewer_id'],
        ['profile_reviews', 'profile_id'],
        ['admins', 'user_id'],
      ];
      for (const [table, column] of steps) {
        const { error } = await supabase.from(table).delete().eq(column, userId);
        if (error) throw error;
      }
      const { data, error } = await supabase.from('profiles').delete().eq('id', userId).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Profile was not deleted');
    } catch (error) {
      console.error('Account delete error:', error);
      showToast('Не вдалося видалити все. Спробуйте ще раз або напишіть у підтримку', 'error', 6000);
      return;
    }
    window.dispatchEvent(new CustomEvent('refresh-jobs'));
    await logout();
    onClose();
    navigate('/');
    // Сам вхід (пошту й пароль) із сайту стерти не можна, це робить лише підтримка
    showToast('Профіль та оголошення видалено. Щоб стерти й сам вхід, напишіть у підтримку', 'info', 8000);
  };

  let content = <Loading />;
  if (failed) {
    content = (
      <div className="grid justify-items-center py-8 text-center">
        <Icon3D name="alert" className="h-24 w-24" />
        <p className="mb-5 mt-4 text-lg font-semibold">Налаштування не завантажились</p>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className={mainButton}>
          Спробувати ще раз
        </button>
      </div>
    );
  } else if (form && tab === 'main') {
    content = <MainTab form={form} set={set} errors={errors} lockedUntil={nameLockedUntil(profile)} />;
  } else if (form && tab === 'about') {
    content = <AboutTab form={form} set={set} />;
  } else if (form) {
    content = <AccountTab form={form} set={set} onDelete={remove} />;
  }

  let footer = null;
  if (form && leaving) {
    footer = (
      <div className="grid gap-3">
        <p role="alert" className="text-center text-base font-semibold">
          Зміни ще не збережені
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} className={`${softButton} !min-h-[56px] !rounded-[20px]`}>
            Не зберігати
          </button>
          <button type="button" onClick={save} disabled={busy} className={`${mainButton} !min-h-[56px] !rounded-[20px]`}>
            {busy ? 'Зберігаємо' : 'Зберегти'}
          </button>
        </div>
      </div>
    );
  } else if (form) {
    footer = (
      <button
        type="button"
        onClick={save}
        disabled={busy || !dirty}
        className={`${mainButton} !min-h-[56px] w-full !rounded-[20px] !text-[17px]`}
      >
        {busy ? 'Зберігаємо' : dirty ? 'Зберегти зміни' : 'Усе збережено'}
      </button>
    );
  }

  return (
    <Modal
      open={isOpen && Boolean(userId)}
      onClose={close}
      icon={Settings}
      title="Налаштування"
      width="sm:max-w-[640px]"
      above={<SlideTabs id="settings-tab" label="Розділи налаштувань" options={TABS} value={tab} onChange={openTab} compact />}
      bodyRef={bodyRef}
      footer={footer}
    >
      {/* Однакова висота, щоб перемикач не стрибав між розділами */}
      <div className="sm:min-h-[min(470px,calc(88dvh-320px))]">{content}</div>
    </Modal>
  );
}

export default SettingsModal;
