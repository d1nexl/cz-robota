// src/components/Gigs/GigDetail.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Calendar,
  Clock,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Eye,
  DollarSign,
  Truck,
  Flag,
  Share2,
  AlertCircle,
  Lock,
  ChevronDown,
  X,
  Check,
  Briefcase,
  Users,
  Info,
  FileText,
  Shield,
  Star,
  ChevronUp,
  Flame,
  Crown,
  Banknote,
  Calculator,
} from 'lucide-react';
import { useToast } from './ToastContainer';
import { useAuth } from './contexts/AuthContext';
import { useGigs } from './contexts/GigsContext';
import { formatRelativeDate } from '../utils/dateUtils';
import { supabase } from '../lib/supabase';
import { getVisitorId } from '../utils/visitorId';
import { extractIdFromSlug } from '../components/utils/slugify';
import ReportModal from './ReportModal';
import ShareModal from './ShareModal';
import { Helmet } from 'react-helmet-async';

function DetailCard({ children, className = '' }) {
  return (
    <section
      className={`relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.09),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(255,255,255,0.94))] p-4 shadow-[0_18px_46px_rgba(15,23,42,0.07)] backdrop-blur-xl max-[380px]:rounded-[22px] max-[380px]:p-3.5 sm:p-6 ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent" />
      {children}
    </section>
  );
}

function IconPill({ icon: Icon, children, tone = 'slate', className = '' }) {
  const tones = {
    slate: 'border-slate-200 bg-white text-slate-600',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    orange: 'border-orange-200 bg-orange-50 text-orange-700',
    blue: 'border-sky-200 bg-sky-50 text-sky-700',
  };

  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm max-[380px]:px-2.5 max-[380px]:text-[11px] ${tones[tone]} ${className}`}
    >
      {Icon && <Icon size={14} className="shrink-0" />}
      <span className="min-w-0 break-normal leading-snug">{children}</span>
    </span>
  );
}

