// src/components/JobCard.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import CardMeta from './CardMeta';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { useAuth } from '../components/contexts/AuthContext';
import { countContact } from '../utils/countContact';
import { salaryParts } from '../utils/salary';
import Icon3D from './Icon3D';
import { distanceLabel } from '../utils/nearby';
import { industryLook } from '../utils/industryLook';
import { useDetailLink } from '../utils/useDetailLink';
import {
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  Mail,
  MessageSquare,
  ChevronRight,
  Send,
  Flame,
  Crown,
  CircleCheck,
  Zap,
} from 'lucide-react';

const DAY = 24 * 60 * 60 * 1000;
const TOP_DURATION = 3 * DAY;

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
    office: 'Офіс',
    it: 'IT',
    med: 'Медицина',
    education: 'Освіта',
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

const pill =
  'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-[7px] text-sm font-medium leading-none';

function JobCard({ job, distance = null }) {
  const jobPath = `/job/${job.id}`;
  const { state: linkState, open } = useDetailLink(jobPath);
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

  const isConfirmed =
    job.confirmed_at && Date.now() - new Date(job.confirmed_at).getTime() < 7 * DAY;

  const handleCardClick = (e) => {
    if (
      e.target.closest('[data-card-action="true"]') ||
      e.target.closest('a')
    ) {
      return;
    }
    open();
  };

  const handleToggleSaved = (e) => {
    e.stopPropagation();

    toggleSaved(job);

    if (!saved) {
      showToast(`"${job.title}" додано в обране`, 'heart', 5000);
    } else if (window.location.pathname !== '/saved') {
      // На сторінці «Обране» є своя плашка з кнопкою «Повернути»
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
    countContact(job.id, contact.type);

    showToast(`Зв'язок через ${getContactLabel(contact.type)}`, 'info', 2000);
  };

  const jobContacts = job.contacts || [];

  const priorityTags = [
    job.medical_insurance === true && { label: 'Медстраховка' },
    job.advances === true && { label: 'Є аванси' },
    job.gender_audience === 'male' && { label: 'Для чоловіків' },
    job.gender_audience === 'female' && { label: 'Для жінок' },
    job.gender_audience === 'all' && { label: 'Для всіх' },
  ].filter(Boolean);

  // Про житло картка показує окрему мітку, тому теги про житло тут зайві
  const normalizedJobTags = (job.tags || [])
    .map((tag) => ({ label: typeof tag === 'object' ? tag.label : tag }))
    .filter((tag) => tag.label && !(job.housing && /житл/i.test(tag.label)));

  const combinedTags = [...priorityTags, ...normalizedJobTags];

  const uniqueTags = combinedTags.filter(
    (tag, index, arr) =>
      arr.findIndex(
        (item) =>
          (item.label || '').trim().toLowerCase() ===
          (tag.label || '').trim().toLowerCase(),
      ) === index,
  );

  const visibleTags = uniqueTags.slice(0, 3);
  const hiddenTags = uniqueTags.slice(3);

  const { icon, tone } = industryLook(job.industry);
  const { amount, period } = salaryParts(job.salary);
  const housingLabel = getHousingShortLabel(job);
  const freeHousing =
    job.housing === 'provide' && job.housing_payment_type === 'free';

  return (
    <article
      onClick={handleCardClick}
      className={`lift-card relative flex w-full min-w-0 cursor-pointer flex-col gap-3.5 rounded-[28px] p-5 text-ink sm:p-[22px] ${
        isVipJob
          ? 'lift-card--vip bg-[#FFF8E1] ring-2 ring-[#FFD75E]'
          : 'bg-white'
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          title={getIndustryLabel(job.industry) || undefined}
          className={`grid h-[56px] w-[56px] shrink-0 place-items-center rounded-[18px] ${tone}`}
        >
          <Icon3D name={icon} className="h-[52px] w-[52px]" />
        </span>
        <div className="min-w-0 flex-1 text-[15px] leading-snug">
          <div className="flex items-center gap-2">
            <span className="truncate font-semibold">{job.city || 'Чехія'}</span>
            {distance !== null && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DDF7EC] px-2 py-[3px] text-[13px] font-semibold leading-none text-emerald-800">
                <MapPin size={13} aria-hidden="true" />
                {distanceLabel(distance)}
              </span>
            )}
          </div>
          <div className="truncate text-[#48655C]">
            {job.company || 'Роботодавець'}
          </div>
        </div>
        <button
          type="button"
          data-card-action="true"
          onClick={handleToggleSaved}
          aria-pressed={saved}
          aria-label={saved ? 'Видалити з обраного' : 'Додати в обране'}
          className={`heart-btn -mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-[#FCE4EC] hover:text-rose-600 ${
            saved ? 'text-rose-600' : 'text-[#48655C]'
          }`}
        >
          <Heart size={22} strokeWidth={1.9} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {(isVipJob || isTopJob || isHotJob || job.quick_reply || isConfirmed) && (
        <div className="flex flex-wrap gap-1.5">
          {isVipJob && (
            <span className={`${pill} bg-[#FFD75E] font-semibold`}>
              <Crown size={15} />
              Преміум
            </span>
          )}
          {!isVipJob && isTopJob && (
            <span className={`${pill} bg-emerald-700 font-semibold text-white`}>
              <Crown size={15} />В топі
            </span>
          )}
          {!isVipJob && isHotJob && (
            <span className={`${pill} bg-[#FFE7D6] font-semibold text-[#9A3412]`}>
              <Flame size={15} />
              Популярна
            </span>
          )}
          {job.quick_reply && (
            <span className={`${pill} bg-[#E0F0FD] font-semibold text-[#0B4A6F]`}>
              <Zap size={15} />
              Відповідає швидко
            </span>
          )}
          {isConfirmed && (
            <span className={`${pill} bg-[#CFF5E4] font-semibold text-emerald-900`}>
              <CircleCheck size={15} />
              Підтверджено цього тижня
            </span>
          )}
        </div>
      )}

      <h3 className="line-clamp-3 break-words text-[19px] font-semibold leading-[1.3]">
        <Link
          to={jobPath}
          state={linkState}
          className="card-title text-inherit no-underline"
        >
          {job.title}
        </Link>
      </h3>

      {amount && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[25px] font-bold leading-tight tracking-[-0.015em] text-emerald-700 [word-spacing:0.08em]">
            {amount}
          </span>
          <span className="text-[15px] text-[#48655C]">{period}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {housingLabel && (
          <span
            className={`${pill} ${
              freeHousing
                ? 'bg-[#065F4F] text-white'
                : job.housing === 'not'
                  ? 'bg-[#EEF4F2] text-[#48655C]'
                  : 'bg-[#DDF7EC]'
            }`}
          >
            <Home size={16} className="shrink-0" />
            <span className="truncate leading-tight">{housingLabel}</span>
          </span>
        )}
        {visibleTags.map((tag) => (
          <span key={tag.label} className={`${pill} bg-[#EEF4F2]`}>
            <span className="truncate leading-tight">{tag.label}</span>
          </span>
        ))}
        {hiddenTags.length > 0 && (
          <span
            className={`${pill} bg-[#EEF4F2] text-[#48655C]`}
            title={hiddenTags.map((tag) => tag.label).join(', ')}
          >
            +{hiddenTags.length}
          </span>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 text-[15px]">
        <CardMeta date={job.created_at || job.date} views={job.views ?? 0} />
        <span className="ml-auto flex shrink-0 items-center gap-3 font-semibold text-emerald-700">
          <button
            type="button"
            data-card-action="true"
            onClick={handleShowContacts}
            aria-expanded={showContacts}
            className="link-line min-h-11 font-semibold hover:text-emerald-900"
          >
            {showContacts ? 'Сховати' : 'Контакти'}
          </button>
          <Link
            to={jobPath}
            state={linkState}
            tabIndex={-1}
            aria-label={`Детальніше: ${job.title}`}
            className="arrow-btn grid h-11 w-11 place-items-center rounded-full bg-[#DDF7EC] text-emerald-800"
          >
            <ChevronRight size={20} strokeWidth={2.2} />
          </Link>
        </span>
      </div>

      {showContacts && user && (
        <div data-card-action="true" className="grid gap-2 border-t border-emerald-900/10 pt-3.5">
          {jobContacts.length > 0 ? (
            jobContacts.map((contact, index) => (
              <button
                key={index}
                type="button"
                onClick={(e) => handleContactClick(contact, e)}
                className="flex min-h-12 min-w-0 items-center gap-2.5 rounded-2xl bg-[#EFFAF6] px-3.5 text-left text-[15px] font-semibold transition hover:bg-[#D5F6E9]"
              >
                <span className="shrink-0 text-emerald-700">
                  {getContactIcon(contact.type)}
                </span>
                <span className="min-w-0 flex-1 truncate">{contact.value}</span>
                <span className="shrink-0 text-sm font-normal text-[#48655C]">
                  {getContactLabel(contact.type)}
                </span>
              </button>
            ))
          ) : (
            <p className="py-2 text-[15px] text-[#48655C]">Контакти не додані</p>
          )}
        </div>
      )}
    </article>
  );
}

export default JobCard;
