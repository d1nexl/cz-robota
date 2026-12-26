import { useState, useEffect } from 'react';
import { Menu, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import AccountMenu from './AccountMenu';
import MobileMenu from './MobileMenu';
import NotificationBell from './NotificationBell';
import { HeaderSnow, LogoHat } from './Winter';

import logo from '../img/logo3.webp';

const navBtn = (active) =>
  `inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-base transition xl:px-4 ${
    active
      ? 'bg-[#D5F6E9] font-semibold text-emerald-800'
      : 'font-medium text-ink hover:bg-[#EAF8F2]'
  }`;

function Header({
  onNavigate,
  currentPage,
  user,
  onLoginClick,
  onRegisterClick,
  onLogout,
  onAddPostClick,
  onSettingsClick,
  isAdmin,
  listingType,
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [myApplicationsCount, setMyApplicationsCount] = useState(0);
  const [employerApplicationsCount, setEmployerApplicationsCount] = useState(0);
  const activeLink = currentPage === 'home' ? 'vacancies' : currentPage.split('/')[0];

  useEffect(() => {
    if (user?.id) {
      const fetchAvatar = async () => {
        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', user.id)
            .single();

          if (!error && data?.avatar_url) setAvatarUrl(data.avatar_url);
          else setAvatarUrl(null);
        } catch (err) {
          console.error('Error fetching avatar:', err);
        }
      };

      fetchAvatar();
    } else {
      setAvatarUrl(null);
    }

    const onAvatar = (event) => setAvatarUrl(event.detail);
    window.addEventListener('avatar-changed', onAvatar);
    return () => window.removeEventListener('avatar-changed', onAvatar);
  }, [user?.id]);

  useEffect(() => {
    const fetchApplicationCounts = async () => {
      if (!user?.id) {
        setMyApplicationsCount(0);
        setEmployerApplicationsCount(0);
        return;
      }

      try {
        const [
          { count: myCount, error: myError },
          { count: employerCount, error: employerError },
        ] = await Promise.all([
          supabase
            .from('job_applications')
            .select('*', { count: 'exact', head: true })
            .eq('applicant_id', user.id)
            .eq('status', 'pending'),

          supabase
            .from('job_applications')
            .select('*', { count: 'exact', head: true })
            .eq('employer_id', user.id)
            .eq('status', 'pending'),
        ]);

        if (myError)
          console.error('Error fetching my applications count:', myError);
        else setMyApplicationsCount(myCount || 0);

        if (employerError) {
          console.error(
            'Error fetching employer applications count:',
            employerError,
          );
        } else {
          setEmployerApplicationsCount(employerCount || 0);
        }
      } catch (error) {
        console.error('Error fetching application counts:', error);
      }
    };

    fetchApplicationCounts();
  }, [user?.id]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    handleScroll();

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAddPost = () => onAddPostClick();

  const handleSupport = () => onNavigate('support', 'support');
  const handleFaq = () => onNavigate('faq', 'faq');
  const handleAnalytics = () => onNavigate('insights', 'insights');
  const handleSaved = () => onNavigate('saved', 'saved');

  const handleProfile = () => onNavigate('profile', 'profile', user?.id);

  const handleEmployerApplications = () => navigate('/applications/inbox');

  const handleMyApplications = () => navigate('/applications/my');

  const handleMyJobs = () => navigate('/my-jobs');

  const handleSettings = () => onSettingsClick?.();

  const handleAdmin = () => onNavigate('admin', 'admin');

  const handleLogoClick = () => onNavigate('home', 'top');

  // Звичайний клік — наша логіка (SPA-навігація, скрол, вкладки),
  // Ctrl/Cmd/Shift/середня кнопка — стандартна поведінка посилання (нова вкладка).
  const linkClick = (handler) => (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    handler();
  };

  const handleVacanciesClick = () => onNavigate('home', 'vacancies');

  const account = {
    user,
    avatarUrl,
    isAdmin,
    sentCount: myApplicationsCount,
    inboxCount: employerApplicationsCount,
    go: {
      profile: handleProfile,
      saved: handleSaved,
      myJobs: handleMyJobs,
      myApplications: handleMyApplications,
      inbox: handleEmployerApplications,
      settings: handleSettings,
      support: handleSupport,
      admin: handleAdmin,
      logout: onLogout,
    },
  };

  return (
    <>
      <header
        className={`fixed left-1/2 z-[1000] flex h-[62px] w-[min(calc(100%-24px),1200px)] -translate-x-1/2 items-center justify-between gap-3 rounded-full pl-3.5 pr-2 backdrop-blur-xl transition-all duration-300 sm:h-[66px] sm:pl-5 ${
          isScrolled
            ? 'top-2 bg-white/95 shadow-[0_18px_44px_-22px_rgba(4,70,58,0.75)]'
            : 'top-3 bg-white/85 shadow-[0_14px_40px_-24px_rgba(4,90,72,0.6)] sm:top-[18px]'
        }`}
      >
        <HeaderSnow />
        <Link
          to="/"
          onClick={linkClick(handleLogoClick)}
          className="flex shrink-0 items-center gap-2 text-ink sm:gap-2.5"
          aria-label="Robota-CZ головна"
        >
          <span className="relative shrink-0">
            <img src={logo} alt="" className="h-9 w-auto sm:h-11" />
            <LogoHat />
          </span>
          <span className="whitespace-nowrap text-[18px] font-bold tracking-[-0.02em] sm:text-xl">
            Robota-CZ
          </span>
        </Link>

        <nav aria-label="Головне меню" className="hidden items-center gap-0.5 lg:flex">
          <Link
            to="/"
            className={navBtn(activeLink === 'vacancies' && listingType !== 'gigs')}
            onClick={linkClick(handleVacanciesClick)}
          >
            Вакансії
          </Link>
          <Link
            to="/"
            className={navBtn(activeLink === 'vacancies' && listingType === 'gigs')}
            onClick={linkClick(() => onNavigate('gigs', 'gigs'))}
          >
            Фушки
          </Link>
          <Link
            to="/insights"
            className={navBtn(activeLink === 'insights')}
            onClick={linkClick(handleAnalytics)}
          >
            Аналітика
          </Link>
          <Link
            to="/faq"
            className={navBtn(activeLink === 'faq')}
            onClick={linkClick(handleFaq)}
          >
            Питання
          </Link>
          <Link
            to="/rules"
            className={`${navBtn(['rules', 'terms', 'privacy', 'cookies'].includes(activeLink))} max-xl:hidden`}
            onClick={linkClick(() => onNavigate('rules', 'rules'))}
          >
            Правила
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 lg:gap-2.5">
          <a
            href="https://t.me/robotaczcz_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="grid h-11 w-11 place-items-center rounded-full bg-[#229ED9] text-white transition hover:bg-[#1b8bc0]"
            aria-label="Наш Telegram-бот"
            title="Наш Telegram Bot"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9.04 15.46l-.38 5.35c.54 0 .77-.23 1.05-.5l2.52-2.4 5.23 3.82c.96.53 1.64.25 1.9-.89l3.44-16.13.01-.01c.32-1.5-.54-2.08-1.48-1.73L1.4 9.6c-1.46.57-1.44 1.39-.25 1.76l4.93 1.54L17.3 6.1c.53-.33 1.01-.15.61.18" />
            </svg>
          </a>

          <NotificationBell user={user} />

          {!user && (
            <button
              type="button"
              onClick={onLoginClick}
              className="hidden min-h-11 rounded-full px-3.5 text-base font-medium text-ink transition hover:bg-[#EAF8F2] lg:inline-flex lg:items-center"
            >
              Увійти
            </button>
          )}

          {user && <AccountMenu {...account} />}

          <button
            type="button"
            onClick={handleAddPost}
            className="brand-gradient hidden h-[50px] items-center gap-2 whitespace-nowrap rounded-full px-5 font-semibold text-white transition hover:brightness-110 lg:inline-flex"
          >
            <Plus size={20} strokeWidth={2.2} />
            Дати оголошення
          </button>

          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full bg-[#EAF8F2] text-ink transition hover:bg-[#D5F6E9] lg:hidden"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Меню"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      <MobileMenu
        open={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        account={account}
        onLogin={onLoginClick}
        onRegister={onRegisterClick}
        onNavigate={onNavigate}
      />
    </>
  );
}

export default Header;
