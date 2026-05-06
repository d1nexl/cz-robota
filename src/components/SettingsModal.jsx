import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Check,
  Info,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext';
import { useToast } from './ToastContainer';
import { supabase } from '../lib/supabase';

const overlayClass =
  'fixed inset-0 z-[3000] flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_20%_10%,rgba(16,185,129,0.14),transparent_28%),rgba(15,23,42,0.58)] p-3 backdrop-blur-md max-[640px]:items-end';

const modalClass =
  'relative flex max-h-[92dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-[32px] border border-white/80 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_34%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_32px_100px_rgba(15,23,42,0.30)] ring-1 ring-slate-200/70 max-[640px]:max-h-[95dvh] max-[640px]:rounded-b-none max-[380px]:rounded-t-[26px]';

const sectionClass =
  'rounded-[26px] border border-slate-200/80 bg-white/85 p-4 shadow-[0_12px_35px_rgba(15,23,42,0.045)] ring-1 ring-white/70 max-[380px]:rounded-[22px] max-[380px]:p-3';

const inputClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const textareaClass =
  'min-h-[104px] w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const labelClass =
  'mb-2 flex items-center gap-2 text-[13px] font-black leading-snug text-slate-700';

const primaryButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_16px_34px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const secondaryButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:translate-y-0';

const dangerButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-5 text-sm font-black text-red-600 transition hover:-translate-y-0.5 hover:bg-red-100 active:translate-y-0';

const tabs = [
  { id: 'basic', label: 'Основне', Icon: User },
  { id: 'work', label: 'Профіль', Icon: Briefcase },
  { id: 'danger', label: 'Безпека', Icon: ShieldAlert },
];

