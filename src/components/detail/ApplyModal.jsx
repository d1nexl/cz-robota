import { Phone, Send } from 'lucide-react';
import { FaTelegramPlane, FaViber, FaWhatsapp } from 'react-icons/fa';
import Modal from '../Modal';

const METHODS = [
  ['phone', 'Телефон', Phone, 'bg-emerald-700'],
  ['whatsapp', 'WhatsApp', FaWhatsapp, 'bg-[#128C4A]'],
  ['viber', 'Viber', FaViber, 'bg-[#6350E0]'],
  ['telegram', 'Telegram', FaTelegramPlane, 'bg-[#0B7DB8]'],
];

export const field =
  'w-full rounded-[18px] border-2 border-transparent bg-[#F2FAF7] px-4 text-[17px] font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-[#5F7A72] hover:bg-[#EAF7F1] focus:border-[#34D399] focus:bg-white';

function ApplyModal({ open, onClose, job, form, onChange, onSubmit, isSubmitting }) {
  const set = (key) => (event) => onChange({ ...form, [key]: event.target.value });

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Send}
      title="Відгукнутись"
      text={[job.title, job.company, job.city].filter(Boolean).join(', ')}
      footer={
        <button
          type="submit"
          form="apply-form"
          disabled={isSubmitting}
          className="brand-gradient flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[20px] px-5 text-[17px] font-semibold text-white transition disabled:opacity-60"
        >
          <Send size={19} />
          {isSubmitting ? 'Надсилаємо' : 'Надіслати відгук'}
        </button>
      }
    >
      <form
        id="apply-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="grid gap-5"
      >
        <label className="grid gap-2 text-[15px] font-medium">
          Ваше ім&apos;я
          <input
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={set('name')}
            placeholder="Як до вас звертатись"
            className={`${field} h-14`}
          />
        </label>
        <label className="grid gap-2 text-[15px] font-medium">
          Номер телефону
          <input
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={set('phone')}
            placeholder="+420"
            className={`${field} h-14`}
          />
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[15px] font-medium">Як з вами зв&apos;язатись</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {METHODS.map(([id, label, Icon, active]) => (
              <button
                key={id}
                type="button"
                aria-pressed={form.contactMethod === id}
                onClick={() => onChange({ ...form, contactMethod: id })}
                className={`press flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-[18px] text-[15px] font-semibold transition ${
                  form.contactMethod === id
                    ? `${active} text-white`
                    : 'bg-[#F2FAF7] text-ink hover:bg-[#DDF7EC]'
                }`}
              >
                <Icon size={21} />
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-2 text-[15px] font-medium">
          Повідомлення, якщо хочете
          <textarea
            rows={3}
            value={form.message}
            onChange={set('message')}
            placeholder="Коли можете почати, який маєте досвід"
            className={`${field} resize-none py-3.5 leading-normal`}
          />
        </label>
      </form>
    </Modal>
  );
}

export default ApplyModal;
