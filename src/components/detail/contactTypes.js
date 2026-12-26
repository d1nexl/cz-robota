import { Mail, Phone } from 'lucide-react';
import { FaTelegramPlane, FaViber, FaWhatsapp } from 'react-icons/fa';

const digits = (value) => value.replace(/[^0-9]/g, '');

const TYPES = {
  phone: {
    label: 'Телефон',
    icon: Phone,
    tone: 'bg-[#DDF7EC] text-emerald-700',
    masked: '+420 ••• ••• •••',
    link: (value) => `tel:${value.replace(/[^0-9+]/g, '')}`,
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: FaWhatsapp,
    tone: 'bg-[#25D366] text-white',
    masked: '+420 ••• ••• •••',
    link: (value) => `https://wa.me/${digits(value)}`,
  },
  viber: {
    label: 'Viber',
    icon: FaViber,
    tone: 'bg-[#7360F2] text-white',
    masked: '+420 ••• ••• •••',
    link: (value) => `viber://chat?number=${digits(value)}`,
  },
  telegram: {
    label: 'Telegram',
    icon: FaTelegramPlane,
    tone: 'bg-[#26A5E4] text-white',
    masked: '@••••••••••',
    link: (value) => `https://t.me/${value.replace(/[@\s]/g, '')}`,
  },
  email: {
    label: 'Email',
    icon: Mail,
    tone: 'bg-[#FFE7D6] text-[#9A3412]',
    masked: '••••••@••••••',
    link: (value) => `mailto:${value}`,
  },
};

export const contactType = (type) => TYPES[type] || { ...TYPES.phone, label: type, link: null };

export const phoneOf = (contacts) =>
  contacts?.find((contact) => contact.type === 'phone' && contact.value)?.value || null;
