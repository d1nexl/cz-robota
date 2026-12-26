import { useState } from 'react';
import {
  Ban,
  Check,
  Copy,
  FileWarning,
  Flag,
  Megaphone,
  MessageSquareWarning,
  ShieldAlert,
} from 'lucide-react';
import Modal from './Modal';
import { field } from './detail/ApplyModal';
import { supabase } from '../lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';

const REASONS = [
  {
    id: 'spam',
    label: 'Спам або реклама',
    icon: Megaphone,
    hint: 'Реклама, масова розсилка або не по темі',
  },
  {
    id: 'fraud',
    label: 'Шахрайство або обман',
    icon: ShieldAlert,
    hint: 'Підозріла схема, просять гроші або документи',
  },
  {
    id: 'inappropriate',
    label: 'Недопустимий вміст',
    icon: Ban,
    hint: 'Образи, небезпечний або незаконний контент',
  },
  {
    id: 'fake',
    label: 'Фейкове оголошення',
    icon: FileWarning,
    hint: 'Нереальні умови, неправдиві дані',
  },
  {
    id: 'duplicate',
    label: 'Дублікат',
    icon: Copy,
    hint: 'Оголошення повторюється багато разів',
  },
  {
    id: 'other',
    label: 'Інша причина',
    icon: MessageSquareWarning,
    hint: 'Інша проблема, яку варто перевірити',
  },
];

function ReportModal({ isOpen, onClose, targetType, targetId, targetTitle }) {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();
  const { user, setIsLoginOpen } = useAuth();

  const targetLabel =
    targetType === 'job'
      ? 'вакансію'
      : targetType === 'resume'
        ? 'резюме'
        : targetType === 'gig'
          ? 'фушку'
          : targetType === 'user'
            ? 'користувача'
            : 'відгук';

  const selectedReason = REASONS.find((item) => item.id === reason);

  const resetForm = () => {
    setReason('');
    setDescription('');
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Скарги приймаємо лише після входу, щоб ніхто не засипав ними чужі оголошення
    if (!user) {
      onClose();
      setIsLoginOpen(true);
      return;
    }

    if (!reason) {
      showToast('Виберіть причину скарги', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('reports').insert({
        reporter_id: user.id,
        target_type: targetType,
        target_id: targetId,
        reason: selectedReason?.label || reason,
        description: description.trim() || null,
      });

      if (error) throw error;

      showToast(
        'Скаргу надіслано. Ми розглянемо її найближчим часом.',
        'success',
        5000,
      );

      resetForm();
      onClose();
    } catch (error) {
      console.error('Error submitting report:', error);
      showToast('Помилка при надсиланні скарги', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      icon={Flag}
      tone="bg-[#FDE8E8] text-[#B91C1C]"
      width="sm:max-w-[560px]"
      title={`Поскаржитись на ${targetLabel}`}
      text={targetTitle}
      footer={
        <button
          type="submit"
          form="report-form"
          disabled={isSubmitting}
          className="press flex min-h-[56px] w-full items-center justify-center rounded-[20px] bg-[#C62828] px-5 text-[17px] font-semibold text-white transition hover:bg-[#A91F1F] disabled:opacity-60"
        >
          {!user ? 'Увійти, щоб поскаржитись' : isSubmitting ? 'Надсилаємо' : 'Надіслати скаргу'}
        </button>
      }
    >
      <form id="report-form" onSubmit={handleSubmit} className="grid gap-5">
        <div role="radiogroup" aria-label="Причина скарги" className="grid gap-1.5">
          {REASONS.map(({ id, label, hint, icon: Icon }) => {
            const active = reason === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setReason(id)}
                className={`press group flex min-h-[64px] items-center gap-3.5 rounded-[20px] px-3 py-2 text-left transition ${
                  active ? 'bg-[#FDE8E8]' : 'bg-[#F4F8F6] hover:bg-[#EAF3EF]'
                }`}
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] transition ${
                    active ? 'bg-[#C62828] text-white' : 'bg-white text-[#48655C]'
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block text-base font-semibold text-ink">{label}</span>
                  <span className="block text-sm text-[#48655C]">{hint}</span>
                </span>
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${
                    active ? 'border-[#C62828] bg-[#C62828] text-white' : 'border-[#C5D6CF]'
                  }`}
                >
                  {active && <Check size={14} strokeWidth={3.2} />}
                </span>
              </button>
            );
          })}
        </div>

        <label className="grid gap-2 text-[15px] font-medium">
          Що саме не так, якщо хочете додати
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Наприклад, просять гроші наперед"
            rows={3}
            className={`${field} resize-none py-3.5 leading-normal`}
          />
        </label>

        <p className="text-[15px] leading-snug text-[#48655C]">
          Адміністрація перевірить скаргу й вирішить, що робити з оголошенням.
        </p>
      </form>
    </Modal>
  );
}

export default ReportModal;
