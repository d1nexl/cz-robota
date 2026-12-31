import { useEffect, useState } from 'react';
import {
  FaFacebookF,
  FaFacebookMessenger,
  FaLinkedinIn,
  FaTelegramPlane,
  FaWhatsapp,
  FaViber,
} from 'react-icons/fa';
import { FiCheck, FiCopy, FiShare2 } from 'react-icons/fi';
import Modal from './Modal';

const SHARE_ITEMS = [
  {
    name: 'Telegram',
    brand: 'telegram',
    Icon: FaTelegramPlane,
    color: 'bg-[#26A5E4] text-white',
  },
  {
    name: 'WhatsApp',
    brand: 'whatsapp',
    Icon: FaWhatsapp,
    color: 'bg-[#25D366] text-white',
  },
  {
    name: 'Viber',
    brand: 'viber',
    Icon: FaViber,
    color: 'bg-[#7360F2] text-white',
  },
  {
    name: 'Facebook',
    brand: 'facebook',
    Icon: FaFacebookF,
    color: 'bg-[#1877F2] text-white',
  },
  {
    name: 'Messenger',
    brand: 'messenger',
    Icon: FaFacebookMessenger,
    color: 'bg-[#0084FF] text-white',
  },
  {
    name: 'LinkedIn',
    brand: 'linkedin',
    Icon: FaLinkedinIn,
    color: 'bg-[#0A66C2] text-white',
  },
];

function ShareModal({ isOpen, onClose, title, url, modalTitle }) {
  const [copied, setCopied] = useState(false);
  const [nativeSupported, setNativeSupported] = useState(false);

  useEffect(() => {
    setNativeSupported(typeof navigator !== 'undefined' && !!navigator.share);
  }, []);

  const safeTitle = title || 'Robota-CZ';
  const safeUrl = url || window.location.href;
  const shareText = `${safeTitle}\n${safeUrl}`;

  const getShareUrl = (brand) => {
    switch (brand) {
      case 'telegram':
        return `https://t.me/share/url?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(safeTitle)}`;
      case 'whatsapp':
        return `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      case 'viber':
        return `viber://forward?text=${encodeURIComponent(shareText)}`;
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(safeUrl)}`;
      case 'messenger':
        return `fb-messenger://share/?link=${encodeURIComponent(safeUrl)}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(safeUrl)}`;
      default:
        return safeUrl;
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (error) {
      // Буває у вбудованих браузерах: показуємо посилання, щоб його скопіювали руками
      console.error('Copy failed:', error);
      window.prompt('Скопіюйте посилання', safeUrl);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (!navigator.share) return;

      await navigator.share({
        title: safeTitle,
        text: safeTitle,
        url: safeUrl,
      });
    } catch (error) {
      if (error.name !== 'AbortError') console.error('Share failed:', error);
    }
  };

  const openShare = (brand) => {
    const shareUrl = getShareUrl(brand);
    if (brand !== 'messenger') {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    // Messenger є лише як програма, тому за мить відкриваємо Facebook
    window.location.href = shareUrl;
    setTimeout(() => window.open(getShareUrl('facebook'), '_blank', 'noopener,noreferrer'), 700);
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      icon={FiShare2}
      title={modalTitle || 'Поділитися'}
      text={safeTitle}
    >
      <div className="grid grid-cols-3 gap-2">
        {SHARE_ITEMS.map(({ name, brand, Icon, color }) => (
          <button
            key={name}
            type="button"
            onClick={() => openShare(brand)}
            className="press group flex min-h-[108px] flex-col items-center justify-center gap-2.5 rounded-[22px] bg-[#F2FAF7] text-[15px] font-semibold text-ink transition hover:bg-[#DDF7EC]"
          >
            <span
              className={`grid h-[52px] w-[52px] place-items-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-hover:-rotate-6 group-hover:scale-110 ${color}`}
            >
              <Icon size={23} />
            </span>
            {name}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-[22px] bg-[#F2FAF7] p-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-[15px] text-[#48655C]">
          {safeUrl.replace(/^https?:\/\//, '')}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="brand-gradient inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[17px] px-4 text-base font-semibold text-white transition"
        >
          {copied ? <FiCheck size={19} /> : <FiCopy size={18} />}
          {copied ? 'Готово' : 'Копіювати'}
        </button>
      </div>

      {nativeSupported && (
        <button
          type="button"
          onClick={handleNativeShare}
          className="press mt-2 min-h-12 w-full rounded-[20px] text-base font-semibold text-emerald-700 transition hover:bg-[#E3F8EF]"
        >
          Інші способи
        </button>
      )}
    </Modal>
  );
}

export default ShareModal;
