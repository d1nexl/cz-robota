// update APP.jsx
import { Suspense, useState, useEffect, useCallback } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import Header from './components/Header';
import MobileTabBar from './components/MobileTabBar';
import Hero from './components/Hero';
import Filters from './components/Filters';
import JobList from './components/JobList';
import ResumeList from './components/ResumeList';
import { supabase } from './lib/supabase';
import { SavedJobsProvider } from '../src/components/contexts/SavedJobsContext';
import { AuthProvider, useAuth } from '../src/components/contexts/AuthContext';
import { JobsProvider } from '../src/components/contexts/JobsContext';
import { ResumesProvider } from '../src/components/contexts/ResumesContext';
import { EMPTY_FILTERS } from './utils/jobFilters';
import { ADD_JOB_PATH } from './data/addJob';
import { OFFER_PATH } from './utils/jobOffer';
import { readJobDraft } from './utils/jobDraft';
import Snow from './components/Snow';
import { SnowButton } from './components/SnowSwitch';
import { ToastProvider, useToast } from './components/ToastContainer';
import CampaignTracker from './components/CampaignTracker';
import TelegramPopup from './components/TelegramPopup';
import { HelmetProvider } from 'react-helmet-async';
import SEOText from './components/SEOText';
import './App.css';
import NotFound from './components/NotFound';
import SEO from './components/SEO';
import { STATIC_PAGES, LEGACY_REDIRECTS, isNoindexPath } from './seo/config';
import ScrollToTop from './components/ScrollToTop';
import GigList from './components/GigList';
import { GigsProvider } from './components/contexts/GigsContext';
import { AnimatePresence } from 'framer-motion';
import DetailOverlay from './components/DetailOverlay';
import useCardGlow from './utils/useCardGlow';
import { Once, PageLoading, lazyPart, useIdle, usePreload } from './utils/lazyPart';

// Головна вантажиться одразу, решта сторінок і вікон окремими файлами
const AdminPanel = lazyPart(() => import('./components/Admin/AdminPanel'));
const JobDetail = lazyPart(() => import('./components/JobDetail'), { soon: true });
const ResumeDetail = lazyPart(() => import('./components/ResumeDetail'));
const SavedJobs = lazyPart(() => import('./components/SavedJobs'));
const AuthModal = lazyPart(() => import('./components/Auth/AuthModal'), { soon: true });
const AddJobPage = lazyPart(() => import('./components/AddJobPage'));
const OfferPage = lazyPart(() => import('./components/OfferPage'));
const FAQ = lazyPart(() => import('./components/FAQ'));
const PostModal = lazyPart(() => import('./components/PostModal'), { soon: true });
const Profile = lazyPart(() => import('./components/Profile'));
const MyJobs = lazyPart(() => import('./components/MyJobs'));
const SupportPage = lazyPart(() => import('./components/SupportPage'));
const EmployerApplications = lazyPart(() => import('./components/EmployerApplications'));
const LegalPages = lazyPart(() => import('./components/LegalPages'));
const SettingsModal = lazyPart(() => import('./components/SettingsModal'));
const RoleSelectionModal = lazyPart(() => import('./components/Auth/RoleSelectionModal'));
const MyApplications = lazyPart(() => import('./components/MyApplications'));
const MarketInsights = lazyPart(() => import('./components/MarketInsights'));
const ResetPasswordPage = lazyPart(() => import('./components/ResetPasswordPage'));
const CityPage = lazyPart(() => import('./components/CityPage'));
const JobsListingPage = lazyPart(() => import('./components/JobsListingPage'));
const AIAssistant = lazyPart(() => import('./components/AIAssistant'));
const GigDetail = lazyPart(() => import('./components/GigDetail'));

