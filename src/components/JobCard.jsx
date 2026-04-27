// src/components/JobCard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { useAuth } from '../components/contexts/AuthContext';
import { formatRelativeDate } from '../utils/dateUtils';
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
} from 'lucide-react';
import './JobCard.css';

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
    if (paymentType === 'paid' && price)
      return `Житло ${price} Kč${shortPeriod}`;
    return 'Житло надається';
  }

  if (job?.housing === 'help') {
    return note || 'Допомога з житлом';
  }

  if (job?.housing === 'not') {
    return 'Без житла';
  }

  return '';
};

function JobCard({ job, onLoginClick }) {
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { showToast } = useToast();
  const { user } = useAuth();
  const saved = isSaved(job.id);
  const [showContacts, setShowContacts] = useState(false);

  const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

  const isTopJob =
    job.is_top === true &&
    job.top_at &&
    Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;
  const isHotJob = (job.views || 0) >= 350;

  const handleCardClick = (e) => {
    if (
      e.target.closest('.btn-contacts') ||
      e.target.closest('.contact-item') ||
      e.target.closest('.save-btn') ||
      e.target.closest('.job-details-btn')
    ) {
      return;
    }
    navigate(`/job/${job.id}`);
  };

  const handleDetailsClick = (e) => {
    e.stopPropagation();
    navigate(`/job/${job.id}`);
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

    // Перевірка авторизації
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

  const handleContactClick = (contact, e) => {
    e.stopPropagation();

    // Додаткова перевірка перед зв'язком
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
    }
    if (link) {
      window.open(link, '_blank');
    }
    showToast(`Зв'язок через ${getContactLabel(contact.type)}`, 'info', 2000);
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

  const formatNumber = (num) => {
    return Math.round(num).toLocaleString('cs-CZ');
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

    // якщо вже є Kč/год
    if (hasKc && isHour) {
      return `${from}–${to} Kč/год`;
    }

    // якщо вже Kč/міс
    if (hasKc) {
      return `${from}–${to} Kč/міс`;
    }

    // якщо просто число (типу 160-200)
    if (from >= 80 && from <= 500) {
      return `${from}–${to} Kč/год`;
    }

    if (from >= 10000) {
      return `${from}–${to} Kč/міс`;
    }

    return salary;
  };

  const getDateBadge = () => {
    return (
      <span className="date-badge">
        <Calendar size={10} />
        <span>{formatRelativeDate(job.created_at || job.date)}</span>
      </span>
    );
  };

  const jobContacts = job.contacts || [];

  const extraBadges = [
    job.housing === 'provide' && { label: 'Житло', color: 'green' },
    job.medical_insurance === true && { label: 'Медстраховка', color: 'green' },
    job.advances === true && { label: 'Є аванси', color: 'amber' },
    job.gender_audience === 'male' && { label: 'Для чоловіків' },
    job.gender_audience === 'female' && { label: 'Для жінок' },
    job.gender_audience === 'all' && { label: 'Для всіх' },
  ].filter(Boolean);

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

  return (
    <div
      className={`job-card 
    ${job.isVip ? 'job-card--vip' : ''} 
    ${isTopJob ? 'job-card--top' : ''}
    ${(job.views || 0) >= 350 ? 'job-card--hot' : ''}`}
      onClick={handleCardClick}
      style={{ cursor: 'pointer' }}
    >
      {job.isVip && <div className="vip-ribbon">VIP</div>}

      <div className="job-card-top">
        <div className="job-card-info">
          <div className="job-title-row">
            <h2 className="job-title">{job.title}</h2>
          </div>

          <div className="job-company-info">
            <span className="job-info-item">
              <Building2 size={14} />
              <span className="job-company">
                {job.company || 'Роботодавець'}
              </span>
            </span>

            {job.industry && (
              <span className="job-info-item">
                <Briefcase size={14} />
                <span className="job-industry">
                  {getIndustryLabel(job.industry)}
                </span>
              </span>
            )}

            <span className="job-info-item job-info-item--location">
              <MapPin size={14} />
              <span className="job-location">{job.city}</span>
            </span>
          </div>

          <div className="job-tags">
            {visibleTags.map((tag, index) => (
              <span
                key={`${tag.label}-${index}`}
                className={`tag ${tag.color ? `tag--${tag.color}` : ''}`}
                title={tag.label}
              >
                {tag.label}
              </span>
            ))}

            {hiddenCount > 0 && (
              <span className="tag tag--more" title={`Ще ${hiddenCount} тегів`}>
                +{hiddenCount}
              </span>
            )}
          </div>
        </div>

        <div className="job-card-right">
          <div className="job-card-actions-top">
            <button className="save-btn" onClick={handleToggleSaved}>
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>

            <div className="job-right-badges">
              {/* Статусні бейджики */}
              {(isTopJob || isHotJob) && (
                <div className="job-status-badges">
                  {isTopJob && (
                    <span className="job-status-badge job-status-badge--top">
                      В ТОПІ
                    </span>
                  )}
                  {isHotJob && (
                    <span className="job-status-badge job-status-badge--hot">
                      🔥 Гаряча
                    </span>
                  )}
                </div>
              )}

              {/* Зарплата */}
              <div className="salary-wrapper">
                <Briefcase size={14} className="salary-icon" />
                <span className="job-salary">
                  {formatSalaryShort(job.salary)}
                </span>
              </div>
            </div>
          </div>

          {getDateBadge()}
        </div>
      </div>

      <div className="job-card-bottom">
        <div className="job-meta">
          {job.schedule && (
            <div className="meta-item">
              <Clock size={12} />
              <span>{job.schedule}</span>
            </div>
          )}

          <div className="meta-item meta-item--views">
            <Eye size={12} />
            <span>{job.views ?? 0}</span>
          </div>
        </div>
        <div className="job-bottom-buttons">
          <button className="job-details-btn" onClick={handleDetailsClick}>
            <ChevronRight size={14} />
            <span>Детальніше</span>
          </button>
          <button
            className={`btn-contacts ${showContacts ? 'active' : ''}`}
            onClick={handleShowContacts}
          >
            {showContacts ? (
              <>
                <EyeOff size={14} />
                <span>Сховати</span>
              </>
            ) : (
              <>
                <Eye size={14} />
                <span>Контакти</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showContacts && (
        <div className="contacts-section">
          {!user ? (
            <div className="contacts-auth-required">
              <div className="contacts-auth-icon">
                <Lock size={24} />
              </div>
              <p className="contacts-auth-title">
                Контакти доступні тільки зареєстрованим користувачам
              </p>
              <p className="contacts-auth-text">
                Увійдіть в акаунт, щоб побачити телефон, email та месенджери
                роботодавця
              </p>
              <button
                className="contacts-auth-btn"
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
          ) : jobContacts.length > 0 ? (
            <>
              <div className="contacts-title">
                <Phone size={12} />
                <span>Контакти роботодавця</span>
              </div>
              <div className="contacts-list">
                {jobContacts.map((contact, index) => (
                  <button
                    key={index}
                    className={`contact-item ${contact.type}`}
                    onClick={(e) => handleContactClick(contact, e)}
                  >
                    {getContactIcon(contact.type)}
                    <span>{contact.value}</span>
                    <span className="contact-hint">
                      ({getContactLabel(contact.type)})
                    </span>
                  </button>
                ))}
              </div>
              <div className="contacts-note">
                Натисніть на контакт для зв'язку
              </div>
            </>
          ) : (
            <div className="contacts-empty">
              <p>Контакти не додані</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default JobCard;
