import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { SectionTitle, Tags, card } from '../detail/parts';
import { field } from '../detail/ApplyModal';
import { TagsField } from '../post/fields';
import { useToast } from '../ToastContainer';

export const softButton =
  'press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#EAF7F1] px-4 text-[15px] font-semibold text-emerald-800 transition hover:bg-[#D5F6E9]';

export const mainButton =
  'brand-gradient inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[18px] px-6 text-base font-semibold text-white transition disabled:opacity-60';

function Editable({ title, isOwn, editing, setEditing, onSave, className, editor, children }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onSave();
      setEditing(false);
      showToast('Збережено', 'success', 2000);
    } catch (error) {
      console.error('Profile save error:', error);
      showToast('Не вдалося зберегти. Спробуйте ще раз', 'error', 3500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${card} scroll-mt-28 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle>{title}</SectionTitle>
        {isOwn && !editing && (
          <button type="button" onClick={() => setEditing(true)} className={`${softButton} -mt-2`}>
            <Pencil size={16} />
            Змінити
          </button>
        )}
      </div>
      {editing ? (
        <form onSubmit={submit} className="grid gap-4">
          {editor}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={mainButton}>
              {busy ? 'Зберігаємо' : 'Зберегти'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={`${softButton} !min-h-[52px] !rounded-[18px] !px-6`}
            >
              Скасувати
            </button>
          </div>
        </form>
      ) : (
        children
      )}
    </section>
  );
}

export function AboutCard({ profile, isOwn, editing, setEditing, save, className }) {
  const [draft, setDraft] = useState(profile.bio || '');
  return (
    <Editable
      title="Про себе"
      isOwn={isOwn}
      editing={editing}
      setEditing={(next) => {
        setDraft(profile.bio || '');
        setEditing(next);
      }}
      onSave={() => save({ bio: draft.trim() })}
      className={className}
      editor={
        <textarea
          autoFocus
          rows={5}
          maxLength={1500}
          aria-label="Про себе"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Хто ви, яку роботу шукаєте або кого наймаєте"
          className={`${field} resize-y py-3.5 leading-relaxed`}
        />
      }
    >
      <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed text-[#28503F]">
        {profile.bio?.trim() ||
          (isOwn ? 'Напишіть кілька слів: хто ви і що шукаєте.' : 'Людина ще нічого не розповіла.')}
      </p>
      {profile.experience?.trim() && (
        <>
          <h3 className="mb-1.5 mt-5 text-[17px] font-semibold">Досвід</h3>
          <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed text-[#28503F]">
            {profile.experience}
          </p>
        </>
      )}
    </Editable>
  );
}

export function SkillsCard({ profile, isOwn, editing, setEditing, save, className }) {
  const [draft, setDraft] = useState(profile.skills);
  if (!isOwn && !profile.skills.length) return null;
  return (
    <Editable
      title="Навички"
      isOwn={isOwn}
      editing={editing}
      setEditing={(next) => {
        setDraft(profile.skills);
        setEditing(next);
      }}
      onSave={() => save({ skills: draft })}
      className={className}
      editor={<SkillsEditor value={draft} onChange={setDraft} />}
    >
      {profile.skills.length ? (
        <div className="-mt-4">
          <Tags tags={[...new Set(profile.skills)]} />
        </div>
      ) : (
        <p className="text-[17px] leading-relaxed text-[#28503F]">
          Наприклад: права B, зварювання, чеська мова.
        </p>
      )}
    </Editable>
  );
}

function SkillsEditor({ value, onChange }) {
  return (
    <TagsField
      label="Що ви вмієте"
      value={value}
      onChange={onChange}
      placeholder="Своя навичка"
      ideas={['Права категорії B', 'Своє авто', 'Навантажувач', 'Зварювання', 'Чеська мова']}
    />
  );
}