function ActionIconButton({ children, onClick, title, tone = 'slate' }) {
  const toneClass = {
    slate: 'border-slate-200 bg-white/90 text-slate-400 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600',
    red: 'border-slate-200 bg-white/90 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500',
    blue: 'border-slate-200 bg-white/90 text-slate-400 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-600',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(15,23,42,0.08)] backdrop-blur transition hover:scale-105 sm:h-11 sm:w-11 ${toneClass}`}
    >
      {children}
    </button>
  );
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="mb-4 flex items-center gap-2 text-[12px] font-black uppercase tracking-[0.12em] text-slate-500">
      <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={16} />
      </span>
      <span>{children}</span>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;

  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white/75 p-3 shadow-sm">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={16} />
      </span>
      <div className="min-w-0 leading-snug">
        <div className="text-xs font-bold text-slate-400">{label}</div>
        <div className="mt-0.5 break-words text-sm font-black text-slate-800">
          {value}
        </div>
      </div>
    </div>
  );
}

function ContactButton({ contact, onClick, getContactIcon, getContactLabel }) {
  return (
    <button
      type="button"
      onClick={() => onClick(contact)}
      className="group flex min-h-12 w-full min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 text-left text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-emerald-600 ring-1 ring-slate-100 group-hover:bg-white">
        {getContactIcon(contact.type)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{contact.value}</span>
        <span className="block text-[11px] font-bold text-slate-400">
          {getContactLabel(contact.type)}
        </span>
      </span>
    </button>
  );
}

function GigDetail({ onLoginClick }) {
  const { id, slug } = useParams();
  const navigate = useNavigate();
  const actualId = extractIdFromSlug(id) || id;
  const { getGigById } = useGigs();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [gig, setGig] = useState(null);
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [calcRate, setCalcRate] = useState(0);
  const [calcHours, setCalcHours] = useState(4);
  const [calcDays, setCalcDays] = useState(1);

  const incrementViewCount = async (itemId) => {
  try {
    const visitorId = getVisitorId();
    console.log('👁️ Increment view for gig:', itemId, 'visitor:', visitorId);

    // Перевіряємо чи був цей відвідувач вже
    const { data: existingView, error: checkError } = await supabase
      .from('unique_views')
      .select('id')
      .eq('visitor_id', visitorId)
      .eq('item_id', itemId)
      .eq('item_type', 'gigs')
      .maybeSingle();

    if (checkError) {
      console.error('❌ Error checking existing view:', checkError);
      return false;
    }
    
    if (existingView) {
      console.log('👁️ View already counted for this visitor');
      return false;
    }

    // Додаємо новий запис (тригер сам збільшить views)
    const { error: insertError } = await supabase
      .from('unique_views')
      .insert({
        user_id: user?.id || null,
        visitor_id: visitorId,
        item_id: itemId,
        item_type: 'gigs',
      });

    if (insertError) {
      if (insertError.code === '23505') {
        console.log('👁️ Duplicate view (already exists)');
        return false;
      }
      console.error('❌ Error inserting view:', insertError);
      throw insertError;
    }

    console.log('✅ View counted (trigger will increment)');
    return true;
  } catch (error) {
    console.error('❌ Error incrementing view count:', error);
    return false;
  }
};

  useEffect(() => {
    const fetchGig = async () => {
      if (!actualId) {
        setLoading(false);
        return;
      }

      const wasIncremented = await incrementViewCount(actualId);
      console.log('👁️ View incremented:', wasIncremented);
      const foundGig = await getGigById(actualId);

      if (!foundGig) {
        setGig(null);
        setLoading(false);
        return;
      }

      const updatedGig = wasIncremented
        ? { ...foundGig, views: (foundGig.views ?? 0) + 1 }
        : foundGig;

      setGig(updatedGig);

      if (foundGig?.user_id) {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', foundGig.user_id)
          .single();

        if (!error && profileData) {
          const { data: reviewsData } = await supabase
            .from('profile_reviews')
            .select('rating')
            .eq('profile_id', foundGig.user_id);

          let avgRating = 0;
          if (reviewsData && reviewsData.length > 0) {
            const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
            avgRating = sum / reviewsData.length;
          }

          setEmployer({
            id: profileData.id,
            name: profileData.name || 'Користувач',
            avatar_url: profileData.avatar_url,
            joined_date: profileData.joined_date,
            rating: avgRating,
            reviews_count: reviewsData?.length || 0,
            isVerifiedEmployer: profileData.is_verified_employer || false,
          });
        } else {
          setEmployer({
            id: foundGig.user_id,
            name: `Користувач ${foundGig.user_id.slice(0, 8)}`,
            avatar_url: null,
            joined_date: null,
            rating: 0,
            reviews_count: 0,
            isVerifiedEmployer: false,
          });
        }
      }

      setLoading(false);
    };

    fetchGig();
  }, [actualId, getGigById, user?.id]);

  useEffect(() => {
    if (gig?.salary) {
      const rate = parseHourlyRate(gig.salary);
      if (rate) setCalcRate(rate);
    }
  }, [gig?.salary]);

  const formatNumber = (num) => Math.round(num).toLocaleString('cs-CZ');

  const parseHourlyRate = (salary) => {
    if (!salary) return 0;

    const clean = String(salary).toLowerCase().replace(/\s+/g, ' ');
    const isHour = clean.includes('год') || clean.includes('hod') || clean.includes('hour') || clean.includes('/h') || clean.includes('kč/h');

    if (!isHour) return 0;

    const rangeMatch = clean.match(/(\d+)\s*-\s*(\d+)/);
    const singleMatch = clean.match(/\d+/);

    if (rangeMatch) {
      return Math.round((Number(rangeMatch[1]) + Number(rangeMatch[2])) / 2);
    }
    return singleMatch ? Number(singleMatch[0]) : 0;
  };

  const totalSalary = Number(calcRate || 0) * Number(calcHours || 0) * Number(calcDays || 0);

  const formatDateRange = () => {
    if (!gig?.start_date && !gig?.end_date) return 'Дата не вказана';
    const start = new Date(gig.start_date).toLocaleDateString('uk-UA');
    const end = new Date(gig.end_date).toLocaleDateString('uk-UA');
    return `${start} – ${end}`;
  };

  const formatJobDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const jobDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = (today - jobDate) / (1000 * 60 * 60 * 24);

    if (diffDays === 0) return 'Сьогодні';
    if (diffDays === 1) return 'Вчора';
    return date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  };

  const getPaymentTimingLabel = (timing) => {
    const map = {
      immediate: 'Одразу після роботи',
      next_day: 'Наступного дня',
      within_3_days: 'Протягом 3 днів',
      weekly: 'Щотижнево',
      negotiable: 'Домовляємось',
    };
    return map[timing] || timing;
  };

  const getTransportLabel = (transport) => {
    const map = {
      none: 'Не надається',
      provided: 'Надається довіз',
      compensation: 'Компенсація проїзду',
    };
    return map[transport] || transport;
  };

  const getSalaryTypeLabel = (type) => {
    const map = {
      fixed: 'Фіксована',
      hour: 'Погодинна',
      day: 'Поденна',
    };
    return map[type] || type;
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
      case 'phone': return <Phone size={16} />;
      case 'whatsapp': return <MessageCircle size={16} />;
      case 'viber': return <MessageSquare size={16} />;
      case 'telegram': return <Send size={16} />;
      case 'email': return <Mail size={16} />;
      default: return <Phone size={16} />;
    }
  };

  const handleContactClick = (contact) => {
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

  const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString('uk-UA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const formatSalary = (salary) => {
    if (!salary) return 'Не вказано';
    const clean = String(salary).replace(/kč|kc/i, '').trim();
    return `${clean} Kč`;
  };

  const generateMetaDescription = () => {
    if (!gig) return '';
    return `Фушка (підробіток): ${gig.title} в ${gig.city}. Оплата: ${gig.salary}. Період: ${formatDateRange()}. ${gig.description?.substring(0, 150)}`;
  };

  const isTopGig = gig?.is_top === true;
  console.log('🔍 GigDetail - isTopGig:', isTopGig, 'gig.is_top:', gig?.is_top, 'gig.id:', gig?.id);
const isVipGig = gig?.is_vip === true;

  if (loading) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
        <p className="text-sm font-bold text-slate-500">Завантаження фушки...</p>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-red-50 text-red-500 ring-1 ring-red-100">
          <AlertCircle size={34} />
        </div>
        <h2 className="text-2xl font-black text-slate-950">Фушку не знайдено</h2>
        <p className="max-w-md text-sm leading-6 text-slate-500">Можливо, її було видалено або термін дії минув</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)]"
        >
          <ArrowLeft size={16} />
          Повернутись до списку
        </button>
      </div>
    );
  }

  const isExpired = new Date(gig.end_date) < new Date();
const isHotGig = (gig?.views || 0) >= 350;

  return (
    <>
      <Helmet>
        <title>{gig.title} — фушка (підробіток) в {gig.city} | Robota-CZ</title>
        <meta name="description" content={generateMetaDescription()} />
        <meta name="keywords" content={`фушка, підробіток, ${gig.city}, ${gig.title}, разова робота, підробіток в Чехії`} />
        <link rel="canonical" href={`https://robota-cz.cz/gig/${gig.id}`} />
        <meta property="og:title" content={`${gig.title} — фушка в ${gig.city} | Robota-CZ`} />
        <meta property="og:description" content={generateMetaDescription().substring(0, 300)} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://robota-cz.cz/gig/${gig.id}`} />
        <meta property="og:site_name" content="Robota-CZ" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_28%),linear-gradient(180deg,#f8fafc_0%,#f3f8f6_100%)] px-2 pb-8 pt-24 max-[380px]:px-1.5 sm:px-4 sm:pt-28">
        <div className="mx-auto w-full max-w-7xl">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-bold text-slate-500 shadow-sm backdrop-blur-xl transition hover:-translate-x-1 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Назад до списку
          </button>

          <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_360px] xl:gap-6">
            <div className="min-w-0">
              <DetailCard>
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
  {console.log('🎯 Render check - isTopGig:', isTopGig, 'isVipGig:', isVipGig, 'isExpired:', isExpired)}
  
  {isVipGig ? (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-white/70 px-4 py-2 backdrop-blur-xl shadow-[0_10px_30px_rgba(245,158,11,0.18)]">
      <div className="relative flex h-2.5 w-2.5">
        <div className="absolute inset-0 animate-ping rounded-full bg-amber-400 opacity-75" />
        <div className="relative h-2.5 w-2.5 rounded-full bg-amber-500" />
      </div>
      <Crown size={14} className="text-amber-600" />
      <span className="text-[11px] font-black uppercase tracking-[0.12em] text-amber-700">
        Premium
      </span>
    </div>
  ) : (
    <>
      {isTopGig === true && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-white shadow-[0_10px_24px_rgba(16,185,129,0.28)]">
          <ChevronUp size={13} />
          TOP
        </span>
      )}
      {isHotGig && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-white shadow-[0_10px_24px_rgba(249,115,22,0.24)]">
          <Flame size={13} />
          HOT
        </span>
      )}
    </>
  )}
