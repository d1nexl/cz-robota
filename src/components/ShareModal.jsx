import { useEffect, useState } from 'react';
import {
  FaFacebookF,
  FaFacebookMessenger,
  FaLinkedinIn,
  FaTelegramPlane,
  FaWhatsapp,
  FaViber,
} from 'react-icons/fa';
import {
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiLink,
  FiShare2,
  FiX,
} from 'react-icons/fi';

const SHARE_ITEMS = [
  {
    name: 'Telegram',
    brand: 'telegram',
    Icon: FaTelegramPlane,
    color: 'bg-[#26A5E4] text-white shadow-[0_12px_26px_rgba(38,165,228,0.24)]',
    hover: 'hover:border-[#26A5E4]/30 hover:bg-[#26A5E4]/10',
  },
  {
    name: 'WhatsApp',
    brand: 'whatsapp',
    Icon: FaWhatsapp,
    color: 'bg-[#25D366] text-white shadow-[0_12px_26px_rgba(37,211,102,0.22)]',
    hover: 'hover:border-[#25D366]/30 hover:bg-[#25D366]/10',
  },
  {
    name: 'Viber',
    brand: 'viber',
    Icon: FaViber,
    color: 'bg-[#7360F2] text-white shadow-[0_12px_26px_rgba(115,96,242,0.22)]',
    hover: 'hover:border-[#7360F2]/30 hover:bg-[#7360F2]/10',
  },
  {
    name: 'Facebook',
    brand: 'facebook',
    Icon: FaFacebookF,
    color: 'bg-[#1877F2] text-white shadow-[0_12px_26px_rgba(24,119,242,0.22)]',
    hover: 'hover:border-[#1877F2]/30 hover:bg-[#1877F2]/10',
  },
  {
    name: 'Messenger',
    brand: 'messenger',
    Icon: FaFacebookMessenger,
    color: 'bg-[#0084FF] text-white shadow-[0_12px_26px_rgba(0,132,255,0.24)]',
    hover: 'hover:border-[#0084FF]/30 hover:bg-[#0084FF]/10',
  },
  {
    name: 'LinkedIn',
    brand: 'linkedin',
    Icon: FaLinkedinIn,
    color: 'bg-[#0A66C2] text-white shadow-[0_12px_26px_rgba(10,102,194,0.22)]',
    hover: 'hover:border-[#0A66C2]/30 hover:bg-[#0A66C2]/10',
  },
];

