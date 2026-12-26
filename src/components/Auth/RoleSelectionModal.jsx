import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import Robot from '../Robot';
import { useToast } from '../ToastContainer';
import { useAuth } from '../contexts/AuthContext';

const ROLES = [
  {
    id: 'jobseeker',
    icon: 'budivn',
    tone: 'bg-[#FFF1CC] hover:bg-[#FFE9B0]',
    title: 'Шукаю роботу',
    text: 'Відгукуюсь на вакансії, зберігаю цікаві, створюю резюме',
    done: 'Чудово! Вакансії вже чекають на вас',
  },
  {
    id: 'employer',
    icon: 'work',
    tone: 'bg-[#D5F6E9] hover:bg-[#BFF0DD]',
    title: 'Шукаю людей',
    text: 'Даю вакансії, дивлюсь резюме, відповідаю кандидатам',
    done: 'Чудово! Можна давати перше оголошення',
  },
];

// Перше запитання після реєстрації. Достатньо одного натискання
function RoleSelectionModal({ isOpen, onClose, onRoleSelected }) {
  const { user, updateUserRole } = useAuth();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(null);
  const firstName = (user?.name || '').trim().split(/\s+/)[0];

  const pick = async ({ id, done }) => {
    setSaving(id);
    try {
      await updateUserRole(id);
      showToast(done, 'success', 3500);
      onRoleSelected(id);
      onClose();
    } catch (error) {
      console.error('Role selection error:', error);
      showToast('Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз', 'error', 4000);
    }
    setSaving(null);
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      cover
      image={
        <span aria-hidden="true" className="relative -my-3 h-[76px] w-[76px] shrink-0">
          <Robot greet={isOpen ? 1 : 0} className="!absolute -bottom-3 -left-3 h-[104px] w-[104px]" />
        </span>
      }
      title={firstName ? `Вітаємо, ${firstName}!` : 'Вітаємо!'}
      text="Що вас привело на Robota-CZ?"
      width="sm:max-w-[620px]"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {ROLES.map((role) => (
          <button
            key={role.id}
            type="button"
            disabled={Boolean(saving)}
            onClick={() => pick(role)}
            className={`press group flex min-w-0 items-center gap-4 rounded-[26px] p-4 text-left transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_36px_-22px_rgba(4,70,58,0.8)] disabled:opacity-60 sm:min-h-[270px] sm:flex-col sm:items-start sm:p-5 ${role.tone}`}
          >
            <Icon3D name={role.icon} className="h-[76px] w-[76px] shrink-0 sm:h-[104px] sm:w-[104px]" />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-[21px] font-bold tracking-[-0.02em]">{role.title}</span>
              <span className="mt-1 block text-base text-[#3F5B52]">{role.text}</span>
            </span>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-emerald-800 transition-transform duration-300 group-hover:translate-x-1 sm:self-end">
              {saving === role.id ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-[15px] text-[#48655C]">Змінити можна будь-коли в налаштуваннях.</p>
    </Modal>
  );
}

export default RoleSelectionModal;