</div>

                    <h1 className="break-words text-[25px] font-black leading-tight tracking-[-0.045em] text-slate-950 max-[380px]:text-[22px] sm:text-4xl">
                      {gig.title} в {gig.city}
                    </h1>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-slate-500">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <Briefcase size={15} className="shrink-0 text-slate-400" />
                        <span className="truncate text-slate-700">{gig.company || 'Роботодавець'}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <ActionIconButton onClick={() => setIsShareModalOpen(true)} title="Поділитись" tone="blue">
                      <Share2 size={18} />
                    </ActionIconButton>
                    <ActionIconButton onClick={() => setIsReportModalOpen(true)} title="Поскаржитись" tone="red">
                      <Flag size={18} />
                    </ActionIconButton>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200/70 pb-5">
                  <IconPill icon={MapPin}>{gig.city || 'Місто не вказано'}</IconPill>
                  <IconPill icon={Calendar}>{formatDateRange()}</IconPill>
                  <IconPill icon={Clock} tone={formatJobDate(gig.created_at) === 'Сьогодні' ? 'green' : 'slate'}>
                    {formatJobDate(gig.created_at)}
                  </IconPill>
                  <IconPill icon={Eye}>{gig.views ?? 0}</IconPill>
                </div>

                <div className="mt-5 flex flex-col gap-4">
                  <div className="inline-flex max-w-full flex-col items-start gap-1 rounded-[24px] border border-emerald-200 bg-emerald-50/80 p-4 shadow-[0_18px_40px_rgba(16,185,129,0.14)] sm:self-start">
                    <div className="flex min-w-0 items-center gap-2 text-emerald-700">
                      <Banknote size={21} className="shrink-0" />
                      <span className="break-words text-xl font-black tracking-[-0.035em] max-[380px]:text-lg sm:text-2xl">
                        {formatSalary(gig.salary)}
                      </span>
                    </div>
                    <span className="text-xs font-bold tracking-wide text-emerald-700/70">
                      Оплата: {getSalaryTypeLabel(gig.salary_type)}
                    </span>
                  </div>

                  {(gig.salary_type === 'hour' || calcRate > 0) && (
                    <div className="rounded-[24px] border border-emerald-200/80 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.12),transparent_34%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 shadow-[0_14px_34px_rgba(15,23,42,0.06)]">
                      <button
                        type="button"
                        onClick={() => setIsCalcOpen(!isCalcOpen)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_12px_26px_rgba(16,185,129,0.22)]">
                          <Calculator size={19} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black text-slate-950">Калькулятор заробітку</span>
                          <span className="block text-xs font-semibold text-slate-500">Порахуйте скільки отримаєте</span>
                        </span>
                        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition ${isCalcOpen ? 'rotate-180 text-emerald-600' : ''}`} />
                      </button>

                      {isCalcOpen && (
                        <div className="mt-4">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="grid gap-1.5">
                              <span className="text-xs font-bold text-slate-500">Ставка за годину</span>
                              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                                <input type="number" value={calcRate} onChange={(e) => setCalcRate(e.target.value)} placeholder="180" className="w-full bg-transparent text-base font-black text-slate-900 outline-none" />
                                <b className="text-xs text-emerald-700">Kč</b>
                              </div>
                            </label>
                            <label className="grid gap-1.5">
                              <span className="text-xs font-bold text-slate-500">Годин на день</span>
                              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                                <input type="number" value={calcHours} onChange={(e) => setCalcHours(e.target.value)} placeholder="4" className="w-full bg-transparent text-base font-black text-slate-900 outline-none" />
                                <b className="text-xs text-emerald-700">год</b>
                              </div>
                            </label>
                            <label className="grid gap-1.5">
                              <span className="text-xs font-bold text-slate-500">Днів</span>
                              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                                <input type="number" value={calcDays} onChange={(e) => setCalcDays(e.target.value)} placeholder="1" className="w-full bg-transparent text-base font-black text-slate-900 outline-none" />
                                <b className="text-xs text-emerald-700">днів</b>
                              </div>
                            </label>
                          </div>

                          <div className="mt-4 flex flex-col gap-1 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-sm font-bold text-slate-500">Ви отримаєте</span>
                            <strong className="text-2xl font-black tracking-[-0.04em] text-emerald-700">{formatNumber(totalSalary)} Kč</strong>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
                  <SectionTitle icon={FileText}>Деталі фушки</SectionTitle>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoRow icon={DollarSign} label="Коли оплата" value={getPaymentTimingLabel(gig.payment_timing)} />
                    <InfoRow icon={Truck} label="Транспорт/довіз" value={getTransportLabel(gig.transport)} />
                    <InfoRow icon={Calendar} label="Дата початку" value={new Date(gig.start_date).toLocaleDateString('uk-UA')} />
                    <InfoRow icon={Calendar} label="Дата завершення" value={new Date(gig.end_date).toLocaleDateString('uk-UA')} />
                    {gig.remote && <InfoRow icon={Shield} label="Формат" value="Віддалена робота" />}
                  </div>
                </div>

                {gig.tags?.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {gig.tags.map((tag, i) => (
                      <span key={i} className="inline-flex max-w-full items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
                  <SectionTitle icon={Info}>Опис</SectionTitle>
                  <div className="prose prose-slate max-w-none prose-p:my-3 prose-p:text-sm prose-p:leading-7 prose-p:text-slate-600 prose-strong:text-slate-950">
                    {gig.description ? (
                      gig.description.split('\n').map((line, i) => {
                        if (line.startsWith('•') || line.startsWith('-')) {
                          return <li key={i} className="ml-5 text-sm leading-7 text-slate-600">{line.replace(/^[•-]\s*/, '').trim()}</li>;
                        }
                        if (line.trim() === '') return <br key={i} />;
                        return <p key={i}>{line}</p>;
                      })
                    ) : (
                      <p className="rounded-2xl bg-white p-4 text-center text-sm font-bold text-slate-400">Опис відсутній</p>
                    )}
                  </div>
                </div>
              </DetailCard>
            </div>

            <aside className="grid gap-4 lg:sticky lg:top-24 lg:self-start">
              <DetailCard>
                <SectionTitle icon={Phone}>Контакти</SectionTitle>

                {!user ? (
                  <div className="rounded-[24px] border border-amber-100 bg-amber-50/70 p-4 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-amber-600 ring-1 ring-amber-100">
                      <Lock size={24} />
                    </div>
                    <p className="text-sm font-black text-amber-900">Контакти доступні тільки зареєстрованим користувачам</p>
                    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-amber-700">Увійдіть в акаунт, щоб побачити телефон та інші контакти автора</p>
                    <button
                      type="button"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
                      onClick={() => { if (onLoginClick) onLoginClick(); else showToast('🔐 Будь ласка, увійдіть в акаунт', 'info', 3000); }}
                    >
                      Увійти в акаунт
                    </button>
                  </div>
                ) : gig.contacts?.length > 0 ? (
                  <>
                    <div className="grid gap-2">
                      {gig.contacts.map((contact, i) => (
                        <ContactButton key={i} contact={contact} onClick={handleContactClick} getContactIcon={getContactIcon} getContactLabel={getContactLabel} />
                      ))}
                    </div>

                  

                    <p className="mt-3 text-center text-[11px] font-semibold text-slate-400">Натисніть на контакт для звʼязку</p>

                    <a href="https://t.me/robotaczcz2" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-sky-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(14,165,233,0.24)] transition hover:-translate-y-0.5">
                      <Send size={17} fill="currentColor" />
                      Більше фушок в Telegram
                    </a>
                  </>
                ) : (
                  <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm font-bold text-slate-400">Контакти не додані</p>
                )}
              </DetailCard>

              <DetailCard>
                <SectionTitle icon={Users}>Роботодавець</SectionTitle>

                <Link to={`/profile/${employer?.id || gig.user_id}`} className="group flex min-w-0 items-center gap-3 rounded-[24px] border border-slate-200 bg-white/70 p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/50">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-xl font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.22)]">
                    {employer?.avatar_url ? <img src={employer.avatar_url} alt={employer.name} className="h-full w-full object-cover" /> : <span>{employer?.name?.charAt(0) || '?'}</span>}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="truncate text-sm font-black text-slate-950">{employer?.name || 'Користувач'}</div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <Star size={12} fill={employer?.rating > 0 ? '#EF9F27' : 'none'} color="#EF9F27" />
                      <span>{employer?.rating > 0 ? employer.rating.toFixed(1) : 'Немає відгуків'}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                      <Calendar size={11} />
                      <span className="truncate">{employer?.joined_date && formatDate(employer.joined_date) ? `на сайті з ${formatDate(employer.joined_date)}` : 'Новий користувач'}</span>
                    </div>
                  </div>
                </Link>
              </DetailCard>
            </aside>
          </div>
        </div>

        <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} targetType="gig" targetId={gig.id} targetTitle={gig.title} />
        <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title={gig?.title} description="Поділись фушкою або скопіюй посилання" modalTitle="Поділитися фушкою" url={gig?.id ? `https://robota-cz.cz/gig/${gig.id}` : window.location.href} />
      </main>
    </>
  );
}

export default GigDetail;