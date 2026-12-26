import { Mail, MessageCircle, MessageSquare, Phone, Send } from 'lucide-react';
import { useToast } from './ToastContainer';

const digits = (value) => value.replace(/[^0-9]/g, '');

const TYPES = {
  phone: {
    label: 'телефон',
    icon: Phone,
    link: (value) => `tel:${value.replace(/[^0-9+]/g, '')}`,
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: MessageCircle,
    link: (value) => `https://wa.me/${digits(value)}`,
  },
  viber: {
    label: 'Viber',
    icon: MessageSquare,
    link: (value) => `viber://chat?number=${digits(value)}`,
  },
  telegram: {
    label: 'Telegram',
    icon: Send,
    link: (value) => `https://t.me/${value.replace('@', '')}`,
  },
  email: { label: 'email', icon: Mail, link: (value) => `mailto:${value}` },
};

// Контакти, що розгортаються в картці фушки чи резюме
function CardContacts({ contacts }) {
  const { showToast } = useToast();

  if (!contacts?.length) {
    return <p className="py-2 text-[15px] text-[#48655C]">Контакти не додані</p>;
  }

  return contacts.map((contact, index) => {
    const type = TYPES[contact.type];
    const Icon = type?.icon || Phone;
    const label = type?.label || contact.type;

    return (
      <button
        key={index}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (type) window.open(type.link(contact.value), '_blank');
          showToast(`Зв'язок через ${label}`, 'info', 2000);
        }}
        className="flex min-h-12 min-w-0 items-center gap-2.5 rounded-2xl bg-[#EFFAF6] px-3.5 text-left text-[15px] font-semibold transition hover:bg-[#D5F6E9]"
      >
        <Icon size={15} className="shrink-0 text-emerald-700" />
        <span className="min-w-0 flex-1 truncate">{contact.value}</span>
        <span className="shrink-0 text-sm font-normal text-[#48655C]">{label}</span>
      </button>
    );
  });
}

export default CardContacts;
