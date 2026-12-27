import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  CircleCheck,
  Clock,
  Crown,
  Eye,
  FileText,
  Flag,
  Flame,
  Globe,
  GraduationCap,
  Heart,
  House,
  Languages,
  MapPin,
  Share2,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useSavedJobs } from '../components/contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { useAuth } from '../components/contexts/AuthContext';
import { useJobs } from '../components/contexts/JobsContext';
import { supabase } from '../lib/supabase';
import { JOB_FIELDS } from '../utils/jobFields';
import { loadOwnContacts } from '../utils/contacts';
import { getVisitorId } from '../utils/visitorId';
import { extractIdFromSlug } from '../components/utils/slugify';
import SimilarJobs from './SimilarJobs';
import DetailSkeleton from './DetailSkeleton';
import { useGoBack } from '../utils/useDetailLink';
import SalaryCalculator from './SalaryCalculator';
import { formatKc, parseSalary, salaryParts } from '../utils/salary';
import Icon3D from './Icon3D';
import { industryLook } from '../utils/industryLook';
import { jobSource, withoutSource } from '../utils/jobSource';
import { getJobTags } from '../components/utils/getJobTags';
import ReportModal from './ReportModal';
import SEO from './SEO';
import NotFound from './NotFound';
import { jobMeta, buildJobPosting } from '../seo/config';
import ShareModal from './ShareModal';
import ActionBar from './detail/ActionBar';
import ApplyModal from './detail/ApplyModal';
import ContactCard from './detail/ContactCard';
import DetailCover from './detail/DetailCover';
import DetailPhoto from './detail/DetailPhoto';
import PersonCard from './detail/PersonCard';
import SourceCard from './detail/SourceCard';
import RichText from './detail/RichText';
import { CoverButton, Facts, SectionTitle, Tags, card } from './detail/parts';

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

// Теги, які повторюють умови з плиток, вдруге не показуємо
const KNOWN_TAG = /^(житло|без житла|медстрах|аванс|для (всіх|чоловіків|жінок)$)/i;

