// src/components/Gigs/GigCard.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useToast } from './ToastContainer';
import { useAuth } from './contexts/AuthContext';
import { formatRelativeDate } from '../utils/dateUtils';
import {
  MapPin,
  Calendar,
  Clock,
  Eye,
  Lock,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Truck,
  ChevronRight,
  EyeOff,
  Briefcase,
  Banknote,
  Flame,
  Crown,
} from 'lucide-react';

function MetaPill({ icon: Icon, children }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 shadow-sm max-[380px]:px-2 max-[380px]:text-[10px]">
      <Icon size={12} className="shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}

function StatusBadge({ type }) {
  if (type === 'top') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.08em] text-white shadow-[0_10px_24px_rgba(16,185,129,0.32)] max-[380px]:px-2.5 max-[380px]:text-[9px]">
        <Crown size={12} />В топі
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.08em] text-white shadow-[0_10px_24px_rgba(249,115,22,0.28)] max-[380px]:px-2.5 max-[380px]:text-[9px]">
      <Flame size={12} />
      Гаряча
    </span>
  );
}

function GigCard({ gig, onLoginClick }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [showContacts, setShowContacts] = useState(false);

  // TOP статус береться з поля is_top в БД
const isTopGig = gig.is_top === true;
// HOT статус залишається за переглядами
const isHotGig = (gig.views || 0) >= 350;
// VIP статус
const isVipGig = gig.is_vip === true;

  const handleCardClick = (e) => {
    if (e.target.closest('[data-card-action="true"]') || e.target.closest('a')) return;
    navigate(`/gig/${gig.id}`);
  };

  const handleDetailsClick = (e) => {
    e.stopPropagation();
    navigate(`/gig/${gig.id}`);
  };

  const handleShowContacts = (e) => {
    e.stopPropagation();

    if (!user) {
      showToast('🔒 Увійдіть в акаунт, щоб побачити контакти', 'warning', 4000);
      return;
    }

    setShowContacts(!showContacts);

    if (!showContacts) {
      showToast('Контакти відкриті. Зв\'яжіться з автором!', 'info', 5000);
    }
  };

  const getContactLabel = (type) => {
    const labels = {
      phone: 'телефон',
      whatsapp: 'WhatsApp',
      viber: 'Viber',
      telegram: 'Telegram',
      email: 'email',
    };
    return labels[type] || type;
  };

  const getContactIcon = (type) => {
    switch (type) {
      case 'phone': return <Phone size={14} />;
      case 'whatsapp': return <MessageCircle size={14} />;
      case 'viber': return <MessageSquare size={14} />;
      case 'telegram': return <Send size={14} />;
      case 'email': return <Mail size={14} />;
      default: return <Phone size={14} />;
    }
  };

  const handleContactClick = (contact, e) => {
    e.stopPropagation();

    if (!user) {
      showToast("🔒 Увійдіть в акаунт, щоб зв'язатись", 'warning', 4000);
      return;
    }

    let link = '';

    switch (contact.type) {
      case 'phone':
        link = `tel:${contact.value.replace(/[^0-9+]/g, '')}`;
        break;
      case 'whatsapp':
        link = `https://wa.me/${contact.value.replace(/[^0-9]/g, '')}`;
        break;
      case 'viber':
        link = `viber://chat?number=${contact.value.replace(/[^0-9]/g, '')}`;
        break;
      case 'telegram':
        link = `https://t.me/${contact.value.replace('@', '')}`;
        break;
      case 'email':
        link = `mailto:${contact.value}`;
        break;
      default:
        break;
    }

    if (link) window.open(link, '_blank');
    showToast(`Зв'язок через ${getContactLabel(contact.type)}`, 'info', 2000);
  };

  const getPaymentTimingLabel = (timing) => {
    const map = { 
      immediate: 'Одразу', 
      next_day: 'Наступного дня', 
      within_3_days: 'За 3 дні', 
      weekly: 'Щотижня', 
      negotiable: 'Домовно' 
    };
    return map[timing] || timing;
  };

  const getTransportLabel = (transport) => {
    const map = { 
      none: 'Без транспорту', 
      provided: 'Довіз є', 
      compensation: 'Компенсація' 
    };
    return map[transport] || transport;
  };

  const formatDateRange = () => {
    if (!gig.start_date && !gig.end_date) return 'Дата не вказана';
    const start = new Date(gig.start_date).toLocaleDateString('uk-UA');
    const end = new Date(gig.end_date).toLocaleDateString('uk-UA');
    return `${start} – ${end}`;
  };

  const formatSalary = (salary) => {
    if (!salary) return '';
    const clean = String(salary).replace(/kč|kc/i, '').trim();
    return `${clean} Kč`;
  };

  let cardBg = '';
  let borderClass = '';
  let shadowClass = '';

  if (isVipGig) {
    cardBg =
      'bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.22),transparent_34%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,0.16),transparent_28%),linear-gradient(145deg,rgba(255,251,235,0.98),rgba(255,247,237,0.96))]';
    borderClass = 'border-amber-200/80';
    shadowClass =
      'shadow-[0_10px_32px_rgba(245,158,11,0.14)] hover:shadow-[0_20px_52px_rgba(245,158,11,0.22)]';
  } else if (isTopGig) {
    cardBg =
      'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(240,253,250,0.92))]';
    borderClass = 'border-emerald-200/90';
    shadowClass =
      'shadow-[0_10px_30px_rgba(16,185,129,0.12)] hover:shadow-[0_18px_46px_rgba(16,185,129,0.18)]';
  } else {
    cardBg =
      'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(255,255,255,0.94))]';
    borderClass = 'border-slate-200/80';
    shadowClass =
      'shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_18px_42px_rgba(15,23,42,0.10)]';
  }

  return (
    <article
      onClick={handleCardClick}
      className={`
        group
        relative
        w-full
        min-w-0
        cursor-pointer
        overflow-hidden
        rounded-[26px]
        border
        p-4
        backdrop-blur-xl
        transition-all
        duration-300
        hover:-translate-y-[3px]
        max-[380px]:rounded-[22px]
        max-[380px]:p-3.5
        ${borderClass}
        ${shadowClass}
        ${cardBg}
        ${isVipGig ? 'ring-1 ring-amber-200/50 hover:ring-amber-300/60' : ''}
      `}
    >
      {isVipGig && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-orange-400" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-orange-400/15 blur-3xl" />
        </>
      )}

      {!isVipGig && isTopGig && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent" />
      )}

      {!isVipGig && !isTopGig && (
        <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-emerald-300/10 blur-3xl" />
      )}

      <div className="relative z-10 flex flex-col gap-4">
        <div className="relative min-w-0">
          <div className="min-w-0 flex-1 pr-12 max-[640px]:pr-12 max-[380px]:pr-10">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {isVipGig ? (
                <div className="relative inline-flex">
                  <div className="absolute inset-0 rounded-full bg-amber-400/40 blur-md" />
                  <span className="relative inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-white shadow-[0_10px_30px_rgba(245,158,11,0.35)] backdrop-blur-xl">
                    <Crown size={12} className="text-yellow-100" />
                    PREMIUM
                  </span>
                </div>
              ) : (
                <>
                  {isTopGig && <StatusBadge type="top" />}
                  {isHotGig && <StatusBadge type="hot" />}
                </>
              )}
            </div>

            <h2
              className={`line-clamp-2 text-[19px] font-black leading-tight tracking-[-0.035em] transition max-[380px]:text-[17px] sm:text-xl ${
                isVipGig ? 'text-amber-900 group-hover:text-amber-700' : 'text-slate-950 group-hover:text-emerald-700'
              }`}
            >
              <Link
                to={`/gig/${gig.id}`}
                className="text-inherit no-underline outline-none focus-visible:underline"
              >
                {gig.title}
              </Link>
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-semibold text-slate-500 max-[380px]:text-[12px]">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Briefcase size={14} className="shrink-0 text-slate-400" />
                <span className="truncate text-slate-700">
                  {gig.company || 'Роботодавець'}
                </span>
              </span>

              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin size={14} className="shrink-0 text-slate-400" />
                <span className="truncate text-slate-500">{gig.city}</span>
              </span>
            </div>

            {gig.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 max-[380px]:gap-1.5">
                {gig.tags.slice(0, 4).map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex max-w-full items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold leading-none text-slate-600 max-[380px]:px-2 max-[380px]:text-[10px]"
                  >
                    <span className="truncate">{tag}</span>
                  </span>
                ))}
                {gig.tags.length > 4 && (
                  <span
                    className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-black leading-none text-slate-500 max-[380px]:px-2 max-[380px]:text-[10px]"
                    title={`Ще ${gig.tags.length - 4} тегів`}
                  >
                    +{gig.tags.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-row flex-wrap items-center justify-between gap-2 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            {gig.salary && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700 shadow-[0_10px_24px_rgba(16,185,129,0.12)] max-[380px]:px-2.5 max-[380px]:py-1.5">
                <Banknote size={14} className="shrink-0" />
                <span className="truncate text-[15px] font-black tracking-[-0.02em] max-[380px]:text-[13px]">
                  {formatSalary(gig.salary)}
                </span>
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-black text-emerald-700 max-[380px]:text-[10px]">
              <Calendar size={12} />
              {formatRelativeDate(gig.created_at)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
          <MetaPill icon={Calendar}>{formatDateRange()}</MetaPill>
          <MetaPill icon={Clock}>{getPaymentTimingLabel(gig.payment_timing)}</MetaPill>
          <MetaPill icon={Truck}>{getTransportLabel(gig.transport)}</MetaPill>
          <MetaPill icon={Eye}>{gig.views ?? 0}</MetaPill>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            data-card-action="true"
            onClick={handleDetailsClick}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-sm font-black text-slate-800 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 max-[380px]:text-[13px] sm:rounded-full sm:px-4"
          >
            <ChevronRight size={15} />
            <span>Детальніше</span>
          </button>

          <button
            type="button"
            data-card-action="true"
            onClick={handleShowContacts}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 max-[380px]:text-[13px] sm:rounded-full sm:px-4 ${
              showContacts
                ? 'bg-gradient-to-r from-slate-700 to-slate-900'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600'
            }`}
          >
            {showContacts ? (
              <>
                <EyeOff size={15} />
                <span>Сховати</span>
              </>
            ) : (
              <>
                <Eye size={15} />
                <span>Контакти</span>
              </>
            )}
          </button>
        </div>

        {showContacts && (
          <div
            data-card-action="true"
            className="rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-inner max-[380px]:rounded-[20px] max-[380px]:p-3"
          >
            {!user ? (
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                  <Lock size={22} />
                </div>
                <p className="text-sm font-black text-amber-800">
                  Контакти доступні тільки зареєстрованим користувачам
                </p>
                <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-amber-700">
                  Увійдіть в акаунт, щоб побачити телефон, email та месенджери автора.
                </p>
                <button
                  type="button"
                  className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 text-sm font-black text-white shadow-[0_12px_24px_rgba(245,158,11,0.24)] transition hover:-translate-y-0.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onLoginClick) {
                      onLoginClick();
                    } else {
                      showToast('🔐 Будь ласка, увійдіть в акаунт', 'info', 3000);
                    }
                  }}
                >
                  Увійти в акаунт
                </button>
              </div>
            ) : gig.contacts?.length > 0 ? (
              <>
                <div className="mb-3 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">
                  <Phone size={13} />
                  <span>Контакти автора</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {gig.contacts.map((contact, index) => (
                    <button
                      key={index}
                      type="button"
                      className="flex min-h-11 min-w-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-left text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 max-[380px]:text-[12px]"
                      onClick={(e) => handleContactClick(contact, e)}
                    >
                      <span className="shrink-0 text-emerald-600">
                        {getContactIcon(contact.type)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {contact.value}
                      </span>
                      <span className="shrink-0 text-[10px] font-bold text-slate-400">
                        {getContactLabel(contact.type)}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-center text-[11px] font-semibold text-slate-400">
                  Натисніть на контакт для звʼязку
                </p>
              </>
            ) : (
              <div className="py-3 text-center text-sm font-bold text-slate-400">
                Контакти не додані
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default GigCard;