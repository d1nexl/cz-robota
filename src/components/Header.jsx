import { useState, useEffect, useRef } from 'react';
import {
  User,
  Heart,
  LogOut,
  UserCircle,
  HelpCircle,
  PlusCircle,
  Menu,
  X,
  UserCheck,
  Shield,
  MessageSquare,
  Edit,
  Briefcase,
  MessageCircle,
  Inbox,
  BarChart3,
  TrendingUp,
  Send,
  BriefcaseBusiness,
  CircleHelp,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import NotificationBell from './NotificationBell';

import logo from '../img/logo3.png';

const navBtn = (active) =>
  [
    'group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-4 text-[14px] font-extrabold tracking-[-0.01em]',
    'transition-all duration-200 ease-out',
    active
      ? [
          'bg-white text-emerald-700',
          'ring-1 ring-emerald-100',
          'shadow-[0_10px_30px_rgba(16,185,129,0.14)]',
        ].join(' ')
      : [
          'text-slate-600',
          'hover:bg-white/90',
          'hover:text-slate-950',
          'hover:ring-1 hover:ring-slate-200',
          'hover:shadow-[0_10px_25px_rgba(15,23,42,0.06)]',
        ].join(' '),
  ].join(' ');

const addPostBtn =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-[14px] font-extrabold tracking-[-0.01em] text-white shadow-[0_14px_34px_rgba(16,185,129,0.22)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_18px_40px_rgba(16,185,129,0.28)] active:scale-[0.98]';

const menuItem = ({ danger = false, primary = false } = {}) =>
  [
    'group flex min-h-11 w-full items-center gap-3 rounded-2xl px-3.5 text-left text-sm font-bold transition',
    danger
      ? 'text-red-600 hover:bg-red-50'
      : primary
        ? 'text-emerald-700 hover:bg-emerald-50'
        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950',
  ].join(' ');

const mobileItem = (active) =>
  [
    'flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-extrabold transition',
    active
      ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100'
      : 'text-slate-700 hover:bg-slate-50',
  ].join(' ');

function CountBadge({ value }) {
  if (!value || value <= 0) return null;

  return (
    <span className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-2 text-[11px] font-black text-white shadow-[0_8px_18px_rgba(16,185,129,0.22)]">
      {value}
    </span>
  );
}

function Avatar({ user, avatarUrl, getInitials, size = 'md' }) {
  const sizes =
    size === 'lg'
      ? 'h-12 w-12 text-base'
      : size === 'sm'
        ? 'h-9 w-9 text-xs'
        : 'h-10 w-10 text-sm';

  return (
    <div
      className={`${sizes} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 font-black text-emerald-700 ring-1 ring-emerald-100`}
    >
      {user && avatarUrl ? (
        <img
          src={avatarUrl}
          alt={user.name || 'User'}
          className="h-full w-full object-cover"
        />
      ) : user ? (
        getInitials(user.name)
      ) : (
        <User size={size === 'sm' ? 18 : 20} />
      )}
    </div>
  );
}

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
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [myApplicationsCount, setMyApplicationsCount] = useState(0);
  const [employerApplicationsCount, setEmployerApplicationsCount] = useState(0);
  const [activeLink, setActiveLink] = useState(
    currentPage === 'home'
      ? 'vacancies'
      : currentPage === 'saved'
        ? 'saved'
        : currentPage === 'faq'
          ? 'faq'
          : currentPage === 'support'
            ? 'support'
            : 'vacancies',
  );

  const desktopProfileRef = useRef(null);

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
    if (currentPage === 'home') setActiveLink('vacancies');
    else if (currentPage === 'saved') setActiveLink('saved');
    else if (currentPage === 'faq') setActiveLink('faq');
    else if (currentPage === 'profile') setActiveLink('profile');
    else if (currentPage === 'my-applications')
      setActiveLink('applications-my');
    else if (currentPage === 'my-jobs') setActiveLink('my-jobs');
    else if (currentPage === 'admin') setActiveLink('admin');
    else if (currentPage === 'settings') setActiveLink('settings');
    else if (currentPage === 'terms') setActiveLink('terms');
    else if (currentPage === 'privacy') setActiveLink('privacy');
    else if (currentPage === 'cookies') setActiveLink('cookies');
    else if (currentPage === 'rules') setActiveLink('rules');
    else if (currentPage === 'support') setActiveLink('support');
    else if (currentPage === 'insights') setActiveLink('insights');
  }, [currentPage]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    handleScroll();

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) setIsMobileMenuOpen(false);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }

    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        desktopProfileRef.current &&
        !desktopProfileRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavigate = (page, link) => {
    setActiveLink(link);
    onNavigate(page, link);
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  const handleAddPost = () => {
    onAddPostClick();
    setActiveLink('add');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleLogin = () => {
    onLoginClick();
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleRegister = () => {
    onRegisterClick();
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleLogoutClick = async () => {
    try {
      await onLogout();
      setIsProfileMenuOpen(false);
      setIsMobileMenuOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSupport = () => handleNavigate('support', 'support');
  const handleFaq = () => handleNavigate('faq', 'faq');
  const handleAnalytics = () => handleNavigate('insights', 'insights');
  const handleRules = () => handleNavigate('rules', 'rules');
  const handleSaved = () => handleNavigate('saved', 'saved');

  const handleProfile = () => {
    setActiveLink('profile');
    onNavigate('profile', 'profile', user?.id);
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleEmployerApplications = () => {
    setActiveLink('applications-inbox');
    navigate('/applications/inbox');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleMyApplications = () => {
    setActiveLink('applications-my');
    navigate('/applications/my');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleMyJobs = () => {
    setActiveLink('my-jobs');
    navigate('/my-jobs');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleSettings = () => {
    if (onSettingsClick) onSettingsClick();

    setActiveLink('settings');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleAdmin = () => {
    setActiveLink('admin');
    onNavigate('admin', 'admin');
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleLogoClick = () => {
    setActiveLink('vacancies');
    onNavigate('home', 'top');
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  // Звичайний клік — наша логіка (SPA-навігація, скрол, вкладки),
  // Ctrl/Cmd/Shift/середня кнопка — стандартна поведінка посилання (нова вкладка).
  const linkClick = (handler) => (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    handler();
  };

  const handleVacanciesClick = () => {
    setActiveLink('vacancies');
    onNavigate('home', 'vacancies');
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  const getInitials = (name) => {
    if (!name) return '?';

    return name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <header
        className={[
          'fixed left-1/2 z-[1000] flex -translate-x-1/2 items-center justify-between border border-white/70 bg-white/80 shadow-[0_18px_55px_rgba(15,23,42,0.10)] backdrop-blur-2xl transition-all duration-300',
          isScrolled
            ? 'top-2 h-[66px] w-[min(calc(100%-16px),1320px)] rounded-[22px] bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.13)]'
            : 'top-3 h-[74px] w-[min(calc(100%-24px),1320px)] rounded-[26px]',
          'px-3 sm:px-4 lg:px-5',
        ].join(' ')}
      >
        <Link
          to="/"
          onClick={linkClick(handleLogoClick)}
          className="group flex min-w-0 items-center gap-2.5 transition hover:-translate-y-0.5 sm:gap-3"
          aria-label="Robota-CZ головна"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50 shadow-[0_10px_24px_rgba(16,185,129,0.12)] min-[360px]:h-10 min-[360px]:w-10 sm:h-12 sm:w-12">
            <img
              src={logo}
              alt="Robota CZ logo"
              className="h-full w-full object-contain"
            />
          </span>

          <span className="truncate text-[16px] font-black tracking-[-0.055em] text-slate-950 min-[360px]:text-[21px] sm:text-[28px]">
            Robota<span className="text-emerald-600">-CZ</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1.5 rounded-full border border-white/70 bg-white/75 p-1.5 shadow-[0_10px_40px_rgba(15,23,42,0.06)] backdrop-blur-xl lg:flex">
          <Link
            to="/"
            className={navBtn(activeLink === 'vacancies')}
            onClick={linkClick(handleVacanciesClick)}
          >
            <BriefcaseBusiness size={16} />
            <span>Вакансії</span>
          </Link>

          <Link
            to="/"
            className={navBtn(activeLink === 'gigs')}
            onClick={linkClick(() => handleNavigate('gigs', 'gigs'))}
          >
            <Zap size={16} />
            <span>Фушки</span>
          </Link>

          <button className={addPostBtn} onClick={handleAddPost}>
            <PlusCircle size={16} />
            <span>Дати оголошення</span>
          </button>

          <Link
            to="/faq"
            className={navBtn(activeLink === 'faq')}
            onClick={linkClick(handleFaq)}
          >
            <CircleHelp size={16} />
            <span>FAQ</span>
          </Link>

          <Link
            to="/terms"
            className={navBtn(activeLink === 'terms')}
            onClick={linkClick(() => handleNavigate('terms', 'terms'))}
          >
            <ShieldCheck size={16} />
            <span>Правила</span>
          </Link>

          <Link
            to="/insights"
            className={navBtn(activeLink === 'insights')}
            onClick={linkClick(handleAnalytics)}
          >
            <BarChart3 size={16} />
            <span>Аналітика</span>
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <a
            href="https://t.me/robotaczcz_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#7dd3fc] bg-[#229ED9] text-white shadow-[0_8px_22px_rgba(34,158,217,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:border-[#38bdf8] hover:bg-[#1d93d2] sm:h-11 sm:w-11"
            title="Наш Telegram Bot"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9.04 15.46l-.38 5.35c.54 0 .77-.23 1.05-.5l2.52-2.4 5.23 3.82c.96.53 1.64.25 1.9-.89l3.44-16.13.01-.01c.32-1.5-.54-2.08-1.48-1.73L1.4 9.6c-1.46.57-1.44 1.39-.25 1.76l4.93 1.54L17.3 6.1c.53-.33 1.01-.15.61.18" />
            </svg>
          </a>

          <NotificationBell user={user} />

          <div className="relative hidden lg:block" ref={desktopProfileRef}>
            <button
              type="button"
              className={[
                'flex h-11 w-11 items-center justify-center rounded-full border transition-all',
                isProfileMenuOpen
                  ? 'border-emerald-200 bg-emerald-50 shadow-[0_12px_26px_rgba(16,185,129,0.16)]'
                  : 'border-slate-200 bg-white/80 hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50',
              ].join(' ')}
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              aria-label="Профіль"
            >
              <Avatar
                user={user}
                avatarUrl={avatarUrl}
                getInitials={getInitials}
                size="sm"
              />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 top-[58px] z-[1200] max-h-[min(78vh,660px)] w-[310px] overflow-y-auto rounded-[28px] border border-slate-200/90 bg-white/95 p-2 shadow-[0_30px_80px_rgba(15,23,42,0.20)] backdrop-blur-2xl">
                {user ? (
                  <>
                    <div className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-slate-50 to-white p-3 ring-1 ring-slate-100">
                      <Avatar
                        user={user}
                        avatarUrl={avatarUrl}
                        getInitials={getInitials}
                        size="lg"
                      />

                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-slate-950">
                          {user.name}
                        </div>
                        <div className="truncate text-xs font-semibold text-slate-500">
                          {user.email}
                        </div>
                      </div>
                    </div>

                    <div className="px-3 pb-1 pt-4 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Основне
                    </div>

                    <button className={menuItem()} onClick={handleProfile}>
                      <UserCheck
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Мій профіль</span>
                    </button>

                    <button className={menuItem()} onClick={handleSaved}>
                      <Heart
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Обране</span>
                    </button>

                    <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

                    <div className="px-3 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Робота
                    </div>

                    <button className={menuItem()} onClick={handleMyJobs}>
                      <Briefcase
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Мої вакансії</span>
                    </button>

                    <button
                      className={menuItem({ primary: true })}
                      onClick={handleAddPost}
                    >
                      <PlusCircle size={17} />
                      <span>Дати оголошення</span>
                    </button>

                    <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

                    <div className="px-3 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Відгуки
                    </div>

                    <button
                      className={menuItem()}
                      onClick={handleMyApplications}
                    >
                      <MessageSquare
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Мої відгуки</span>
                      <CountBadge value={myApplicationsCount} />
                    </button>

                    <button
                      className={menuItem()}
                      onClick={handleEmployerApplications}
                    >
                      <Inbox
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Відгуки на вакансії</span>
                      <CountBadge value={employerApplicationsCount} />
                    </button>

                    <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

                    <div className="px-3 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Інше
                    </div>

                    <button
                      className={menuItem({ primary: true })}
                      onClick={handleSettings}
                    >
                      <Edit size={17} />
                      <span>Редагувати профіль</span>
                    </button>

                    {isAdmin && (
                      <button className={menuItem()} onClick={handleAdmin}>
                        <Shield
                          size={17}
                          className="text-slate-400 group-hover:text-emerald-600"
                        />
                        <span>Адмін панель</span>
                      </button>
                    )}

                    <button className={menuItem()} onClick={handleSupport}>
                      <MessageCircle
                        size={17}
                        className="text-slate-400 group-hover:text-emerald-600"
                      />
                      <span>Техпідтримка</span>
                    </button>

                    <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

                    <button
                      className={menuItem({ danger: true })}
                      onClick={handleLogoutClick}
                    >
                      <LogOut size={17} />
                      <span>Вихід</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-2 p-1">
                    <button className={menuItem()} onClick={handleLogin}>
                      <User size={17} className="text-slate-400" />
                      <span>Увійти в акаунт</span>
                    </button>

                    <button
                      className={menuItem({ primary: true })}
                      onClick={handleRegister}
                    >
                      <UserCircle size={17} />
                      <span>Створити акаунт</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-slate-800 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 lg:hidden"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Меню"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Закрити меню"
          className="fixed inset-0 z-[1290] bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={[
          'fixed right-0 top-0 z-[1300] h-[100dvh] w-full max-w-[390px] overflow-y-auto border-l border-slate-200/90 bg-white/95 shadow-[-24px_0_70px_rgba(15,23,42,0.20)] backdrop-blur-2xl transition-transform duration-300 lg:hidden',
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        <div className="flex min-h-[100dvh] flex-col p-4 pb-[calc(18px+env(safe-area-inset-bottom))]">
          <div className="mb-5 rounded-[28px] border border-slate-200/90 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/"
                className="flex min-w-0 items-center gap-2.5"
                onClick={linkClick(handleLogoClick)}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 ring-1 ring-emerald-100">
                  <img
                    src={logo}
                    alt="Robota CZ logo"
                    className="h-full w-full object-contain"
                  />
                </span>

                <span className="truncate text-xl font-black tracking-[-0.04em] text-slate-950">
                  Robota<span className="text-emerald-600">-CZ</span>
                </span>
              </Link>

              <button
                type="button"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Закрити меню"
              >
                <X size={20} />
              </button>
            </div>

            {user && (
              <div className="mt-4 flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-slate-100">
                <Avatar
                  user={user}
                  avatarUrl={avatarUrl}
                  getInitials={getInitials}
                  size="lg"
                />

                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-slate-950">
                    {user.name}
                  </div>
                  <div className="break-all text-xs font-semibold leading-5 text-slate-500">
                    {user.email}
                  </div>
                </div>
              </div>
            )}
          </div>

          <nav className="flex flex-1 flex-col gap-4">
            <div>
              <div className="mb-2 px-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                Основне
              </div>

              <div className="space-y-2">
                <Link
                  to="/"
                  className={mobileItem(activeLink === 'vacancies')}
                  onClick={linkClick(handleVacanciesClick)}
                >
                  <Briefcase size={20} />
                  <span>Вакансії</span>
                </Link>

                {user && (
                  <button
                    className={mobileItem(activeLink === 'saved')}
                    onClick={handleSaved}
                  >
                    <Heart size={20} />
                    <span>Обране</span>
                  </button>
                )}
              </div>
            </div>

            {user && (
              <>
                <div>
                  <div className="mb-2 px-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Робота
                  </div>

                  <div className="space-y-2">
                    <button
                      className={mobileItem(activeLink === 'add')}
                      onClick={handleAddPost}
                    >
                      <PlusCircle size={20} />
                      <span>Дати оголошення</span>
                    </button>

                    <button
                      className={mobileItem(activeLink === 'my-jobs')}
                      onClick={handleMyJobs}
                    >
                      <Briefcase size={20} />
                      <span>Мої вакансії</span>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-2 px-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Відгуки
                  </div>

                  <div className="space-y-2">
                    <button
                      className={mobileItem(activeLink === 'applications-my')}
                      onClick={handleMyApplications}
                    >
                      <MessageSquare size={20} />
                      <span>Мої відгуки</span>
                      <CountBadge value={myApplicationsCount} />
                    </button>

                    <button
                      className={mobileItem(
                        activeLink === 'applications-inbox',
                      )}
                      onClick={handleEmployerApplications}
                    >
                      <Inbox size={20} />
                      <span>Відгуки на вакансії</span>
                      <CountBadge value={employerApplicationsCount} />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-2 px-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Акаунт
                  </div>

                  <div className="space-y-2">
                    <button
                      className={mobileItem(activeLink === 'profile')}
                      onClick={handleProfile}
                    >
                      <UserCheck size={20} />
                      <span>Мій профіль</span>
                    </button>

                    <button
                      className={mobileItem(activeLink === 'settings')}
                      onClick={handleSettings}
                    >
                      <Edit size={20} />
                      <span>Редагувати профіль</span>
                    </button>

                    {isAdmin && (
                      <button
                        className={mobileItem(activeLink === 'admin')}
                        onClick={handleAdmin}
                      >
                        <Shield size={20} />
                        <span>Адмін панель</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            <div>
              <div className="mb-2 px-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                Допомога
              </div>

              <div className="space-y-2">
                <Link
                  to="/insights"
                  className={mobileItem(activeLink === 'insights')}
                  onClick={linkClick(handleAnalytics)}
                >
                  <TrendingUp size={20} />
                  <span>Аналітика</span>
                </Link>

                <Link
                  to="/rules"
                  className={mobileItem(
                    activeLink === 'rules' || activeLink === 'terms',
                  )}
                  onClick={linkClick(handleRules)}
                >
                  <Shield size={20} />
                  <span>Правила</span>
                </Link>

                <Link
                  to="/faq"
                  className={mobileItem(activeLink === 'faq')}
                  onClick={linkClick(handleFaq)}
                >
                  <HelpCircle size={20} />
                  <span>FAQ</span>
                </Link>

                <Link
                  to="/support"
                  className={mobileItem(activeLink === 'support')}
                  onClick={linkClick(handleSupport)}
                >
                  <MessageSquare size={20} />
                  <span>Техпідтримка</span>
                </Link>
              </div>
            </div>
          </nav>

          <div className="mt-5 border-t border-slate-200 pt-4">
            {user ? (
              <button
                type="button"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 text-sm font-black text-red-600 transition hover:bg-red-100"
                onClick={handleLogoutClick}
              >
                <LogOut size={18} />
                <span>Вихід</span>
              </button>
            ) : (
              <div className="grid gap-2">
                <button
                  type="button"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-800 shadow-sm transition hover:bg-slate-50"
                  onClick={handleLogin}
                >
                  <User size={18} />
                  <span>Увійти в акаунт</span>
                </button>

                <button
                  type="button"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
                  onClick={handleRegister}
                >
                  <UserCircle size={18} />
                  <span>Створити акаунт</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Header;
