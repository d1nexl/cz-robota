import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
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
  Calendar,
  DollarSign,
  Shield,
  Home,
  Globe,
  Star,
  GraduationCap,
  Languages,
  Send,
  Share2,
  AlertCircle,
  Award,
  Info,
  FileText,
  Users,
  Lock,
  ChevronUp,
  Flame,
  Flag,
  Banknote,
  Calculator,
  ChevronDown,
  X,
  Check,
  Crown,
  ShieldCheck,
} from 'lucide-react';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { useAuth } from '../components/contexts/AuthContext';
import { useJobs } from '../components/contexts/JobsContext';
import { formatRelativeDate } from '../utils/dateUtils';
import { supabase } from '../lib/supabase';
import { getVisitorId } from '../utils/visitorId';
import { extractIdFromSlug } from '../components/utils/slugify';
import SimilarJobs from './SimilarJobs';
import { getJobTags } from '../components/utils/getJobTags';
import ReportModal from './ReportModal';
import { Helmet } from 'react-helmet-async';
import ShareModal from './ShareModal';
import VerifiedBadge from './VerifiedBadge';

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

function ActionIconButton({
  children,
  onClick,
  title,
  active = false,
  tone = 'slate',
}) {
  const activeClass = active
    ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
    : tone === 'red'
      ? 'border-slate-200 bg-white/90 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500'
      : tone === 'blue'
        ? 'border-slate-200 bg-white/90 text-slate-400 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-600'
        : 'border-slate-200 bg-white/90 text-slate-400 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(15,23,42,0.08)] backdrop-blur transition hover:scale-105 sm:h-11 sm:w-11 ${activeClass}`}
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

function MethodButton({ active, onClick, children, method }) {
  const activeClass = active
    ? method === 'telegram'
      ? 'border-sky-500 bg-sky-500 text-white shadow-[0_10px_24px_rgba(14,165,233,0.25)]'
      : method === 'viber'
        ? 'border-violet-500 bg-violet-500 text-white shadow-[0_10px_24px_rgba(124,58,237,0.22)]'
        : 'border-emerald-500 bg-emerald-500 text-white shadow-[0_10px_24px_rgba(16,185,129,0.25)]'
    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-black transition active:scale-[0.98] ${activeClass}`}
      onClick={onClick}
    >
      {children}
      {active && <Check size={14} strokeWidth={3} />}
    </button>
  );
}

function JobDetail({ onLoginClick }) {
  const { id, slug } = useParams();
  const navigate = useNavigate();
  const actualId = extractIdFromSlug(id) || id;
  const { isSaved, toggleSaved } = useSavedJobs();
  const { getJobById } = useJobs();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    name: '',
    phone: '',
    contactMethod: 'phone',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applicantProfile, setApplicantProfile] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [calcRate, setCalcRate] = useState(0);
  const [calcHours, setCalcHours] = useState(8);
  const [calcDays, setCalcDays] = useState(5);

  const incrementViewCount = async (itemId, type) => {
    try {
      const visitorId = getVisitorId();

      const { data: existingView, error: checkError } = await supabase
        .from('unique_views')
        .select('id')
        .eq('visitor_id', visitorId)
        .eq('item_id', itemId)
        .eq('item_type', type)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingView) return false;

      const { error: insertError } = await supabase
        .from('unique_views')
        .insert({
          user_id: user?.id || null,
          visitor_id: visitorId,
          item_id: itemId,
          item_type: type,
        });

      if (insertError) {
        if (insertError.code === '23505') return false;
        throw insertError;
      }

      const { error: incrementError } = await supabase.rpc('increment_views', {
        table_name: type,
        row_id: itemId,
      });

      if (incrementError) throw incrementError;
      return true;
    } catch (error) {
      console.error('Error incrementing view count:', error);
      return false;
    }
  };

  useEffect(() => {
    const fetchJob = async () => {
      let wasIncremented = false;

      if (actualId) {
        // ✅ ВИКОРИСТОВУЄМО actualId
        wasIncremented = await incrementViewCount(actualId, 'jobs');
      }

      const foundJob = await getJobById(actualId); // ✅ ВИКОРИСТОВУЄМО actualId

      if (!foundJob) {
        setJob(null);
        setLoading(false);
        return;
      }

      const updatedJob = wasIncremented
        ? { ...foundJob, views: (foundJob.views ?? 0) + 1 }
        : foundJob;

      setJob(updatedJob);

      const { data: similarData, error: similarError } = await supabase
        .from('jobs')
        .select('*')
        .neq('id', foundJob.id)
        .eq('city', foundJob.city)
        .order('is_vip', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(4);

      if (!similarError && similarData) {
        setSimilarJobs(similarData);
      } else {
        setSimilarJobs([]);
      }

      if (foundJob?.user_id) {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', foundJob.user_id)
          .single();

        if (!error && profileData) {
          const { data: reviewsData } = await supabase
            .from('profile_reviews')
            .select('rating')
            .eq('profile_id', foundJob.user_id);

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
            id: foundJob.user_id,
            name: `Користувач ${foundJob.user_id.slice(0, 8)}`,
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

    fetchJob();
  }, [actualId, getJobById, user?.id]); // ✅ Залежність від actualId

  useEffect(() => {
    const fetchApplicantProfile = async () => {
      if (!user?.id) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('name, phone, email')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        setApplicantProfile(data);
        setApplyForm((prev) => ({
          ...prev,
          name: data.name || '',
          phone: data.phone || '',
        }));
      }
    };

    if (showApplyModal) {
      fetchApplicantProfile();
    }
  }, [showApplyModal, user?.id]);

  useEffect(() => {
    if (job?.salary) {
      const rate = parseHourlyRate(job.salary);
      if (rate) setCalcRate(rate);
    }
  }, [job?.salary]);

  const handleSubmitApplication = async () => {
    if (!user) {
      showToast('Увійдіть в акаунт, щоб відгукнутись', 'error', 3000);
      return;
    }

    if (!applyForm.name.trim()) {
      showToast("Введіть ваше ім'я", 'error', 3000);
      return;
    }

    if (!applyForm.phone.trim()) {
      showToast('Введіть номер телефону', 'error', 3000);
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: application, error } = await supabase
        .from('job_applications')
        .insert({
          job_id: job.id,
          job_title: job.title,
          employer_id: job.user_id,
          applicant_id: user.id,
          applicant_name: applyForm.name,
          applicant_phone: applyForm.phone,
          applicant_email: applicantProfile?.email || null,
          contact_method: applyForm.contactMethod,
          message: applyForm.message || null,
          status: 'pending',
          created_at: new Date().toISOString(),
          job_contacts: Array.isArray(job.contacts) ? job.contacts : [],
        })
        .select()
        .single();

      if (error) throw error;

      // 👇 Додай ось тут, після insert і перед functions.invoke
      const {
        data: { session },
      } = await supabase.auth.getSession();
      console.log('Session token:', session?.access_token);

      const { data: funcData, error: funcError } =
        await supabase.functions.invoke('send-job-application-email', {
          body: {
            job,
            application,
          },
        });

      console.log('Function response:', funcData, funcError); // 👈 і ось тут

      showToast(
        "Відгук успішно надіслано! Роботодавець зв'яжеться з вами",
        'success',
        5000,
      );
      setShowApplyModal(false);
      setApplyForm({
        name: '',
        phone: '',
        contactMethod: 'phone',
        message: '',
      });
    } catch (error) {
      console.error('Error submitting application:', error);
      showToast('Помилка при надсиланні відгуку', 'error', 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatJobDate = (dateString) => {
    if (!dateString) return '';

    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const jobDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );
    const diffDays = (today - jobDate) / (1000 * 60 * 60 * 24);

    if (diffDays === 0) return 'Сьогодні';
    if (diffDays === 1) return 'Вчора';

    return date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  };

  const handleToggleSaved = () => {
    if (!job) return;

    toggleSaved(job);
    if (!isSaved(job.id)) {
      showToast(`"${job.title}" додано в обране`, 'heart', 5000);
    } else {
      showToast(`"${job.title}" видалено з обраного`, 'info', 5000);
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
        return <Phone size={16} />;
      case 'whatsapp':
        return <MessageCircle size={16} />;
      case 'viber':
        return <MessageSquare size={16} />;
      case 'telegram':
        return <Send size={16} />;
      case 'email':
        return <Mail size={16} />;
      default:
        return <Phone size={16} />;
    }
  };

  const formatNumber = (num) => Math.round(num).toLocaleString('cs-CZ');

  const parseHourlyRate = (salary) => {
    if (!salary) return 0;

    const clean = String(salary)
      .toLowerCase()
      .replace(/[–—]/g, '-')
      .replace(/\s+/g, ' ');

    const isHour =
      clean.includes('год') ||
      clean.includes('hod') ||
      clean.includes('hour') ||
      clean.includes('/h') ||
      clean.includes('kč/h') ||
      clean.includes('kc/h');

    if (!isHour) return 0;

    const rangeMatch = clean.match(/(\d+)\s*-\s*(\d+)/);
    const singleMatch = clean.match(/\d+/);

    if (rangeMatch) {
      return Math.round((Number(rangeMatch[1]) + Number(rangeMatch[2])) / 2);
    }

    return singleMatch ? Number(singleMatch[0]) : 0;
  };

  const monthlySalaryEstimate =
    Number(calcRate || 0) *
    Number(calcHours || 0) *
    Number(calcDays || 0) *
    4.33;

  const formatSalary = (salary) => {
    if (!salary) return 'Не вказано';

    const raw = String(salary).trim();
    const clean = raw.replace(/[–—]/g, '-').replace(/\s+/g, ' ');
    const rangeMatch = clean.match(/(\d+)\s*-\s*(\d+)/);
    const singleMatch = clean.match(/(\d+)/);

    if (!rangeMatch && !singleMatch) return raw;

    const from = rangeMatch ? Number(rangeMatch[1]) : Number(singleMatch[1]);
    const to = rangeMatch ? Number(rangeMatch[2]) : null;

    const hasKc = /kč|kc/i.test(clean);
    const isHour = /год|hod|hour|\/h|kč\/h|kc\/h/i.test(clean);
    const isMonth = /міс|měs|mes|month/i.test(clean);

    const salaryPart = to
      ? `${formatNumber(from)} – ${formatNumber(to)}`
      : `${formatNumber(from)}`;

    if (hasKc && isHour) return `${salaryPart} Kč/год`;
    if (hasKc && isMonth) return `${salaryPart} Kč/міс`;

    if (!hasKc && from >= 80 && from <= 500) {
      return `${salaryPart} Kč/год`;
    }

    if (!hasKc && from >= 10000) {
      return `${salaryPart} Kč/міс`;
    }

    return raw;
  };

  const getSalaryDisplay = () => {
    if (!job || !job.salary) return 'Не вказано';
    return formatSalary(job.salary);
  };

  const getContractLabel = (type) => {
    const contracts = {
      hpp: 'HPP (повна офіційна)',
      dpc: 'DPČ (через агентуру)',
      dpp: 'DPP (підробіток)',
    };
    return contracts[type] || type;
  };

  const getWorkTypeLabel = (type) => {
    const types = {
      direct: 'Прямий роботодавець',
      agency: 'Через агентство',
    };
    return types[type] || type;
  };

  const getExperienceLabel = (type) => {
    const levels = {
      no: 'Без досвіду',
      junior: '1-3 роки',
      senior: '3+ роки',
    };
    return levels[type] || type;
  };

  const getLanguageLabel = (type) => {
    const langs = {
      bez: 'Без чеської',
      bazova: 'Базова чеська',
      vilna: 'Вільна чеська',
    };
    return langs[type] || type;
  };

  const getHousingLabel = (currentJob) => {
    const housing = currentJob?.housing;
    const paymentType = currentJob?.housing_payment_type;
    const housingPrice = currentJob?.housing_price;
    const pricePeriod = currentJob?.housing_price_period;
    const housingNote = currentJob?.housing_note?.trim();
    const periodLabel = pricePeriod === 'day' ? 'Kč/доба' : 'Kč/міс';

    if (housing === 'provide') {
      if (paymentType === 'free') return 'Надається житло безкоштовно';
      if (paymentType === 'paid' && housingPrice) {
        return `Надається житло, ${housingPrice} ${periodLabel}`;
      }
      return 'Надається житло';
    }

    if (housing === 'help') return housingNote || 'Допомога з пошуком житла';
    if (housing === 'not') return 'Житло не надається';
    return '';
  };

  const getGenderAudienceLabel = (value) => {
    switch (value) {
      case 'male':
        return 'Для чоловіків';
      case 'female':
        return 'Для жінок';
      case 'all':
        return 'Для всіх';
      default:
        return value || '';
    }
  };

  const getBooleanLabel = (value, yes = 'Є', no = 'Немає') => {
    if (value === true) return yes;
    if (value === false) return no;
    return '';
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

  const generateJobSchema = () => {
    if (!job) return null;

    const salaryNumber = parseInt(job.salary?.replace(/[^0-9]/g, ''), 10) || 0;
    const isHourly =
      job.salary?.includes('год') || job.salary?.includes('Kč/год');

    return {
      '@context': 'https://schema.org/',
      '@type': 'JobPosting',
      title: job.title,
      description: job.description?.substring(0, 5000) || '',
      datePosted: job.created_at || new Date().toISOString(),
      validThrough: new Date(
        new Date(job.created_at || Date.now()).setMonth(
          new Date(job.created_at || Date.now()).getMonth() + 3,
        ),
      ).toISOString(),
      employmentType:
        job.schedule === 'Повна зайнятість'
          ? 'FULL_TIME'
          : job.schedule === 'Часткова зайнятість'
            ? 'PART_TIME'
            : 'OTHER',
      hiringOrganization: {
        '@type': 'Organization',
        name: job.company || 'Роботодавець',
        sameAs: window.location.origin,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: job.city,
          addressCountry: 'CZ',
        },
      },
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'CZK',
        value: {
          '@type': 'QuantitativeValue',
          value: salaryNumber,
          unitText: isHourly ? 'HOUR' : 'MONTH',
        },
      },
      identifier: {
        '@type': 'PropertyValue',
        name: 'job_id',
        value: job.id,
      },
      skills: Array.isArray(job.tags) ? job.tags.join(', ') : '',
      industry: job.industry || '',
    };
  };

  const generateMetaDescription = () => {
    if (!job) return '';
    return `Вакансія: ${job.title} в ${job.city}. Зарплата: ${job.salary}. ${job.schedule}. Роботодавець: ${job.company || 'Прямий роботодавець'}. ${job.experience ? `Досвід: ${getExperienceLabel(job.experience)}. ` : ''}${job.housing ? `Житло: ${getHousingLabel(job)}. ` : ''}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
        <p className="text-sm font-bold text-slate-500">
          Завантаження вакансії...
        </p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-red-50 text-red-500 ring-1 ring-red-100">
          <AlertCircle size={34} />
        </div>
        <h2 className="text-2xl font-black text-slate-950">
          Вакансію не знайдено
        </h2>
        <p className="max-w-md text-sm leading-6 text-slate-500">
          Можливо, її було видалено або термін дії минув
        </p>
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

  const saved = isSaved(job.id);
  const isTopJob =
    job?.is_top === true &&
    job?.top_at &&
    Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;
  const detailTags = getJobTags(job);

  const isVipJobDetail = job?.isVip === true || job?.is_vip === true;

  return (
    <>
      <Helmet>
        <title>
          {job.title} — робота в {job.city} для українців | Robota-CZ
        </title>
        <meta name="description" content={generateMetaDescription()} />
        <meta
          name="keywords"
          content={`робота в Чехії, ${job.city}, ${job.title}, вакансії, працевлаштування, робота для українців, ${job.company || ''}, ${job.schedule || ''}`}
        />
        <link rel="canonical" href={`https://robota-cz.cz/job/${job.id}`} />
        <meta
          property="og:title"
          content={`${job.title} — робота в ${job.city} для українців | Robota-CZ`}
        />
        <meta
          property="og:description"
          content={generateMetaDescription().substring(0, 300)}
        />
        <meta property="og:type" content="website" />
        <meta
          property="og:url"
          content={`https://robota-cz.cz/job/${job.id}`}
        />
        <meta property="og:site_name" content="Robota-CZ" />
        {job.image_url && <meta property="og:image" content={job.image_url} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content={`${job.title} — робота в ${job.city} для українців`}
        />
        <meta
          name="twitter:description"
          content={generateMetaDescription().substring(0, 200)}
        />
        {job.image_url && <meta name="twitter:image" content={job.image_url} />}
        <meta name="robots" content="index, follow" />
        <meta name="language" content="ukrainian" />
        <meta name="author" content={job.company || 'Robota-CZ'} />
        <script type="application/ld+json">
          {JSON.stringify(generateJobSchema())}
        </script>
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
              <DetailCard
                className={
                  isVipJobDetail
                    ? `
relative
overflow-hidden
border border-amber-200/70

bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.22),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(249,115,22,0.14),transparent_24%),linear-gradient(180deg,rgba(255,251,235,0.98),rgba(255,247,237,0.96))]

shadow-[0_24px_70px_rgba(245,158,11,0.18)]

before:absolute
before:inset-0
before:bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.16),transparent)]
before:animate-[shine_7s_linear_infinite]
`
                    : 'relative'
                }
              >
                {isVipJobDetail && (
                  <>
                    <div className="pointer-events-none absolute inset-0 rounded-[28px] ring-1 ring-amber-300/40" />

                    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

                    <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-amber-300/20 blur-3xl" />

                    <div className="pointer-events-none absolute -left-16 bottom-0 h-40 w-40 rounded-full bg-orange-300/15 blur-3xl" />

                    <div className="pointer-events-none absolute right-5 top-5 text-amber-300 animate-pulse">
                      ✦
                    </div>
                  </>
                )}

                {job.image_url && (
                  <div className="-mx-4 -mt-4 mb-4 overflow-hidden rounded-t-[26px] bg-slate-100 max-[380px]:-mx-3.5 max-[380px]:-mt-3.5 sm:-mx-6 sm:-mt-6">
                    <img
                      src={job.image_url}
                      alt={job.title || 'Фото вакансії'}
                      className="h-52 w-full object-cover sm:h-72 lg:h-80"
                      loading="lazy"
                    />
                  </div>
                )}

                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      {isVipJobDetail ? (
                        <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-white/70 px-4 py-2 backdrop-blur-xl shadow-[0_10px_30px_rgba(245,158,11,0.18)]">
                          <div className="relative flex h-2.5 w-2.5">
                            <div className="absolute inset-0 animate-ping rounded-full bg-amber-400 opacity-75" />
                            <div className="relative h-2.5 w-2.5 rounded-full bg-amber-500" />
                          </div>

                          <Crown size={14} className="text-amber-600" />

                          <span className="text-[11px] font-black uppercase tracking-[0.12em] text-amber-700">
                            Premium вакансія
                          </span>
                        </div>
                      ) : (
                        <>
                          {isTopJob && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-white shadow-[0_10px_24px_rgba(16,185,129,0.28)]">
                              <ChevronUp size={13} />
                              TOP
                            </span>
                          )}
                          {(job.views || 0) >= 350 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-white shadow-[0_10px_24px_rgba(249,115,22,0.24)]">
                              <Flame size={13} />
                              HOT
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <h1
                      className={`break-words text-[25px] font-black leading-tight tracking-[-0.045em] max-[380px]:text-[22px] sm:text-4xl ${isVipJobDetail ? 'text-amber-900' : 'text-slate-950'}`}
                    >
                      {job.title} в {job.city}
                    </h1>

                    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-slate-500">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <Building2
                          size={15}
                          className="shrink-0 text-slate-400"
                        />
                        <span className="truncate text-slate-700">
                          {job.company || 'Роботодавець'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <ActionIconButton
                      onClick={handleToggleSaved}
                      active={saved}
                      tone="red"
                      title="Зберегти"
                    >
                      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
                    </ActionIconButton>
                    <ActionIconButton
                      onClick={() => setIsShareModalOpen(true)}
                      title="Поділитись вакансією"
                      tone="blue"
                    >
                      <Share2 size={18} />
                    </ActionIconButton>
                    <ActionIconButton
                      onClick={() => setIsReportModalOpen(true)}
                      title="Поскаржитись на вакансію"
                      tone="red"
                    >
                      <Flag size={18} />
                    </ActionIconButton>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200/70 pb-5">
                  <IconPill icon={MapPin}>
                    {job.city || 'Місто не вказано'}
                  </IconPill>
                  {job.industry && (
                    <IconPill icon={Briefcase}>
                      {getIndustryLabel(job.industry)}
                    </IconPill>
                  )}
                  {job.schedule && (
                    <IconPill icon={Clock}>{job.schedule}</IconPill>
                  )}
                  <IconPill
                    icon={Calendar}
                    tone={
                      formatJobDate(job.created_at) === 'Сьогодні'
                        ? 'green'
                        : 'slate'
                    }
                  >
                    {formatJobDate(job.created_at)}
                  </IconPill>
                  <IconPill icon={Eye}>{job.views ?? 0}</IconPill>
                </div>

                <div className="mt-5 flex flex-col gap-4">
                  <div
                    className={`inline-flex max-w-full flex-col items-start gap-1 rounded-[24px] border p-4 shadow-[0_18px_40px_rgba(245,158,11,0.14)] sm:self-start ${
                      isVipJobDetail
                        ? 'border-amber-300/60 bg-gradient-to-br from-amber-50 to-orange-50'
                        : 'border-emerald-200 bg-emerald-50/80'
                    }`}
                  >
                    <div
                      className={`flex min-w-0 items-center gap-2 ${isVipJobDetail ? 'text-amber-700' : 'text-emerald-700'}`}
                    >
                      <Banknote size={21} className="shrink-0" />
                      <span
                        className={`break-words text-xl font-black tracking-[-0.035em] max-[380px]:text-lg sm:text-2xl ${
                          isVipJobDetail ? 'text-amber-900' : ''
                        }`}
                      >
                        {getSalaryDisplay()}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold tracking-wide ${
                        isVipJobDetail
                          ? 'text-amber-700/80'
                          : 'text-emerald-700/70'
                      }`}
                    >
                      Вказана роботодавцем зарплата
                    </span>
                  </div>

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
                        <span className="block text-base font-black text-slate-950">
                          Калькулятор зарплати
                        </span>
                        <span className="block text-xs font-semibold text-slate-500">
                          Порахуйте під свій графік
                        </span>
                      </span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-slate-400 transition ${isCalcOpen ? 'rotate-180 text-emerald-600' : ''}`}
                      />
                    </button>

                    {isCalcOpen && (
                      <div className="mt-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <label className="grid gap-1.5">
                            <span className="text-xs font-bold text-slate-500">
                              Ставка за годину
                            </span>
                            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                              <input
                                type="number"
                                min="0"
                                value={calcRate}
                                onChange={(e) => setCalcRate(e.target.value)}
                                placeholder="180"
                                className="w-full bg-transparent text-base font-black text-slate-900 outline-none"
                              />
                              <b className="text-xs text-emerald-700">Kč</b>
                            </div>
                          </label>

                          <label className="grid gap-1.5">
                            <span className="text-xs font-bold text-slate-500">
                              Годин на день
                            </span>
                            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                              <input
                                type="number"
                                min="1"
                                max="24"
                                value={calcHours}
                                onChange={(e) =>
                                  setCalcHours(
                                    Math.min(
                                      24,
                                      Math.max(1, Number(e.target.value)),
                                    ),
                                  )
                                }
                                placeholder="8"
                                className="w-full bg-transparent text-base font-black text-slate-900 outline-none"
                              />
                              <b className="text-xs text-emerald-700">год</b>
                            </div>
                          </label>

                          <label className="grid gap-1.5">
                            <span className="text-xs font-bold text-slate-500">
                              Днів на тиждень
                            </span>
                            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                              <input
                                type="number"
                                min="1"
                                max="7"
                                value={calcDays}
                                onChange={(e) =>
                                  setCalcDays(
                                    Math.min(
                                      7,
                                      Math.max(1, Number(e.target.value)),
                                    ),
                                  )
                                }
                                placeholder="5"
                                className="w-full bg-transparent text-base font-black text-slate-900 outline-none"
                              />
                              <b className="text-xs text-emerald-700">днів</b>
                            </div>
                          </label>
                        </div>

                        <div className="mt-4 flex flex-col gap-1 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <span className="text-sm font-bold text-slate-500">
                            Орієнтовно за місяць
                          </span>
                          <strong className="text-2xl font-black tracking-[-0.04em] text-emerald-700">
                            {formatNumber(monthlySalaryEstimate)} Kč
                          </strong>
                        </div>

                        <p className="mt-2 text-xs leading-5 text-slate-400">
                          Розрахунок приблизний: ставка × години × дні × 4.33
                          тижня.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {detailTags.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {detailTags.map((tag, i) => (
                      <span
                        key={`${tag.label}-${i}`}
                        className={`inline-flex max-w-full items-center rounded-full border px-3 py-1.5 text-xs font-bold ${
                          tag.color === 'green'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : tag.color === 'amber'
                              ? 'border-orange-200 bg-orange-50 text-orange-700'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        <span className="break-normal leading-snug">
                          {tag.label}
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
                  <SectionTitle icon={FileText}>Деталі вакансії</SectionTitle>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoRow
                      icon={Shield}
                      label="Тип контракту"
                      value={
                        job.contractType || job.contract_type
                          ? getContractLabel(
                              job.contractType || job.contract_type,
                            )
                          : ''
                      }
                    />
                    <InfoRow
                      icon={Building2}
                      label="Тип роботодавця"
                      value={
                        job.workType || job.work_type
                          ? getWorkTypeLabel(job.workType || job.work_type)
                          : ''
                      }
                    />
                    <InfoRow
                      icon={GraduationCap}
                      label="Досвід"
                      value={
                        job.experience ? getExperienceLabel(job.experience) : ''
                      }
                    />
                    <InfoRow
                      icon={Languages}
                      label="Мова"
                      value={job.language ? getLanguageLabel(job.language) : ''}
                    />
                    <InfoRow
                      icon={Home}
                      label="Житло"
                      value={job.housing ? getHousingLabel(job) : ''}
                    />
                    <InfoRow
                      icon={Shield}
                      label="Медстраховка"
                      value={
                        job.medical_insurance !== null &&
                        job.medical_insurance !== undefined
                          ? getBooleanLabel(job.medical_insurance, 'Є', 'Немає')
                          : ''
                      }
                    />
                    <InfoRow
                      icon={DollarSign}
                      label="Аванси"
                      value={
                        job.advances !== null && job.advances !== undefined
                          ? getBooleanLabel(job.advances, 'Є', 'Немає')
                          : ''
                      }
                    />
                    <InfoRow
                      icon={Users}
                      label="Для кого"
                      value={
                        job.gender_audience
                          ? getGenderAudienceLabel(job.gender_audience)
                          : ''
                      }
                    />
                    {job.remote && (
                      <InfoRow
                        icon={Globe}
                        label="Формат"
                        value="Віддалена робота"
                      />
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
                  <SectionTitle icon={Info}>Опис вакансії</SectionTitle>

                  <div className="prose prose-slate max-w-none prose-p:my-3 prose-p:text-sm prose-p:leading-7 prose-p:text-slate-600 prose-strong:text-slate-950 max-[380px]:prose-p:text-[13px]">
                    {job.description && job.description.length > 0 ? (
                      job.description.split('\n').map((line, i) => {
                        if (
                          line.startsWith("Обов'язки:") ||
                          line.startsWith('Вимоги:') ||
                          line.startsWith('Умови:')
                        ) {
                          return (
                            <strong
                              key={i}
                              className="mt-4 block text-base font-black text-slate-950 first:mt-0"
                            >
                              {line}
                            </strong>
                          );
                        }
                        if (line.startsWith('•')) {
                          return (
                            <li
                              key={i}
                              className="ml-5 text-sm leading-7 text-slate-600"
                            >
                              {line.replace('•', '').trim()}
                            </li>
                          );
                        }
                        if (line.trim() === '') return <br key={i} />;
                        return <p key={i}>{line}</p>;
                      })
                    ) : (
                      <p className="rounded-2xl bg-white p-4 text-center text-sm font-bold text-slate-400">
                        Опис відсутній
                      </p>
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
                    <p className="text-sm font-black text-amber-900">
                      Контакти доступні тільки зареєстрованим користувачам
                    </p>
                    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-amber-700">
                      Увійдіть в акаунт, щоб побачити телефон та інші контакти
                      роботодавця
                    </p>
                    <button
                      type="button"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
                      onClick={() => {
                        if (onLoginClick) onLoginClick();
                        else
                          showToast(
                            '🔐 Будь ласка, увійдіть в акаунт',
                            'info',
                            3000,
                          );
                      }}
                    >
                      Увійти в акаунт
                    </button>
                  </div>
                ) : job.contacts && job.contacts.length > 0 ? (
                  <>
                    <div className="grid gap-2">
                      {job.contacts.map((contact, i) => (
                        <ContactButton
                          key={i}
                          contact={contact}
                          onClick={handleContactClick}
                          getContactIcon={getContactIcon}
                          getContactLabel={getContactLabel}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
                      onClick={() => setShowApplyModal(true)}
                    >
                      <Send size={17} />
                      Відгукнутись
                    </button>

                    <p className="mt-3 text-center text-[11px] font-semibold text-slate-400">
                      Натисніть на контакт для звʼязку
                    </p>

                    <a
                      href="https://t.me/robotaczcz2"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-sky-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(14,165,233,0.24)] transition hover:-translate-y-0.5"
                    >
                      <Send size={17} fill="currentColor" />
                      Більше вакансій в Telegram
                    </a>
                  </>
                ) : (
                  <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm font-bold text-slate-400">
                    Контакти не додані
                  </p>
                )}
              </DetailCard>

              <DetailCard>
  <SectionTitle icon={Users}>Роботодавець</SectionTitle>

  <Link
    to={`/profile/${employer?.id || job.user_id}`}
    className="group flex min-w-0 items-center gap-3 rounded-[24px] border border-slate-200 bg-white/70 p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/50"
  >
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-xl font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.22)]">
      {employer?.avatar_url ? (
        <img
          src={employer.avatar_url}
          alt={employer.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{employer?.name?.charAt(0) || '?'}</span>
      )}
    </div>

    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <div className="truncate text-sm font-black text-slate-950">
          {employer?.name || 'Користувач'}
        </div>
        {employer?.isVerifiedEmployer && ( <div className=" group relative inline-flex items-center overflow-hidden rounded-full border border-emerald-300/30 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-2.5 py-1 shadow-[0_6px_18px_rgba(16,185,129,0.25)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_10px_24px_rgba(16,185,129,0.35)] " title="Перевірений роботодавець" > {/* Shine effect */} <div className=" absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 " > <div className=" absolute -inset-[120%] animate-[spin_5s_linear_infinite] bg-[conic-gradient(from_0deg,transparent,rgba(255,255,255,0.35),transparent)] " /> </div> <div className="relative z-10 flex items-center gap-1"> <ShieldCheck size={12} className="text-white drop-shadow-sm" strokeWidth={2.7} /> <span className=" text-[10px] font-black tracking-wide text-white " > Перевірений </span> </div> </div> )}
      </div>
      <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
        <Star
          size={12}
          fill={employer?.rating > 0 ? '#EF9F27' : 'none'}
          color="#EF9F27"
        />
        <span>
          {employer?.rating > 0
            ? employer.rating.toFixed(1)
            : 'Немає відгуків'}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
        <Calendar size={11} />
        <span className="truncate">
          {employer?.joined_date && formatDate(employer.joined_date)
            ? `на сайті з ${formatDate(employer.joined_date)}`
            : 'Новий користувач'}
        </span>
      </div>
    </div>
  </Link>
</DetailCard>
            </aside>
          </div>

          <div className="mt-6">
            <SimilarJobs jobs={similarJobs} currentJobId={job.id} />
          </div>
        </div>

        {showApplyModal && (
          <div
            className="fixed inset-0 z-[2100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setShowApplyModal(false)}
          >
            <div
              className="max-h-[92dvh] w-full max-w-[480px] overflow-hidden rounded-t-[30px] border border-white/80 bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.22)] sm:rounded-[30px] sm:shadow-[0_30px_90px_rgba(15,23,42,0.24)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-4">
                <h3 className="text-lg font-black tracking-[-0.03em] text-slate-950">
                  Відгукнутись на вакансію
                </h3>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
                  onClick={() => setShowApplyModal(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[calc(92dvh-76px)] overflow-y-auto p-4">
                <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                  <strong className="font-black text-slate-950">
                    {job.title}
                  </strong>{' '}
                  — {job.company}, {job.city}
                </div>

                <div className="grid gap-3">
                  <input
                    type="text"
                    placeholder="Ваше ім'я *"
                    value={applyForm.name}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, name: e.target.value })
                    }
                    className="min-h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />

                  <input
                    type="tel"
                    placeholder="Номер телефону *"
                    value={applyForm.phone}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, phone: e.target.value })
                    }
                    className="min-h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />

                  <div>
                    <label className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      Як з вами зв'язатись?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <MethodButton
                        active={applyForm.contactMethod === 'phone'}
                        method="phone"
                        onClick={() =>
                          setApplyForm({ ...applyForm, contactMethod: 'phone' })
                        }
                      >
                        <Phone size={14} /> Телефон
                      </MethodButton>
                      <MethodButton
                        active={applyForm.contactMethod === 'whatsapp'}
                        method="whatsapp"
                        onClick={() =>
                          setApplyForm({
                            ...applyForm,
                            contactMethod: 'whatsapp',
                          })
                        }
                      >
                        <MessageCircle size={14} /> WhatsApp
                      </MethodButton>
                      <MethodButton
                        active={applyForm.contactMethod === 'viber'}
                        method="viber"
                        onClick={() =>
                          setApplyForm({ ...applyForm, contactMethod: 'viber' })
                        }
                      >
                        <MessageSquare size={14} /> Viber
                      </MethodButton>
                      <MethodButton
                        active={applyForm.contactMethod === 'telegram'}
                        method="telegram"
                        onClick={() =>
                          setApplyForm({
                            ...applyForm,
                            contactMethod: 'telegram',
                          })
                        }
                      >
                        <Send size={14} /> Telegram
                      </MethodButton>
                    </div>
                  </div>

                  <textarea
                    placeholder="Додаткове повідомлення (необов'язково)"
                    rows={3}
                    value={applyForm.message}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, message: e.target.value })
                    }
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />

                  <button
                    type="button"
                    onClick={handleSubmitApplication}
                    disabled={isSubmitting}
                    className="min-h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    {isSubmitting ? 'Відправляється...' : 'Надіслати відгук'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          targetType="job"
          targetId={job.id}
          targetTitle={job.title}
        />

        <ShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          title={job?.title}
          description="Поділись вакансією або скопіюй посилання"
          modalTitle="Поділитися вакансією"
          url={
            job?.id
              ? `https://robota-cz.cz/job/${job.id}`
              : window.location.href
          }
        />
      </main>
    </>
  );
}

export default JobDetail;