function SettingsModal({ isOpen, onClose, profile, onProfileUpdate }) {
  const { updateUserRole, logout } = useAuth();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    email: '',
    location: '',
    bio: '',
    experience: '',
    skills: [],
    role: '',
  });

  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalWidth = document.body.style.width;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.width = originalWidth;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!profile || !isOpen) return;

    setEditForm({
      name: profile.name || '',
      phone: profile.phone || '',
      email: profile.email || '',
      location: profile.location || '',
      bio: profile.bio || '',
      experience: profile.experience || '',
      skills: [...(profile.skills || [])],
      role: profile.role || 'jobseeker',
    });

    setNewSkill('');
    setDeleteConfirmText('');
    setShowDeleteConfirm(false);
    setActiveTab('basic');
  }, [profile, isOpen]);

  const changedFields = useMemo(() => {
    if (!profile) return [];

    const changed = [];

    if (editForm.name !== (profile.name || '')) changed.push('name');
    if (editForm.email !== (profile.email || '')) changed.push('email');
    if (editForm.phone !== (profile.phone || '')) changed.push('phone');
    if (editForm.location !== (profile.location || ''))
      changed.push('location');
    if (editForm.bio !== (profile.bio || '')) changed.push('bio');
    if (editForm.experience !== (profile.experience || '')) {
      changed.push('experience');
    }
    if (editForm.role !== (profile.role || 'jobseeker')) changed.push('role');

    if (
      JSON.stringify(editForm.skills || []) !==
      JSON.stringify(profile.skills || [])
    ) {
      changed.push('skills');
    }

    return changed;
  }, [editForm, profile]);

  if (!isOpen) return null;

  const canChangeName = () => {
    if (!profile?.lastNameChange) return true;

    const lastChange = new Date(profile.lastNameChange);
    const now = new Date();

    const diffMonths =
      (now.getFullYear() - lastChange.getFullYear()) * 12 +
      now.getMonth() -
      lastChange.getMonth();

    return diffMonths >= 1;
  };

  const handleAddSkill = () => {
    const value = newSkill.trim();

    if (!value) return;

    if (editForm.skills.includes(value)) {
      showToast('Така навичка вже додана', 'info', 2000);
      return;
    }

    setEditForm((prev) => ({
      ...prev,
      skills: [...prev.skills, value],
    }));
    setNewSkill('');
  };

  const handleRemoveSkill = (skill) => {
    setEditForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (role) => {
    setEditForm((prev) => ({ ...prev, role }));
  };

  const handleSave = async () => {
    if (!profile?.id) return;

    setIsLoading(true);

    try {
      const updates = {};

      if (editForm.name !== (profile.name || '')) {
        if (!canChangeName()) {
          showToast(
            "Змінювати ім'я можна не частіше 1 разу на місяць",
            'error',
            3000,
          );

          setEditForm((prev) => ({ ...prev, name: profile.name || '' }));
          setIsLoading(false);
          return;
        }

        updates.name = editForm.name.trim();
        updates.last_name_change = new Date().toISOString();
      }

      if (editForm.email !== (profile.email || '')) {
        updates.email = editForm.email.trim();
      }

      if (editForm.phone !== (profile.phone || '')) {
        updates.phone = editForm.phone.trim();
      }

      if (editForm.location !== (profile.location || '')) {
        updates.location = editForm.location.trim();
      }

      if (editForm.bio !== (profile.bio || '')) {
        updates.bio = editForm.bio.trim();
      }

      if (editForm.experience !== (profile.experience || '')) {
        updates.experience = editForm.experience.trim();
      }

      if (
        JSON.stringify(editForm.skills || []) !==
        JSON.stringify(profile.skills || [])
      ) {
        updates.skills = editForm.skills;
      }

      if (editForm.role !== (profile.role || 'jobseeker')) {
        updates.role = editForm.role;
      }

      updates.updated_at = new Date().toISOString();

      if (Object.keys(updates).length === 1 && updates.updated_at) {
        showToast('Немає змін для збереження', 'info', 2000);
        setIsLoading(false);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id);

      if (error) throw error;

      if (updateUserRole && editForm.role !== profile.role) {
        updateUserRole(editForm.role);
      }

      const updatedProfile = { ...profile, ...updates };
      onProfileUpdate?.(updatedProfile);

      showToast(
        'Налаштування збережено! Сторінка оновиться...',
        'success',
        2000,
      );

      setTimeout(() => {
        window.location.reload();
      }, 1400);

      onClose();
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast(`Помилка при збереженні: ${error.message}`, 'error', 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'ВИДАЛИТИ') {
      showToast('Введіть "ВИДАЛИТИ" для підтвердження', 'error', 3000);
      return;
    }

    setIsDeleting(true);

    try {
      await supabase.from('jobs').delete().eq('user_id', profile.id);
      await supabase.from('resumes').delete().eq('user_id', profile.id);

      await supabase
        .from('profile_reviews')
        .delete()
        .eq('reviewer_id', profile.id);

      await supabase
        .from('profile_reviews')
        .delete()
        .eq('profile_id', profile.id);

      await supabase.from('admins').delete().eq('user_id', profile.id);
      await supabase.from('profiles').delete().eq('id', profile.id);

      const { error } = await supabase.auth.admin.deleteUser(profile.id);

      if (error) {
        console.error('Admin delete error:', error);
        showToast(
          'Профіль видалено. Для повного видалення Auth-акаунта зверніться в підтримку',
          'warning',
          3500,
        );
      }

      await logout();

      showToast('Ваш акаунт видалено', 'success', 2500);

      setTimeout(() => {
        window.location.href = '/';
      }, 1000);

      onClose();
    } catch (error) {
      console.error('Error deleting account:', error);
      showToast('Помилка при видаленні акаунта', 'error', 3000);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      setDeleteConfirmText('');
    }
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    setDeleteConfirmText('');
    onClose();
  };

  const currentRoleLabel =
    editForm.role === 'employer' ? 'Роботодавець' : 'Шукач роботи';

  return (
    <div className={overlayClass} onClick={handleClose}>
      <div className={modalClass} onClick={(e) => e.stopPropagation()}>
        <div className="relative border-b border-slate-200/80 bg-white/85 px-4 py-4 backdrop-blur-2xl sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <Sparkles size={13} />
                Акаунт Robota-CZ
              </div>

              <h2 className="mt-3 truncate text-2xl font-black tracking-[-0.05em] text-slate-950 max-[380px]:text-xl">
                Налаштування профілю
              </h2>

              <p className="mt-1 text-sm font-semibold leading-5 text-slate-500 max-[380px]:text-xs">
                Оновіть дані, які допомагають роботодавцям або кандидатам краще
                розуміти ваш профіль.
              </p>
            </div>

            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:rotate-90 hover:bg-white hover:text-slate-900"
              onClick={handleClose}
              aria-label="Закрити"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1 max-[380px]:gap-1 max-[380px]:rounded-xl">
            {tabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-black transition max-[360px]:text-[11px] ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_22px_rgba(16,185,129,0.24)]'
                      : 'text-slate-500 hover:bg-white hover:text-slate-800'
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 [-webkit-overflow-scrolling:touch] sm:px-5">
          {activeTab === 'basic' && (
            <div className="grid gap-4">
              <section className={sectionClass}>
                <SectionTitle
                  icon={<User size={16} />}
                  title="Особисті дані"
                  subtitle="Базова інформація для вашого профілю"
                />

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field
                    icon={<User size={16} />}
                    label="Ім’я"
                    hint={
                      canChangeName()
                        ? 'Ім’я можна змінювати раз на місяць'
                        : 'Ім’я тимчасово не можна змінити'
                    }
                  >
                    <input
                      type="text"
                      name="name"
                      value={editForm.name}
                      onChange={handleInputChange}
                      placeholder="Ваше ім’я"
                      className={inputClass}
                    />
                  </Field>

                  <Field
                    icon={<MapPin size={16} />}
                    label="Місто"
                    hint="Наприклад: Praha, Brno, Plzeň"
                  >
                    <input
                      type="text"
                      name="location"
                      value={editForm.location}
                      onChange={handleInputChange}
                      placeholder="Praha, Brno, Ostrava..."
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              <section className={sectionClass}>
                <SectionTitle
                  icon={<Phone size={16} />}
                  title="Контакти"
                  subtitle="Контакти можна показувати або приховувати в приватності профілю"
                />

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field icon={<Mail size={16} />} label="Email">
                    <input
                      type="email"
                      name="email"
                      value={editForm.email}
                      onChange={handleInputChange}
                      placeholder="example@email.com"
                      className={inputClass}
                    />
                  </Field>

                  <Field icon={<Phone size={16} />} label="Телефон">
                    <input
                      type="tel"
                      name="phone"
                      value={editForm.phone}
                      onChange={handleInputChange}
                      placeholder="+420 XXX XXX XXX"
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              <section className={sectionClass}>
                <SectionTitle
                  icon={<Briefcase size={16} />}
                  title="Тип акаунта"
                  subtitle={`Зараз: ${currentRoleLabel}`}
                />

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <RoleOption
                    active={editForm.role === 'jobseeker'}
                    icon={<UserCheck size={19} />}
                    title="Шукаю роботу"
                    text="Для кандидатів, які відгукуються на вакансії"
                    onClick={() => handleRoleChange('jobseeker')}
                  />

                  <RoleOption
                    active={editForm.role === 'employer'}
                    icon={<Building2 size={19} />}
                    title="Роботодавець"
                    text="Для тих, хто розміщує вакансії та відповідає кандидатам"
                    onClick={() => handleRoleChange('employer')}
                  />
                </div>
              </section>
            </div>
          )}

          {activeTab === 'work' && (
            <div className="grid gap-4">
              <section className={sectionClass}>
                <SectionTitle
                  icon={<User size={16} />}
                  title="Про себе"
                  subtitle="Коротко поясніть, хто ви і що шукаєте"
                />

                <div className="mt-4">
                  <textarea
                    name="bio"
                    value={editForm.bio}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder={
                      editForm.role === 'employer'
                        ? 'Наприклад: Ми шукаємо працівників на склади та виробництво в Чехії...'
                        : 'Наприклад: Шукаю роботу на складі/виробництві, готовий до змін, маю досвід...'
                    }
                    className={textareaClass}
                  />
                </div>
              </section>

              <section className={sectionClass}>
                <SectionTitle
                  icon={<Briefcase size={16} />}
                  title="Досвід роботи"
                  subtitle="Додайте важливий досвід, який може допомогти"
                />

                <div className="mt-4">
                  <textarea
                    name="experience"
                    value={editForm.experience}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder="Опишіть ваш досвід, попередні роботи, обов’язки або сферу..."
                    className={textareaClass}
                  />
                </div>
              </section>

              <section className={sectionClass}>
                <SectionTitle
                  icon={<Star size={16} />}
                  title="Навички"
                  subtitle="Додайте ключові навички, мови або документи"
                />

                <div className="mt-4">
                  {editForm.skills.length > 0 ? (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {editForm.skills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 text-xs font-black text-emerald-700"
                        >
                          <span className="truncate">{skill}</span>
                          <button
                            type="button"
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-emerald-600 transition hover:bg-red-50 hover:text-red-500"
                            onClick={() => handleRemoveSkill(skill)}
                            aria-label={`Видалити ${skill}`}
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mb-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-center text-sm font-bold text-slate-400">
                      Навички ще не додані
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <input
                      type="text"
                      placeholder="Наприклад: чеська мова, VZV, водійські права..."
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                      className={inputClass}
                    />

                    <button
                      type="button"
                      className={`${primaryButtonClass} px-4`}
                      onClick={handleAddSkill}
                    >
                      <Plus size={17} />
                      Додати
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'danger' && (
            <div className="grid gap-4">
              <section className={sectionClass}>
                <SectionTitle
                  icon={<Info size={16} />}
                  title="Стан змін"
                  subtitle={
                    changedFields.length > 0
                      ? `Є незбережені зміни: ${changedFields.length}`
                      : 'Всі зміни збережені або змін немає'
                  }
                />

                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-6 text-slate-500">
                  Перед виходом із модалки натисніть “Зберегти”, якщо змінювали
                  контактні дані, роль, опис або навички.
                </div>
              </section>

              <section className="rounded-[26px] border border-red-100 bg-[linear-gradient(180deg,#fff7f7,#fff1f1)] p-4 shadow-[0_12px_35px_rgba(220,38,38,0.06)] max-[380px]:rounded-[22px] max-[380px]:p-3">
                <SectionTitle
                  danger
                  icon={<ShieldAlert size={16} />}
                  title="Небезпечна зона"
                  subtitle="Видалення акаунта прибере профіль, вакансії, резюме та відгуки"
                />

                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    className={`${dangerButtonClass} mt-4 w-full`}
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 size={17} />
                    Видалити акаунт
                  </button>
                ) : (
                  <div className="mt-4 rounded-[22px] border border-red-200 bg-white p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
                        <AlertTriangle size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-red-700">
                          Ви впевнені?
                        </h3>
                        <p className="mt-1 text-xs font-semibold leading-5 text-red-500">
                          Цю дію не можна скасувати. Для підтвердження введіть{' '}
                          <strong>ВИДАЛИТИ</strong>.
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Введіть ВИДАЛИТИ"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      className="mt-4 min-h-12 w-full rounded-2xl border border-red-200 bg-white px-4 text-sm font-black text-red-700 outline-none transition placeholder:text-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100 max-[380px]:text-[16px]"
                    />

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        className={secondaryButtonClass}
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeleteConfirmText('');
                        }}
                      >
                        Скасувати
                      </button>

                      <button
                        type="button"
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-black text-white shadow-[0_14px_28px_rgba(220,38,38,0.22)] transition hover:-translate-y-0.5 hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                        onClick={handleDeleteAccount}
                        disabled={isDeleting}
                      >
                        <Trash2 size={16} />
                        {isDeleting ? 'Видалення...' : 'Підтвердити'}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 z-20 grid gap-2 border-t border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-2xl sm:grid-cols-2 sm:px-5 max-[380px]:py-3">
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={handleClose}
          >
            Скасувати
          </button>

          <button
            type="button"
            className={primaryButtonClass}
            onClick={handleSave}
            disabled={isLoading}
          >
            <Save size={16} />
            {isLoading
              ? 'Збереження...'
              : changedFields.length > 0
                ? `Зберегти (${changedFields.length})`
                : 'Зберегти'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon, title, subtitle, danger = false }) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ${
          danger
            ? 'bg-red-50 text-red-600 ring-red-100'
            : 'bg-emerald-50 text-emerald-600 ring-emerald-100'
        }`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <h3
          className={`text-base font-black tracking-[-0.03em] ${
            danger ? 'text-red-700' : 'text-slate-950'
          }`}
        >
          {title}
        </h3>

        {subtitle && (
          <p
            className={`mt-1 text-xs font-semibold leading-5 ${
              danger ? 'text-red-500' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function Field({ icon, label, hint, children }) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>
        <span className="text-emerald-600">{icon}</span>
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-[11px] font-semibold leading-4 text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

function RoleOption({ active, icon, title, text, onClick }) {
  return (
    <button
      type="button"
      className={`group relative min-h-[118px] overflow-hidden rounded-[24px] border p-4 text-left transition hover:-translate-y-0.5 active:translate-y-0 ${
        active
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-[0_16px_35px_rgba(16,185,129,0.12)]'
          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-200 hover:bg-white'
      }`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition ${
            active
              ? 'bg-white text-emerald-600 ring-emerald-100'
              : 'bg-white text-slate-500 ring-slate-100 group-hover:text-emerald-600'
          }`}
        >
          {icon}
        </div>

        {active && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <Check size={15} strokeWidth={3} />
          </span>
        )}
      </div>

      <div className="mt-3">
        <h4 className="text-sm font-black">{title}</h4>
        <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
          {text}
        </p>
      </div>
    </button>
  );
}

export default SettingsModal;