function JobDetail({ onLoginClick, inPanel = false }) {
  const { id } = useParams();
  const goBack = useGoBack();
  const actualId = extractIdFromSlug(id) || id;
  const { isSaved, toggleSaved } = useSavedJobs();
  const { jobs, getJobById } = useJobs();
  const { showToast } = useToast();
  const { user } = useAuth();
  // Зі списку вакансія вже завантажена, тому показуємо її одразу
  const [job, setJob] = useState(
    () => jobs?.find((item) => item.id === actualId) || null,
  );
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(!job);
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
        .select(JOB_FIELDS)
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
        .select('name')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        Object.assign(data, await loadOwnContacts(user.id));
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

      await supabase.functions.invoke('send-job-application-email', {
        body: { job, application },
      });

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
    const priceText = Number(housingPrice) > 0 ? formatKc(Number(housingPrice)) : `${housingPrice} Kč`;
    const periodLabel = pricePeriod === 'day' ? 'за добу' : 'за місяць';

    if (housing === 'provide') {
      if (paymentType === 'free') return 'Надається безкоштовно';
      if (paymentType === 'paid' && housingPrice) {
        return `Надається, ${priceText} ${periodLabel}`;
      }
      return 'Надається';
    }

    if (housing === 'help') return housingNote || 'Допомога з пошуком житла';
    if (housing === 'not') return 'Не надається';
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

  if (loading) {
    return (
      <div className={inPanel ? '' : 'min-h-screen pt-10'}>
        <DetailSkeleton />
      </div>
    );
  }

  if (!job) {
    return (
      <NotFound
        title="Вакансію не знайдено"
        text="Можливо, її було видалено або термін дії минув. Перегляньте інші актуальні вакансії."
      />
    );
  }

  const saved = isSaved(job.id);
  const isTopJob =
    job?.is_top === true &&
    job?.top_at &&
    Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;
  // У панелі під оголошенням уже є <main> сторінки зі списком
  const Shell = inPanel ? 'div' : 'main';

  const isVipJobDetail = job?.isVip === true || job?.is_vip === true;
  const jobSeo = jobMeta(job);

  const salary = salaryParts(job.salary);
  const parsedSalary = parseSalary(job.salary);
  const averageSalary =
    parsedSalary.from === null
      ? null
      : Math.round((parsedSalary.from + (parsedSalary.to ?? parsedSalary.from)) / 2);
  const rentPerMonth =
    job.housing === 'provide' && job.housing_payment_type === 'paid'
      ? Number(job.housing_price || 0) *
        (job.housing_price_period === 'day' ? 30 : 1)
      : 0;
  // Для місячної зарплати без ціни житла рахувати нічого
  const showCalculator =
    averageSalary !== null && (parsedSalary.unit === 'hour' || rentPerMonth > 0);

  const { icon: industryIcon, tone: industryTone } = industryLook(job.industry);
  const contract = job.contractType || job.contract_type;
  const workType = job.workType || job.work_type;
  const yesNo = (value, yes, no) => (value === true ? yes : value === false ? no : '');

  const housing = {
    icon: House,
    label: 'Житло',
    value: getHousingLabel(job),
    look: job.housing === 'provide' ? 'strong' : job.housing === 'help' ? 'good' : 'off',
  };
  const withHousing = job.housing === 'provide' || job.housing === 'help';

  const facts = [
    withHousing && { ...housing, wide: true },
    { icon: FileText, label: 'Договір', value: contract && getContractLabel(contract) },
    {
      icon: ShieldCheck,
      label: 'Медстраховка',
      value: yesNo(job.medical_insurance, 'Є', 'Немає'),
      look: job.medical_insurance ? 'good' : 'off',
    },
    {
      icon: Banknote,
      label: 'Аванси',
      value: yesNo(job.advances, 'Є', 'Немає'),
      look: job.advances ? 'good' : 'off',
    },
    { icon: Languages, label: 'Чеська мова', value: job.language && getLanguageLabel(job.language) },
    { icon: GraduationCap, label: 'Досвід', value: job.experience && getExperienceLabel(job.experience) },
    { icon: Users, label: 'Для кого', value: getGenderAudienceLabel(job.gender_audience) },
    { icon: Building2, label: 'Хто наймає', value: workType && getWorkTypeLabel(workType) },
    job.remote && { icon: Globe, label: 'Формат', value: 'Віддалена робота' },
    !withHousing && housing,
  ].filter((item) => item?.value);

  const shown = new Set(facts.map((item) => String(item.value).toLowerCase()));
  const extraTags = getJobTags(job)
    .map((tag) => tag.label?.trim())
    .filter((label) => label && !KNOWN_TAG.test(label) && !shown.has(label.toLowerCase()));

  const login = () => {
    if (onLoginClick) onLoginClick();
    else showToast('🔐 Будь ласка, увійдіть в акаунт', 'info', 3000);
  };
  // На вакансію служби зайнятості відгукнутись через сайт не можна: роботодавець відгуку не побачить
  const source = jobSource(job);
  const apply = user && !source ? () => setShowApplyModal(true) : undefined;
  const showContacts = () =>
    document
      .getElementById('job-contacts')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  return (
    <>
      <SEO
        title={jobSeo.title}
        description={jobSeo.description}
        path={`/job/${job.id}`}
        image={job.image_url || undefined}
        jsonLd={[
          buildJobPosting(job),
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Головна', item: 'https://robota-cz.cz/' },
              { '@type': 'ListItem', position: 2, name: job.title, item: `https://robota-cz.cz/job/${job.id}` },
            ],
          },
        ]}
      />

      <Shell
        className={
          inPanel
            ? 'px-3 pt-4 sm:px-6'
            : 'under-header min-h-screen bg-[linear-gradient(180deg,#BDF3E0_0,#F2FAF7_420px)] px-3 pb-8 pt-24 sm:px-6 sm:pt-28'
        }
      >
        <div className="mx-auto w-full max-w-[1200px]">
          {!inPanel && (
            <button
              type="button"
              onClick={goBack}
              className="back-btn mb-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-ink shadow-[0_6px_18px_-10px_rgba(4,90,72,0.5)] transition hover:text-emerald-700"
            >
              <ArrowLeft size={18} />
              Назад
            </button>
          )}

          <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_360px] xl:gap-6">
            <div className="grid min-w-0 content-start gap-4 xl:gap-5">
              <DetailCover
                vip={isVipJobDetail}
                badge={
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <span
                      className={`grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[24px] shadow-[0_12px_26px_-14px_rgba(4,60,60,0.8)] ${industryTone}`}
                    >
                      <Icon3D name={industryIcon} className="h-16 w-16" />
                    </span>
                    {isVipJobDetail && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD75E] px-3 py-1.5 text-sm font-semibold text-ink">
                        <Crown size={15} />
                        Преміум
                      </span>
                    )}
                    {!isVipJobDetail && isTopJob && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white">
                        <TrendingUp size={15} />
                        Топ
                      </span>
                    )}
                    {!isVipJobDetail && (job.views || 0) >= 350 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9480F] px-3 py-1.5 text-sm font-semibold text-white">
                        <Flame size={15} />
                        Популярна
                      </span>
                    )}
                  </div>
                }
                actions={
                  <>
                    <CoverButton
                      label={saved ? 'Видалити з обраного' : 'Зберегти'}
                      pressed={saved}
                      danger
                      onClick={handleToggleSaved}
                      className="heart-btn"
                    >
                      <Heart size={21} fill={saved ? 'currentColor' : 'none'} />
                    </CoverButton>
                    <CoverButton label="Поділитись вакансією" onClick={() => setIsShareModalOpen(true)}>
                      <Share2 size={19} />
                    </CoverButton>
                    <CoverButton
                      label="Поскаржитись на вакансію"
                      danger
                      onClick={() => setIsReportModalOpen(true)}
                    >
                      <Flag size={19} />
                    </CoverButton>
                  </>
                }
                title={`${job.title} в ${job.city}`}
                byline={job.company || 'Роботодавець'}
                chips={[
                  { icon: MapPin, text: job.city || 'Місто не вказано' },
                  job.industry && { icon: Briefcase, text: getIndustryLabel(job.industry) },
                  job.schedule && { icon: Clock, text: job.schedule },
                ].filter(Boolean)}
                pay={salary}
                payNote="Зарплату вказав роботодавець"
                meta={
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={16} />
                      {formatJobDate(job.created_at)}
                    </span>
                    {job.confirmed_at && (
                      <span className="inline-flex items-center gap-1.5">
                        <CircleCheck size={16} />
                        Актуальна, підтверджено {formatJobDate(job.confirmed_at).toLowerCase()}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Eye size={16} />
                      {job.views ?? 0}
                    </span>
                  </>
                }
              />

              {(facts.length > 0 || extraTags.length > 0) && (
                <section className={card}>
                  <SectionTitle>Умови</SectionTitle>
                  <Facts items={facts} />
                  <Tags tags={extraTags} />
                </section>
              )}

              <section className={card}>
                <SectionTitle>Про роботу</SectionTitle>
                <RichText text={withoutSource(job.description)} />
              </section>

              <DetailPhoto src={job.image_url} alt={job.title || 'Фото вакансії'} />
            </div>

            <aside
              className={`grid content-start gap-4 lg:sticky lg:self-start xl:gap-5 ${inPanel ? 'lg:top-20' : 'lg:top-24'}`}
            >
              <ContactCard
                id="job-contacts"
                contacts={job.contacts}
                unlocked={Boolean(user)}
                onLogin={login}
                lockedText="Контакти бачать лише ті, хто увійшов в акаунт."
                onApply={apply}
                channelText="Більше вакансій у Telegram"
              />

              {showCalculator && (
                <SalaryCalculator
                  key={job.id}
                  rate={parsedSalary.unit === 'hour' ? averageSalary : undefined}
                  monthly={parsedSalary.unit === 'month' ? averageSalary : null}
                  rent={rentPerMonth}
                  showRate={false}
                />
              )}

              {source ? (
                <SourceCard url={source.url} />
              ) : (
                <PersonCard title="Роботодавець" person={employer} userId={job.user_id} />
              )}
            </aside>
          </div>

          <div className="pb-6">
            <SimilarJobs jobs={similarJobs} currentJobId={job.id} />
          </div>
        </div>

        {inPanel && (
          <ActionBar
            contacts={job.contacts}
            unlocked={Boolean(user)}
            onLogin={login}
            onApply={apply}
            onContacts={showContacts}
          />
        )}

        <ApplyModal
          open={showApplyModal}
          onClose={() => setShowApplyModal(false)}
          job={job}
          form={applyForm}
          onChange={setApplyForm}
          onSubmit={handleSubmitApplication}
          isSubmitting={isSubmitting}
        />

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
          modalTitle="Поділитися вакансією"
          url={
            job?.id
              ? `https://robota-cz.cz/job/${job.id}`
              : window.location.href
          }
        />
      </Shell>
    </>
  );
}

export default JobDetail;
