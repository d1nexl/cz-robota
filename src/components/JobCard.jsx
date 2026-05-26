// src/components/JobCard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { useAuth } from '../components/contexts/AuthContext';
import { formatRelativeDate } from '../utils/dateUtils';
import { generateSlug } from '../components/utils/slugify';
import {
  Heart,
  Building2,
  MapPin,
  Clock,
  MessageCircle,
  Briefcase,
  Phone,
  Mail,
  MessageSquare,
  Eye,
  EyeOff,
  Calendar,
  ChevronRight,
  Send,
  Lock,
  Flame,
  Crown,
  ShieldCheck,
} from 'lucide-react';

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

const getIndustryLabel = (industry) => {
  const industryMap = {
    sklad: 'Склад',
    budivn: 'Будівництво',
    zavod: 'Завод',
    vyroba: 'Виробництво',
    logistika: 'Логістика',
    hotel: 'Готельно-ресторанна справа',
    restoran: 'Ресторан',
    kuchnya: 'Кухня',
    ofis: 'Офіс',
    admin: 'Адміністрація',
    dopomizhni: 'Допоміжні роботи',
    elektro: 'Електрика',
    auto: 'Автомобільна галузь',
    medytsyna: 'Медицина',
    servis: 'Сервіс',
    retail: 'Торгівля',
    riznorobochi: 'Різноробочі',
    pryb: 'Прибирання',
    kuhnia: 'Кухня',
    vodiy: 'Водій',
    driver: 'Водій',
    ridic: 'Водій',
  };

  if (!industry) return '';
  const key = industry.toLowerCase().trim();

  return industryMap[key] || industry;
};

const getHousingShortLabel = (job) => {
  const price = job?.housing_price;
  const paymentType = job?.housing_payment_type;
  const period = job?.housing_price_period;
  const note = job?.housing_note?.trim();

  const shortPeriod = period === 'day' ? '/доба' : '/міс';

  if (job?.housing === 'provide') {
    if (paymentType === 'free') return 'Житло безкоштовно';
    if (paymentType === 'paid' && price) {
      return `Житло ${price} Kč${shortPeriod}`;
    }
    return 'Житло надається';
  }

  if (job?.housing === 'help') return note || 'Допомога з житлом';
  if (job?.housing === 'not') return 'Без житла';

  return '';
};

