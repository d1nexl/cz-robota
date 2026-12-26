// src/components/Gigs/GigDetail.jsx
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Crown,
  Eye,
  Flag,
  Flame,
  Globe,
  MapPin,
  Share2,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useToast } from './ToastContainer';
import { useAuth } from './contexts/AuthContext';
import { useGigs } from './contexts/GigsContext';
import { supabase } from '../lib/supabase';
import { getVisitorId } from '../utils/visitorId';
import { extractIdFromSlug } from '../components/utils/slugify';
import ReportModal from './ReportModal';
import ShareModal from './ShareModal';
import SEO from './SEO';
import NotFound from './NotFound';
import DetailSkeleton from './DetailSkeleton';
import CalendarLeaf from './CalendarLeaf';
import { useGoBack } from '../utils/useDetailLink';
import { dateRange, toDate } from '../utils/gigDates';
import { gigPay, parseSalary } from '../utils/salary';
import ActionBar from './detail/ActionBar';
import ContactCard from './detail/ContactCard';
import DetailCover from './detail/DetailCover';
import GigCalculator from './detail/GigCalculator';
import PersonCard from './detail/PersonCard';
import RichText from './detail/RichText';
import { CoverButton, Facts, SectionTitle, Tags, card } from './detail/parts';

const DAY = 24 * 60 * 60 * 1000;