// Базові SEO-теги для кожного маршруту.
// Сторінки з власним <SEO> (головна, вакансії, міста, категорії) перевизначають їх.
function RouteSEO() {
  const { pathname } = useLocation();
  const page = pathname !== '/' ? STATIC_PAGES[pathname] : null;
  if (page) {
    return <SEO title={page.title} description={page.description} path={pathname} />;
  }
  if (isNoindexPath(pathname)) {
    return <SEO title="Robota-CZ — робота в Чехії для українців" noindex />;
  }
  return <SEO />;
}

// Старі адреси /category/* → нові сторінки /jobs/*
function LegacyRedirect() {
  const { pathname } = useLocation();
  const target = LEGACY_REDIRECTS[pathname];
  return target ? <Navigate to={target} replace /> : <NotFound />;
}

// Компонент завантаження
function LoadingScreen() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#ffffff',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
      }}
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background:
            'conic-gradient(from 0deg, #ffd75e, #047857, #0b7285, #ffd75e)',
          animation: 'rotate 1s linear infinite',
          marginBottom: '24px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '4px',
            left: '4px',
            right: '4px',
            bottom: '4px',
            background: '#fff',
            borderRadius: '50%',
          }}
        />
      </div>

      <div
        style={{
          color: '#047857',
          fontSize: '16px',
          fontWeight: '500',
                    animation: 'pulse 1.5s ease-in-out infinite',
        }}
      >
        Завантаження
      </div>

      <style>{`
        @keyframes rotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function getVisitorId() {
  let visitorId = localStorage.getItem('visitor_id');

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem('visitor_id', visitorId);
  }

  return visitorId;
}

async function trackVisitDirect(pathname) {
  try {
    const visitorId = getVisitorId();

    const { error } = await supabase.from('page_visits').insert({
      visitor_id: visitorId,
      path: pathname,
      referrer: document.referrer || null,
      screen_size: `${window.innerWidth}x${window.innerHeight}`,
      user_agent: navigator.userAgent,
    });

    if (error) {
      console.error('Visit tracking error:', error);
    }
  } catch (error) {
    console.error('Visit tracking failed:', error);
  }
}

// Сюди повертає Google після входу
function AuthCallback() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!live) return;
      if (data?.session) showToast('Ви увійшли. Вітаємо!', 'success', 3500);
      else showToast('Вхід через Google не завершено. Спробуйте ще раз', 'warning', 5000);
      if (error) console.error('Google callback error:', error);
      const back = sessionStorage.getItem('after_login');
      sessionStorage.removeItem('after_login');
      navigate(data?.session && back?.startsWith('/') && !back.startsWith('//') ? back : '/', { replace: true });
    });
    return () => {
      live = false;
    };
  }, [navigate, showToast]);

  return <PageLoading />;
}

// Основний компонент з контентом (рендериться тільки коли isLoading = false)
function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  // Оголошення, відкрите зі списку, показуємо панеллю поверх сторінки зі списком
  const background = location.state?.backgroundLocation;
  const pageLocation = background || location;
  useCardGlow();
  const {
    user,
    setIsLoginOpen,
    setIsRegisterOpen,
    isRoleModalOpen,
    isLoginOpen,
    isRegisterOpen,
    setIsRoleModalOpen,
    logout,
    getUserRole,
    // setShowEmailConfirmationMessage,
    currentUser,
  } = useAuth();

  const { showToast } = useToast();
  const [listingType, setListingType] = useState('vacancy');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [isAdmin, setIsAdmin] = useState(false);
  // null: закрито, 'choose': вибір типу, 'job' або 'gig': одразу форма
  const [postWindow, setPostWindow] = useState(null);
  // Поля вакансії, які ШІ заповнив на сторінці для роботодавців
  const [postPrefill, setPostPrefill] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Вакансію заповнили без акаунта: після входу (або якщо передумали) повертаємо людину до неї
  const isAuthOpen = Boolean(isLoginOpen || isRegisterOpen);
  useEffect(() => {
    if (!isAuthOpen && readJobDraft()) setPostWindow('job');
  }, [isAuthOpen, user?.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      trackVisitDirect(location.pathname);
    }, 800);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    const checkAdmin = async () => {
      console.log('🔍 Checking admin for user:', user?.id);
      if (user?.id) {
        try {
          const { data, error } = await supabase
            .from('admins')
            .select('user_id')
            .eq('user_id', user.id)
            .single();
          console.log('🔍 Admin check result:', data, error);
          setIsAdmin(!!data);
        } catch (err) {
          console.error('Admin check error:', err);
          setIsAdmin(false);
        }
      } else {
        console.log('🔍 No user, setting isAdmin false');
        setIsAdmin(false);
      }
    };
    checkAdmin();
  }, [user?.id]);

  useEffect(() => {
    const attachCampaignToProfile = async () => {
      if (!user?.id) return;

      try {
        const lastCampaignCode = localStorage.getItem('last_campaign_code');
        if (!lastCampaignCode) return;

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, registration_campaign_code')
          .eq('id', user.id)
          .single();

        if (profileError || !profile) return;

        if (profile.registration_campaign_code) return;

        const { data: campaignLink } = await supabase
          .from('campaign_links')
          .select('campaign_code, channel, source_name')
          .eq('campaign_code', lastCampaignCode)
          .maybeSingle();

        const updatePayload = {
          registration_campaign_code: lastCampaignCode,
          registration_channel: campaignLink?.channel || null,
          registration_source_name: campaignLink?.source_name || null,
        };

        const { error: updateError } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', user.id);

        if (updateError) {
          console.error('Campaign attribution update error:', updateError);
          return;
        }

        console.log('✅ Registration campaign attached:', lastCampaignCode);
      } catch (error) {
        console.error('Campaign attribution error:', error);
      }
    };

    attachCampaignToProfile();
  }, [user?.id]);

  // Обробка підтвердження email
  // useEffect(() => {
  //   const handleEmailConfirmation = async () => {
  //     const hashParams = new URLSearchParams(window.location.hash.substring(1));
  //     const accessToken = hashParams.get("access_token");
  //     const refreshToken = hashParams.get("refresh_token");
  //     const type = hashParams.get("type");

  //     const searchParams = new URLSearchParams(window.location.search);
  //     const code = searchParams.get("code");

  //     if (accessToken && type === "email_confirmation") {
  //       try {
  //         const { data, error } = await supabase.auth.setSession({
  //           access_token: accessToken,
  //           refresh_token: refreshToken || "",
  //         });
  //         if (error) throw error;
  //         window.history.replaceState(
  //           {},
  //           document.title,
  //           window.location.pathname,
  //         );
  //         showToast(
  //           "✅ Email успішно підтверджено! Тепер ви можете увійти.",
  //           "success",
  //           6000,
  //         );
  //         setShowEmailConfirmationMessage(false);
  //         setTimeout(() => setIsLoginOpen(true), 500);
  //       } catch (error) {
  //         showToast(
  //           "Помилка підтвердження email. Спробуйте знову.",
  //           "error",
  //           5000,
  //         );
  //       }
  //       return;
  //     }

  //     if (code && !accessToken) {
  //       setTimeout(() => {
  //         showToast(
  //           "✅ Email успішно підтверджено! Тепер ви можете увійти.",
  //           "success",
  //           6000,
  //         );
  //         setShowEmailConfirmationMessage(false);
  //         window.history.replaceState(
  //           {},
  //           document.title,
  //           window.location.pathname,
  //         );
  //         setTimeout(() => setIsLoginOpen(true), 300);
  //       }, 1000);
  //     }
  //   };
  //   handleEmailConfirmation();
  // }, [setShowEmailConfirmationMessage, setIsLoginOpen, showToast]);

  // Автоматичне перемикання типу
  // useEffect(() => {
  //   const userRole = getUserRole();
  //   if (userRole === "employer") {
  //     setListingType("resume");
  //   } else if (userRole === "jobseeker") {
  //     setListingType("vacancy");
  //   }
  // }, [user, getUserRole]);

  // Скрол вверх
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pageLocation.pathname]);

  function handleSearch(query) {
    setSearchQuery(query);
    navigate('/');
    if (query.trim()) {
      showToast(`Пошук: "${query}"`, 'info', 2000);
    }
  }

  function handleReset() {
    setSearchQuery('');
    setFilters(EMPTY_FILTERS);
    showToast('Всі фільтри та пошук скинуто', 'info', 2000);
  }

  function handleHomeRefresh() {
    navigate('/');
    setRefreshKey((prev) => prev + 1);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  // Часткова зміна фільтрів з головного екрана. Галузь і житло є лише у вакансій.
  const handleFiltersPatch = (patch) => {
    if (patch.industries || patch.housing) setListingType('vacancy');
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const hasActiveFilters = Object.values(filters).some((arr) =>
    Array.isArray(arr) ? arr.length > 0 : arr !== null,
  );

  const handleLogout = () => {
    logout();
    showToast('Ви вийшли з акаунту', 'info', 2000);
    navigate('/');
  };

  const handlePublished = (type) => {
    if (type === 'job') window.dispatchEvent(new CustomEvent('refresh-jobs'));
    setRefreshKey((prev) => prev + 1);
    setListingType({ job: 'vacancy', resume: 'resume', gig: 'gigs' }[type]);
  };

  const scrollToListing = () => {
    setTimeout(() => {
      document
        .getElementById('listing')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleNavigate = (page, link, userId = null) => {
    console.log('🚀 handleNavigate called');
    console.log('🚀 page:', page);
    console.log('🚀 link:', link);

    if (page === 'profile') {
      navigate(userId ? `/profile/${userId}` : `/profile/${user?.id}`);
    } else if (page === 'saved') {
      navigate('/saved');
    } else if (page === 'faq') {
      navigate('/faq');
    } else if (page === 'home') {
      setListingType('vacancy');
      navigate('/');

      if (link === 'vacancies') {
        scrollToListing();
        return;
      }

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } else if (page === 'admin') {
      navigate('/admin');
    } else if (page === 'terms') {
      navigate('/terms');
    } else if (page === 'privacy') {
      navigate('/privacy');
    } else if (page === 'cookies') {
      navigate('/cookies');
    } else if (page === 'rules') {
      navigate('/rules');
    } else if (page === 'support') {
      navigate('/support');
    } else if (page === 'insights') {
      // ✅ ДОДАТИ ЦЕЙ РЯДОК
      navigate('/insights');
    } else if (page === 'gigs') {
      setListingType('gigs');
      navigate('/');
      scrollToListing();
    }
  };

  // Відкрити головну зі списком вакансій за готовими умовами
  const showJobs = (found) => {
    setSearchQuery('');
    setFilters({ ...EMPTY_FILTERS, ...found });
    handleNavigate('home', 'vacancies');
  };

  const idle = useIdle();
  usePreload(idle);

  const isHomePage = pageLocation.pathname === '/';
  const openLogin = useCallback(() => setIsLoginOpen(true), [setIsLoginOpen]);
  const goBack = useCallback(() => navigate(-1), [navigate]);
  const overlayDepth = location.state?.depth || 1;
  const closeOverlay = useCallback(
    () => navigate(-overlayDepth),
    [navigate, overlayDepth],
  );

  return (
    <div className="app">
      <Snow color="#bfe0f5" density={0.4} className="fixed inset-0 -z-10 max-md:hidden" />
      <CampaignTracker />

      <Header
        onNavigate={handleNavigate}
        currentPage={isHomePage ? 'home' : pageLocation.pathname.slice(1)}
        user={user}
        onLoginClick={() => setIsLoginOpen(true)}
        onRegisterClick={() => setIsRegisterOpen(true)}
        onLogout={handleLogout}
        onAddPostClick={() => setPostWindow('choose')}
        onSettingsClick={() => setIsSettingsOpen(true)}
        isAdmin={isAdmin}
        listingType={listingType}
      />

      <TelegramPopup />
      <SnowButton />

      <RouteSEO />

      <Suspense fallback={<PageLoading />}>
      <Routes location={pageLocation}>
        <Route
          path="/"
          element={
            <>
              <Hero
                filters={filters}
                searchQuery={searchQuery}
                onFiltersPatch={handleFiltersPatch}
                onSearch={handleSearch}
                onReset={handleReset}
                hasActiveFilters={hasActiveFilters}
              />
              <main id="listing" className="main">
  <Filters
    listingType={listingType}
    onListingTypeChange={setListingType}
    filters={filters}
    onFilterChange={setFilters}
  />
  {listingType === 'vacancy' && (
    <JobList
      filters={filters}
      searchQuery={searchQuery}
      onReset={handleReset}
    />
  )}
  {listingType === 'resume' && (
    <ResumeList
      filters={filters}
      searchQuery={searchQuery}
      refreshKey={refreshKey}
      onLoginClick={() => setIsLoginOpen(true)}
      onAddPostClick={() => setPostWindow('choose')}
    />
  )}
  {listingType === 'gigs' && (
    <GigList
      filters={filters}
      searchQuery={searchQuery}
      onAddPostClick={() => setPostWindow('gig')}
      onLoginClick={() => setIsLoginOpen(true)}
    />
  )}
</main>
              <SEOText />
            </>
          }
        />

        <Route path="/insights" element={<MarketInsights onShowJobs={showJobs} />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* РЕДИРЕКТИ */}
        <Route
          path="/tg"
          element={
            <Navigate to="/?campaign=telegram_work_cz_work_cz_346552" replace />
          }
        />
        <Route
          path="/vinegret"
          element={
            <Navigate
              to="/?campaign=telegram_t_me_vinegret_cz_vinegret_150924"
              replace
            />
          }
        />
        <Route
          path="/tg-outjob"
          element={
            <Navigate
              to="/?campaign=telegram_t_me_outjob_eujob_674852"
              replace
            />
          }
        />
        <Route
          path="/prace"
          element={
            <Navigate
              to="/?campaign=telegram_t_me_praga_chehiya_czech__533548"
              replace
            />
          }
        />
        <Route
          path="/gromada"
          element={
            <Navigate
              to="/?campaign=telegram_t_me_gromadacz_https_www_facebook_com_gromadacz_https_www_instagram_com_gromada_cz_gromada_048966"
              replace
            />
          }
        />

        <Route
          path="/job/:id/:slug?"
          element={<JobDetail onLoginClick={() => setIsLoginOpen(true)} />}
        />

        <Route path="/jobs/:profession" element={<JobsListingPage />} />
        <Route path="/jobs/:profession/:city" element={<JobsListingPage />} />
        <Route
          path="/jobs/:profession/:city/:filter"
          element={<JobsListingPage />}
        />

        <Route path="/city/:citySlug" element={<CityPage />} />
        <Route path="/category/:categorySlug" element={<LegacyRedirect />} />

        <Route
          path="/resume/:id"
          element={<ResumeDetail onLoginClick={() => setIsLoginOpen(true)} />}
        />
        <Route
          path="/saved"
          element={<SavedJobs onNavigate={handleNavigate} />}
        />
        <Route
          path={ADD_JOB_PATH}
          element={
            <AddJobPage
              onFill={(form) => {
                setPostPrefill(form);
                setPostWindow('job');
              }}
              onStart={() => setPostWindow('job')}
            />
          }
        />
        <Route
          path={`${OFFER_PATH}/:code`}
          element={
            <OfferPage
              onFill={(form) => {
                setPostPrefill(form);
                setPostWindow('job');
              }}
            />
          }
        />
        <Route path="/faq" element={<FAQ onShowJobs={showJobs} />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/terms" element={<LegalPages page="terms" onAddPost={() => setPostWindow('choose')} />} />
        <Route path="/privacy" element={<LegalPages page="privacy" onAddPost={() => setPostWindow('choose')} />} />
        <Route path="/cookies" element={<LegalPages page="cookies" onAddPost={() => setPostWindow('choose')} />} />
        <Route path="/rules" element={<LegalPages page="rules" onAddPost={() => setPostWindow('choose')} />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          path="/profile/:userId?"
          element={
            <Profile
              onNavigate={handleNavigate}
              onAddPostClick={() => setPostWindow('choose')}
              onSettingsClick={() => setIsSettingsOpen(true)}
              refreshKey={refreshKey}
            />
          }
        />

        <Route path="/applications/inbox" element={<EmployerApplications />} />
        <Route path="/applications/my" element={<MyApplications />} />
        <Route path="/my-jobs" element={<MyJobs onAddPost={() => setPostWindow('job')} />} />
        <Route path="/admin" element={<AdminPanel />} />

        <Route path="/gig/:id/:slug?" element={<GigDetail onLoginClick={() => setIsLoginOpen(true)} />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>

      <ScrollToTop />
      <Once when={idle}>
        <AIAssistant
          onAddPost={() => setPostWindow('choose')}
          onNavigate={handleNavigate}
          onShowAll={showJobs}
        />
      </Once>

      <AnimatePresence>
        {background && (
          <DetailOverlay
            key="detail"
            location={location}
            onBack={goBack}
            onClose={closeOverlay}
          >
            <Suspense fallback={<PageLoading />}>
            <Routes location={location} key={location.pathname}>
              <Route
                path="/job/:id/:slug?"
                element={<JobDetail inPanel onLoginClick={openLogin} />}
              />
              <Route
                path="/gig/:id/:slug?"
                element={<GigDetail inPanel onLoginClick={openLogin} />}
              />
              <Route
                path="/resume/:id"
                element={<ResumeDetail inPanel onLoginClick={openLogin} />}
              />
            </Routes>
            </Suspense>
          </DetailOverlay>
        )}
      </AnimatePresence>

      <Once when={Boolean(postWindow)}>
        <PostModal
          open={postWindow}
          prefill={postPrefill}
          onClose={() => {
            setPostWindow(null);
            setPostPrefill(null);
          }}
          onPublished={handlePublished}
        />
      </Once>
      <Once when={Boolean(isLoginOpen || isRegisterOpen)}>
        <AuthModal />
      </Once>
      <Once when={isRoleModalOpen}>
        <RoleSelectionModal
          isOpen={isRoleModalOpen && !postWindow}
          onClose={() => setIsRoleModalOpen(false)}
          onRoleSelected={() => {
            setListingType('vacancy');
          }}
        />
      </Once>
      <Once when={isSettingsOpen}>
        <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      </Once>

      <MobileTabBar
        pathname={pageLocation.pathname}
        listingType={listingType}
        user={user}
        onNavigate={handleNavigate}
        onAddPostClick={() => setPostWindow('choose')}
        onLoginClick={() => setIsLoginOpen(true)}
      />
    </div>
  );
}

function AppGate() {
  const { isLoading } = useAuth();

  useEffect(() => {
    console.log('🔄 AppGate - isLoading:', isLoading);
  }, [isLoading]);

  if (isLoading) {
    console.log('⏳ Showing loading screen...');
    return <LoadingScreen />;
  }

  return (
    <SavedJobsProvider>
      <JobsProvider>
        <ResumesProvider>
          <GigsProvider>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </GigsProvider>
        </ResumesProvider>
      </JobsProvider>
    </SavedJobsProvider>
  );
}

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppGate />
        </AuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