function Tag({ tag }) {
  const color = tag.color;

  const colorClass =
    color === 'green'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : color === 'amber'
        ? 'border-orange-200 bg-orange-50 text-orange-700'
        : 'border-slate-200 bg-slate-50 text-slate-600';

  return (
    <span
      title={tag.label}
      className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none ${colorClass} max-[380px]:px-2 max-[380px]:text-[10px]`}
    >
      <span className="truncate">{tag.label}</span>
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

function MetaPill({ icon: Icon, children }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 shadow-sm max-[380px]:px-2 max-[380px]:text-[10px]">
      <Icon size={12} className="shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}

function JobCard({ job, onLoginClick }) {
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { showToast } = useToast();
  const { user } = useAuth();

  const saved = isSaved(job.id);
  const [showContacts, setShowContacts] = useState(false);

  const isTopJob =
    job.is_top === true &&
    job.top_at &&
    Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;

  const isHotJob = (job.views || 0) >= 350;

  const isVipJob = job.isVip === true || job.is_vip === true;

  const handleCardClick = (e) => {
    if (
      e.target.closest('[data-card-action="true"]') ||
      e.target.closest('a')
    ) {
      return;
    }
    const slug = generateSlug(job.title, job.city, job.id);
    navigate(`/job/${job.id}/${slug}`);
  };

  const handleDetailsClick = (e) => {
    e.stopPropagation();
    const slug = generateSlug(job.title, job.city, job.id);
    navigate(`/job/${job.id}/${slug}`);
  };

  const handleToggleSaved = (e) => {
    e.stopPropagation();

    toggleSaved(job);

    if (!saved) {
      showToast(`"${job.title}" додано в обране`, 'heart', 5000);
    } else {
      showToast(`"${job.title}" видалено з обраного`, 'info', 5000);
    }
  };

  const handleShowContacts = (e) => {
    e.stopPropagation();

    if (!user) {
      showToast(
        '🔒 Увійдіть в акаунт, щоб побачити контакти роботодавця',
        'warning',
        4000,
      );
      return;
    }

    setShowContacts(!showContacts);

    if (!showContacts) {
      showToast(`Контакти відкриті. Зв'яжіться з роботодавцем!`, 'info', 5000);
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
      case 'phone':
        return <Phone size={14} />;
      case 'whatsapp':
        return <MessageCircle size={14} />;
      case 'viber':
        return <MessageSquare size={14} />;
      case 'telegram':
        return <Send size={14} />;
      case 'email':
        return <Mail size={14} />;
      default:
        return <Phone size={14} />;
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

  const formatSalaryShort = (salary) => {
    if (!salary) return '';

    const clean = String(salary).replace(/[–—]/g, '-');
    const match = clean.match(/(\d+)\s*-\s*(\d+)/);

    if (!match) return salary;

    const from = Number(match[1]);
    const to = Number(match[2]);

    const hasKc = /kč|kc/i.test(clean);
    const isHour = /год|hod|hour/i.test(clean);

    if (hasKc && isHour) return `${from}–${to} Kč/год`;
    if (hasKc) return `${from}–${to} Kč/міс`;
    if (from >= 80 && from <= 500) return `${from}–${to} Kč/год`;
    if (from >= 10000) return `${from}–${to} Kč/міс`;

    return salary;
  };

  const jobContacts = job.contacts || [];

  const priorityTags = [
    job.housing && { label: getHousingShortLabel(job), color: 'green' },
    job.medical_insurance === true && { label: 'Медстраховка', color: 'green' },
    job.advances === true && { label: 'Є аванси', color: 'amber' },
    job.gender_audience === 'male' && { label: 'Для чоловіків', color: null },
    job.gender_audience === 'female' && { label: 'Для жінок', color: null },
    job.gender_audience === 'all' && { label: 'Для всіх', color: null },
  ].filter(Boolean);

  const normalizedJobTags = (job.tags || []).map((tag) =>
    typeof tag === 'object'
      ? { label: tag.label, color: tag.color || null }
      : { label: tag, color: null },
  );

  const combinedTags = [...priorityTags, ...normalizedJobTags];

  const uniqueTags = combinedTags.filter(
    (tag, index, arr) =>
      arr.findIndex(
        (item) =>
          (item.label || '').trim().toLowerCase() ===
          (tag.label || '').trim().toLowerCase(),
      ) === index,
  );

  const visibleTags = uniqueTags.slice(0, 4);
  const hiddenCount = uniqueTags.length - visibleTags.length;

  let cardBg = '';
  let borderClass = '';
  let shadowClass = '';

  if (isVipJob) {
    cardBg =
      'bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.22),transparent_34%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,0.16),transparent_28%),linear-gradient(145deg,rgba(255,251,235,0.98),rgba(255,247,237,0.96))]';
    borderClass = 'border-amber-200/80';
    shadowClass =
      'shadow-[0_10px_32px_rgba(245,158,11,0.14)] hover:shadow-[0_20px_52px_rgba(245,158,11,0.22)]';
  } else if (isTopJob) {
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

    before:pointer-events-none
    before:absolute
    before:inset-0
    before:bg-white/[0.18]
    before:backdrop-blur-3xl
    before:content-['']

    transition-all
    duration-300

    hover:-translate-y-[3px]
    hover:border-emerald-200/90

    max-[380px]:rounded-[22px]
    max-[380px]:p-3.5

    ${borderClass}
    ${shadowClass}
    ${cardBg}

    ${isVipJob ? 'ring-1 ring-amber-200/50 hover:ring-amber-300/60' : ''}
  `}
    >
      {/* VIP - золоте сяйво на краях */}
      {isVipJob && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-orange-400" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-orange-400/15 blur-3xl" />
        </>
      )}

      {/* Звичайний TOP ефект (тільки якщо не VIP) */}
      {!isVipJob && isTopJob && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent" />
      )}

      {!isVipJob && !isTopJob && (
        <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-emerald-300/10 blur-3xl" />
      )}

      <div className="relative z-10 flex min-w-0 flex-col gap-4">
        {/* Контейнер для заголовка та кнопок - з правильним позиціонуванням */}
        <div className="relative min-w-0">
          {/* Основний блок з контентом */}
          <div className="min-w-0 flex-1 pr-12 max-[640px]:pr-12 max-[380px]:pr-10">
            <div className="mb-2 flex flex-wrap items-center gap-2 pr-2">
              {isVipJob ? (
                <div className="relative inline-flex">
                  <div className="absolute inset-0 rounded-full bg-amber-400/40 blur-md" />
                  <span className="relative inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-white shadow-[0_10px_30px_rgba(245,158,11,0.35)] backdrop-blur-xl">
                    <Crown size={12} className="text-yellow-100" />
                    PREMIUM
                  </span>
                </div>
              ) : (
                <>
                  {isTopJob && <StatusBadge type="top" />}
                  {isHotJob && <StatusBadge type="hot" />}
                </>
              )}
            </div>

            <h2
              className={`line-clamp-2 text-[19px] font-black leading-tight tracking-[-0.035em] transition max-[380px]:text-[17px] sm:text-xl ${isVipJob ? 'text-amber-900 group-hover:text-amber-700' : 'text-slate-950 group-hover:text-emerald-700'}`}
            >
              {job.title}
            </h2>

            <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-semibold text-slate-500 max-[380px]:text-[12px]">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Building2 size={14} className="shrink-0 text-slate-400" />
                <span className="truncate text-slate-700">
                  {job.company || 'Роботодавець'}
                </span>
              </span>

              {job.industry && (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Briefcase size={14} className="shrink-0 text-slate-400" />
                  <span className="truncate">
                    {getIndustryLabel(job.industry)}
                  </span>
                </span>
              )}

              {job.city && (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <MapPin size={14} className="shrink-0 text-slate-400" />
                  <span className="min-w-0 break-words text-slate-500">
                    {job.city}
                  </span>
                </span>
              )}
            </div>

            <div className="mt-3 flex min-w-0 flex-wrap gap-2 max-[380px]:gap-1.5">
              {visibleTags.map((tag, index) => (
                <Tag key={`${tag.label}-${index}`} tag={tag} />
              ))}

              {hiddenCount > 0 && (
                <span
                  className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-black leading-none text-slate-500 max-[380px]:px-2 max-[380px]:text-[10px]"
                  title={`Ще ${hiddenCount} тегів`}
                >
                  +{hiddenCount}
                </span>
              )}
            </div>
          </div>

          {/* Кнопка сердечка - абсолютно позиціонована справа зверху */}
          <button
            type="button"
            data-card-action="true"
            onClick={handleToggleSaved}
            className={`
              absolute right-0 top-0
              flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl 
              border bg-white/80 backdrop-blur-xl shadow-[0_8px_25px_rgba(15,23,42,0.08)] 
              transition-all duration-300 hover:scale-110 hover:-translate-y-0.5
              z-20
              ${
                saved
                  ? 'border-emerald-200 text-emerald-600 hover:border-red-200 hover:bg-red-50 hover:text-red-500'
                  : 'border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500'
              }
            `}
            aria-label={saved ? 'Видалити з обраного' : 'Додати в обране'}
          >
            <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="flex flex-row flex-wrap items-center justify-between gap-2 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            {job.salary && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700 shadow-[0_10px_24px_rgba(16,185,129,0.12)] max-[380px]:px-2.5 max-[380px]:py-1.5">
                <Briefcase size={14} className="shrink-0" />
                <span className="truncate text-[15px] font-black tracking-[-0.02em] max-[380px]:text-[13px]">
                  {formatSalaryShort(job.salary)}
                </span>
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-black text-emerald-700 max-[380px]:text-[10px]">
              <Calendar size={12} />
              {formatRelativeDate(job.created_at || job.date)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-200/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {job.schedule && <MetaPill icon={Clock}>{job.schedule}</MetaPill>}

            <MetaPill icon={Eye}>{job.views ?? 0}</MetaPill>

            {job.medical_insurance === true && (
              <MetaPill icon={ShieldCheck}>Страховка</MetaPill>
            )}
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
                  Увійдіть в акаунт, щоб побачити телефон, email та месенджери
                  роботодавця.
                </p>

                <button
                  type="button"
                  className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 text-sm font-black text-white shadow-[0_12px_24px_rgba(245,158,11,0.24)] transition hover:-translate-y-0.5"
                  onClick={(e) => {
                    e.stopPropagation();

                    if (onLoginClick) {
                      onLoginClick();
                    } else {
                      showToast(
                        '🔐 Будь ласка, увійдіть в акаунт',
                        'info',
                        3000,
                      );
                    }
                  }}
                >
                  Увійти в акаунт
                </button>
              </div>
            ) : jobContacts.length > 0 ? (
              <>
                <div className="mb-3 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">
                  <Phone size={13} />
                  <span>Контакти роботодавця</span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {jobContacts.map((contact, index) => (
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

export default JobCard;