function GigDetail({ onLoginClick, inPanel = false }) {
  const { id } = useParams();
  const goBack = useGoBack();
  const actualId = extractIdFromSlug(id) || id;
  const { gigs, getGigById } = useGigs();
  const { showToast } = useToast();
  const { user } = useAuth();
  // Зі списку фушка вже завантажена, тому показуємо її одразу
  const [gig, setGig] = useState(
    () => gigs?.find((item) => item.id === actualId) || null,
  );
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(!gig);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const incrementViewCount = async (itemId) => {
  try {
    const visitorId = getVisitorId();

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
        return false;
      }
      console.error('❌ Error inserting view:', insertError);
      throw insertError;
    }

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

  const generateMetaDescription = () => {
    if (!gig) return '';
    return `Фушка (підробіток): ${gig.title} в ${gig.city}. Оплата: ${gig.salary}. Період: ${formatDateRange()}. ${gig.description?.substring(0, 150)}`;
  };

  const isTopGig = gig?.is_top === true;
  const isVipGig = gig?.is_vip === true;

  if (loading) {
    return (
      <div className={inPanel ? '' : 'min-h-screen pt-10'}>
        <DetailSkeleton />
      </div>
    );
  }

  if (!gig) {
    return (
      <NotFound
        title="Фушку не знайдено"
        text="Можливо, її було видалено або термін дії минув."
      />
    );
  }

  const isHotGig = (gig.views || 0) >= 350;
  const start = toDate(gig.start_date);
  const end = toDate(gig.end_date);
  const days = start && end ? Math.max(1, Math.round((end - start) / DAY) + 1) : 1;
  const parsedPay = parseSalary(gig.salary);
  const hourlyRate =
    gig.salary_type === 'hour' || parsedPay.unit === 'hour'
      ? Number(String(gig.salary).replace(/\s/g, '').match(/\d+/)?.[0]) || 0
      : 0;

  const facts = [
    { icon: CalendarDays, label: 'Коли', value: dateRange(start, end), look: 'strong', wide: true },
    {
      icon: Wallet,
      label: 'Коли гроші',
      value: getPaymentTimingLabel(gig.payment_timing),
      look: ['immediate', 'next_day'].includes(gig.payment_timing) ? 'good' : 'plain',
    },
    {
      icon: Truck,
      label: 'Дорога',
      value: getTransportLabel(gig.transport),
      look: gig.transport === 'none' ? 'off' : 'good',
    },
    gig.remote && { icon: Globe, label: 'Формат', value: 'Віддалена робота' },
  ].filter((item) => item?.value);

  const login = () => {
    if (onLoginClick) onLoginClick();
    else showToast('🔐 Будь ласка, увійдіть в акаунт', 'info', 3000);
  };
  const showContacts = () =>
    document
      .getElementById('gig-contacts')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const pay = gigPay(gig);
  const Shell = inPanel ? 'div' : 'main';

  return (
    <>
      <SEO
        title={`${gig.title} — підробіток (фушка) в ${gig.city} | Robota-CZ`}
        description={generateMetaDescription().replace(/\s+/g, ' ').slice(0, 200)}
        path={`/gig/${gig.id}`}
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

          <div className="grid min-w-0 gap-4 pb-6 lg:grid-cols-[1fr_360px] xl:gap-6">
            <div className="grid min-w-0 content-start gap-4 xl:gap-5">
              <DetailCover
                vip={isVipGig}
                badge={
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <CalendarLeaf
                      date={start || end}
                      size="lg"
                      className="shadow-[0_12px_26px_-14px_rgba(4,60,60,0.8)]"
                    />
                    {isVipGig && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD75E] px-3 py-1.5 text-sm font-semibold text-ink">
                        <Crown size={15} />
                        Преміум
                      </span>
                    )}
                    {!isVipGig && isTopGig && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white">
                        <TrendingUp size={15} />
                        Топ
                      </span>
                    )}
                    {!isVipGig && isHotGig && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9480F] px-3 py-1.5 text-sm font-semibold text-white">
                        <Flame size={15} />
                        Популярна
                      </span>
                    )}
                  </div>
                }
                actions={
                  <>
                    <CoverButton label="Поділитись фушкою" onClick={() => setIsShareModalOpen(true)}>
                      <Share2 size={19} />
                    </CoverButton>
                    <CoverButton
                      label="Поскаржитись на фушку"
                      danger
                      onClick={() => setIsReportModalOpen(true)}
                    >
                      <Flag size={19} />
                    </CoverButton>
                  </>
                }
                title={`${gig.title} в ${gig.city}`}
                byline={gig.company || 'Роботодавець'}
                chips={[{ icon: MapPin, text: gig.city || 'Місто не вказано' }]}
                pay={pay}
                payNote="Оплату вказав автор"
                meta={
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={16} />
                      {formatJobDate(gig.created_at)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Eye size={16} />
                      {gig.views ?? 0}
                    </span>
                  </>
                }
              />

              <section className={card}>
                <SectionTitle>Умови</SectionTitle>
                <Facts items={facts} />
                <Tags tags={gig.tags} />
              </section>

              <section className={card}>
                <SectionTitle>Що робити</SectionTitle>
                <RichText text={gig.description} />
              </section>
            </div>

            <aside
              className={`grid content-start gap-4 lg:sticky lg:self-start xl:gap-5 ${inPanel ? 'lg:top-20' : 'lg:top-24'}`}
            >
              <ContactCard
                id="gig-contacts"
                contacts={gig.contacts}
                unlocked={Boolean(user)}
                onLogin={login}
                lockedText="Контакти бачать лише ті, хто увійшов в акаунт."
                channelText="Більше фушок у Telegram"
              />
              {hourlyRate > 0 && <GigCalculator key={gig.id} rate={hourlyRate} days={days} />}
              <PersonCard title="Хто шукає людей" person={employer} userId={gig.user_id} />
            </aside>
          </div>
        </div>

        {inPanel && (
          <ActionBar
            contacts={gig.contacts}
            unlocked={Boolean(user)}
            onLogin={login}
            onContacts={showContacts}
          />
        )}

        <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} targetType="gig" targetId={gig.id} targetTitle={gig.title} />
        <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title={gig?.title} modalTitle="Поділитися фушкою" url={gig?.id ? `https://robota-cz.cz/gig/${gig.id}` : window.location.href} />
      </Shell>
    </>
  );
}

export default GigDetail;