function ShareModal({ isOpen, onClose, title, url, modalTitle, description }) {
  const [copied, setCopied] = useState(false);
  const [nativeSupported, setNativeSupported] = useState(false);

  useEffect(() => {
    setNativeSupported(typeof navigator !== 'undefined' && !!navigator.share);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;

    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEscape);

    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    return () => {
      document.removeEventListener('keydown', handleEscape);

      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';

      window.scrollTo(0, scrollY);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
      console.error('Copy failed:', error);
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
      console.log('Native share closed/cancelled:', error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[3000] flex items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.18),transparent_30%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_32%),rgba(15,23,42,0.62)] p-3 backdrop-blur-md max-[640px]:items-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[32px] border border-white/80 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_34%),radial-gradient(circle_at_top_left,rgba(16,185,129,0.08),transparent_32%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_32px_100px_rgba(15,23,42,0.30)] ring-1 ring-slate-200/70 animate-[shareModalIn_260ms_ease_both] max-[640px]:max-h-[94dvh] max-[640px]:rounded-b-none max-[380px]:rounded-t-[26px]"
        onClick={(event) => event.stopPropagation()}
      >
        <style>
          {`
            @keyframes shareModalIn {
              from { opacity: 0; transform: translateY(16px) scale(0.98); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }

            @keyframes shareIconFloat {
              0%, 100% { transform: translateY(0) rotate(-4deg); }
              50% { transform: translateY(-5px) rotate(4deg); }
            }

            @keyframes sharePulse {
              0%, 100% { transform: scale(1); opacity: 0.55; }
              50% { transform: scale(1.12); opacity: 0.85; }
            }
          `}
        </style>

        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-8 h-52 w-52 rounded-full bg-emerald-300/18 blur-3xl" />

        <header className="relative border-b border-slate-200/80 bg-white/85 px-4 py-4 backdrop-blur-2xl sm:px-5">
          <div className="flex items-start gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[20px] border border-blue-100 bg-blue-50 text-blue-600 shadow-inner">
              <span className="absolute inset-0 rounded-[20px] bg-blue-300/25 blur-xl animate-[sharePulse_2.3s_ease-in-out_infinite]" />
              <FiShare2
                size={23}
                className="relative animate-[shareIconFloat_2.9s_ease-in-out_infinite]"
              />
            </div>

            <div className="min-w-0 flex-1 pr-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <FiLink size={12} />
                Поділитися посиланням
              </div>

              <h3
                id="share-modal-title"
                className="mt-2 text-xl font-black leading-tight tracking-[-0.04em] text-slate-950 max-[380px]:text-lg"
              >
                {modalTitle || 'Поділитися'}
              </h3>

              <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                {description || 'Надішліть посилання або скопіюйте його'}
              </p>
            </div>

            <button
              type="button"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:rotate-90 hover:bg-slate-50 hover:text-slate-900"
              onClick={onClose}
              aria-label="Закрити"
            >
              <FiX size={20} />
            </button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 [-webkit-overflow-scrolling:touch] sm:px-5">
          <section className="rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.1em] text-blue-700">
              <FiLink size={12} />
              Посилання
            </div>

            <h4 className="line-clamp-2 text-lg font-black leading-snug tracking-[-0.03em] text-slate-950 max-[380px]:text-base">
              {safeTitle}
            </h4>

            <div className="mt-3 flex items-start gap-2 rounded-[18px] border border-slate-200 bg-slate-50 px-3 py-3">
              <FiLink className="mt-0.5 shrink-0 text-slate-400" size={16} />
              <p className="min-w-0 break-all font-mono text-xs font-bold leading-5 text-slate-500">
                {safeUrl}
              </p>
            </div>
          </section>

          {nativeSupported && (
            <button
              type="button"
              className="mt-4 flex min-h-[74px] w-full items-center gap-4 rounded-[24px] border border-emerald-100 bg-[linear-gradient(135deg,rgba(16,185,129,0.12),rgba(37,99,235,0.10))] px-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_16px_38px_rgba(16,185,129,0.12)] active:translate-y-0"
              onClick={handleNativeShare}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                <FiShare2 size={20} />
              </span>

              <span className="min-w-0">
                <strong className="block text-sm font-black text-slate-950">
                  Поділитися через телефон
                </strong>
                <small className="mt-1 block text-xs font-semibold leading-5 text-slate-500">
                  Відкрити системне меню share
                </small>
              </span>
            </button>
          )}

          <section className="mt-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-sm font-black tracking-[-0.02em] text-slate-950">
                Швидко поділитися
              </h4>

              <span className="rounded-full bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-400 ring-1 ring-slate-200">
                {SHARE_ITEMS.length} варіантів
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SHARE_ITEMS.map(({ name, brand, Icon, color, hover }, index) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    const shareUrl = getShareUrl(brand);

                    if (brand === 'messenger') {
                      window.location.href = shareUrl;

                      setTimeout(() => {
                        window.open(
                          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(safeUrl)}`,
                          '_blank',
                          'noopener,noreferrer',
                        );
                      }, 700);

                      return;
                    }

                    window.open(shareUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className={`group min-h-[104px] rounded-[22px] border border-slate-200 bg-white p-3 text-center transition hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(15,23,42,0.08)] ${hover}`}
                  style={{
                    animation: `shareModalIn 260ms ease ${Math.min(index * 35, 200)}ms both`,
                  }}
                >
                  <span
                    className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-105 ${color}`}
                  >
                    <Icon size={19} />
                  </span>

                  <span className="mt-2 block text-xs font-black text-slate-700">
                    {name}
                  </span>

                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                    Відкрити
                    <FiExternalLink size={10} />
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">
              або
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            className={`group relative inline-flex min-h-14 w-full items-center justify-center overflow-hidden rounded-[22px] px-5 text-sm font-black text-white shadow-[0_18px_42px_rgba(16,185,129,0.30)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_52px_rgba(16,185,129,0.38)] active:translate-y-0 ${
              copied
                ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600'
                : 'bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500'
            }`}
            onClick={handleCopy}
          >
            <span className="absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.28),transparent)] -translate-x-full transition duration-700 group-hover:translate-x-full" />

            <span className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/18 text-white ring-1 ring-white/20 backdrop-blur">
              {copied ? <FiCheck size={19} /> : <FiCopy size={19} />}
            </span>

            <span className="relative pl-8">
              {copied ? 'Посилання скопійовано' : 'Скопіювати посилання'}
            </span>

            {copied && (
              <span className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white ring-1 ring-white/20">
                <FiCheck size={16} />
              </span>
            )}
          </button>
        </div>

        <footer className="relative border-t border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-2xl sm:px-5">
          <button
            type="button"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-900 active:translate-y-0"
            onClick={onClose}
          >
            Закрити
          </button>
        </footer>
      </div>
    </div>
  );
}

export default ShareModal;
