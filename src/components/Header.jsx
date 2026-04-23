import { useState, useEffect, useRef } from "react";
import {
  User,
  Heart,
  LogOut,
  UserCircle,
  HelpCircle,
  PlusCircle,
  Menu,
  X,
  Settings,
  UserCheck,
  Shield,
  MessageSquare,
  Edit,
  Send,
  Briefcase,
  MessageCircle,
  Inbox,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";
import NotificationBell from "./NotificationBell";
import "./Header.css";

import logo from "../img/logo3.png";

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
  const navigate = useNavigate(); // ← ДОДАТИ ЦЕЙ РЯДОК
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [myApplicationsCount, setMyApplicationsCount] = useState(0);
  const [employerApplicationsCount, setEmployerApplicationsCount] = useState(0);
  const [activeLink, setActiveLink] = useState(
    currentPage === "home"
      ? "vacancies"
      : currentPage === "saved"
        ? "saved"
        : currentPage === "faq"
          ? "faq"
          : currentPage === "support"
            ? "support"
            : "vacancies",
  );

  const desktopProfileRef = useRef(null);

  // Завантажуємо аватарку користувача
  useEffect(() => {
    if (user?.id) {
      const fetchAvatar = async () => {
        try {
          const { data, error } = await supabase
            .from("profiles")
            .select("avatar_url")
            .eq("id", user.id)
            .single();

          if (!error && data?.avatar_url) {
            setAvatarUrl(data.avatar_url);
          } else {
            setAvatarUrl(null);
          }
        } catch (err) {
          console.error("Error fetching avatar:", err);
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
            .from("job_applications")
            .select("*", { count: "exact", head: true })
            .eq("applicant_id", user.id)
            .eq("status", "pending"),

          supabase
            .from("job_applications")
            .select("*", { count: "exact", head: true })
            .eq("employer_id", user.id)
            .eq("status", "pending"),
        ]);

        if (myError) {
          console.error("Error fetching my applications count:", myError);
        } else {
          setMyApplicationsCount(myCount || 0);
        }

        if (employerError) {
          console.error(
            "Error fetching employer applications count:",
            employerError,
          );
        } else {
          setEmployerApplicationsCount(employerCount || 0);
        }
      } catch (error) {
        console.error("Error fetching application counts:", error);
      }
    };

    fetchApplicationCounts();
  }, [user?.id]);

  useEffect(() => {
    if (currentPage === "home") setActiveLink("vacancies");
    else if (currentPage === "saved") setActiveLink("saved");
    else if (currentPage === "faq") setActiveLink("faq");
    else if (currentPage === "profile") setActiveLink("profile");
    else if (currentPage === "my-applications") setActiveLink("applications");
    else if (currentPage === "my-jobs") setActiveLink("my-jobs");
    else if (currentPage === "admin") setActiveLink("admin");
    else if (currentPage === "settings") setActiveLink("settings");
    else if (currentPage === "terms") setActiveLink("terms");
    else if (currentPage === "privacy") setActiveLink("privacy");
    else if (currentPage === "cookies") setActiveLink("cookies");
    else if (currentPage === "rules") setActiveLink("rules");
    else if (currentPage === "support") setActiveLink("support");
  }, [currentPage]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) setIsMobileMenuOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    } else {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    }

    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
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

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavigate = (page, link) => {
    setActiveLink(link);
    onNavigate(page, link);
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  const handleAddPost = () => {
    onAddPostClick();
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
      console.error("Logout error:", error);
    }
  };

  // Допомога / Техпідтримка - веде на сторінку підтримки
  const handleSupport = () => {
    onNavigate("support", "support");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  // FAQ - веде на сторінку FAQ
  const handleFaq = () => {
    onNavigate("faq", "faq");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleAnalytics = () => {
    onNavigate("insights", "insights");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleRules = () => {
    onNavigate("rules", "rules");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleSaved = () => {
    onNavigate("saved", "saved");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleProfile = () => {
    setActiveLink("profile");
    onNavigate("profile", "profile", user?.id);
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleEmployerApplications = () => {
    setActiveLink("applications-inbox");
    navigate("/applications/inbox");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleMyApplications = () => {
    setActiveLink("applications-my");
    navigate("/applications/my");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleMyJobs = () => {
    setActiveLink("my-jobs");
    navigate("/my-jobs");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleSettings = () => {
    if (onSettingsClick) {
      onSettingsClick();
    }
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleAdmin = () => {
    setActiveLink("admin");
    onNavigate("admin", "admin");
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleHome = () => {
    console.log("🏠 Going home - navigating without reload");
    setActiveLink("vacancies");
    onNavigate("home", "vacancies");
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  // Функція для отримання ініціалів
  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <header className={`header ${isScrolled ? "header--scrolled" : ""}`}>
        <div className="header-logo" onClick={handleHome}>
          <div className="header-logo-icon">
            <img src={logo} alt="Robota CZ logo" />
          </div>
          <span className="logo-text">
            Robota<span>-CZ</span>
          </span>
        </div>

        <nav className="header-nav">
          <button
            className={`nav-link ${activeLink === "vacancies" ? "active" : ""}`}
            onClick={handleHome}
          >
            Вакансії
          </button>
          <button
            className={`nav-link ${activeLink === "add" ? "active" : ""}`}
            onClick={handleAddPost}
          >
            <span>Дати оголошення</span>
          </button>
          <button
            className={`nav-link ${activeLink === "faq" ? "active" : ""}`}
            onClick={handleFaq}
          >
            <span>FAQ</span>
          </button>
          <button
            className={`nav-link ${activeLink === "terms" ? "active" : ""}`}
            onClick={() => onNavigate("terms", "terms")}
          >
            <span>Правила</span>
          </button>

          <button
            className={`nav-link ${activeLink === "insights" ? "active" : ""}`}
            onClick={() => onNavigate("insights", "insights")}
          >
            <BarChart3 size={16} />
            <span>Аналітика</span>
          </button>
        </nav>

        <div className="header-actions">
          <a
            href="https://t.me/robotacz1_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="tg-header-btn"
            title="Наш Telegram Bot"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9.04 15.46l-.38 5.35c.54 0 .77-.23 1.05-.5l2.52-2.4 5.23 3.82c.96.53 1.64.25 1.9-.89l3.44-16.13.01-.01c.32-1.5-.54-2.08-1.48-1.73L1.4 9.6c-1.46.57-1.44 1.39-.25 1.76l4.93 1.54L17.3 6.1c.53-.33 1.01-.15.61.18" />
            </svg>
          </a>

          {/* Дзвіночок сповіщень */}
          <NotificationBell user={user} />

          {/* Десктопний профіль */}
          <div className="desktop-profile" ref={desktopProfileRef}>
            <button
              className={`desktop-profile-icon ${isProfileMenuOpen ? "active" : ""}`}
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              aria-label="Профіль"
            >
              {user && avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user.name}
                  className="desktop-profile-avatar-img"
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
              ) : user ? (
                <span className="desktop-profile-initials">
                  {getInitials(user.name)}
                </span>
              ) : (
                <User size={20} />
              )}
            </button>

            {isProfileMenuOpen && (
              <div className="desktop-profile-popup">
                {user ? (
                  <>
                    <div className="desktop-profile-user">
                      <div className="desktop-profile-avatar">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={user.name}
                            style={{
                              width: "40px",
                              height: "40px",
                              borderRadius: "50%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span className="desktop-profile-avatar-initials">
                            {getInitials(user.name)}
                          </span>
                        )}
                      </div>
                      <div className="desktop-profile-info">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>

                    <div className="desktop-profile-divider"></div>

                    <div className="desktop-profile-section-title">Основне</div>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleProfile}
                    >
                      <UserCheck size={16} />
                      <span>Мій профіль</span>
                    </button>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleSaved}
                    >
                      <Heart size={16} />
                      <span>Обране</span>
                    </button>

                    <div className="desktop-profile-divider"></div>

                    <div className="desktop-profile-section-title">Робота</div>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleMyJobs}
                    >
                      <Briefcase size={16} />
                      <span>Мої вакансії</span>
                    </button>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleAddPost}
                    >
                      <PlusCircle size={16} />
                      <span>Дати оголошення</span>
                    </button>

                    <div className="desktop-profile-divider"></div>

                    <div className="desktop-profile-section-title">Відгуки</div>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleMyApplications}
                    >
                      <MessageSquare size={16} />
                      <span>Мої відгуки</span>
                      {myApplicationsCount > 0 && (
                        <span className="menu-count-badge">
                          {myApplicationsCount}
                        </span>
                      )}
                    </button>

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleEmployerApplications}
                    >
                      <Inbox size={16} />
                      <span>Відгуки на вакансії</span>
                      {employerApplicationsCount > 0 && (
                        <span className="menu-count-badge">
                          {employerApplicationsCount}
                        </span>
                      )}
                    </button>

                    <div className="desktop-profile-divider"></div>

                    <div className="desktop-profile-section-title">Інше</div>

                    <button
                      className="desktop-profile-menu-item primary"
                      onClick={handleSettings}
                    >
                      <Edit size={16} />
                      <span>Редагувати профіль</span>
                    </button>

                    {isAdmin && (
                      <button
                        className="desktop-profile-menu-item"
                        onClick={handleAdmin}
                      >
                        <Shield size={16} />
                        <span>Адмін панель</span>
                      </button>
                    )}

                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleSupport}
                    >
                      <MessageCircle size={16} />
                      <span>Техпідтримка</span>
                    </button>

                    <div className="desktop-profile-divider"></div>

                    <button
                      className="desktop-profile-menu-item logout"
                      onClick={handleLogoutClick}
                    >
                      <LogOut size={16} />
                      <span>Вихід</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="desktop-profile-menu-item"
                      onClick={handleLogin}
                    >
                      <User size={16} />
                      <span>Увійти в аккаунт</span>
                    </button>

                    <button
                      className="desktop-profile-menu-item primary"
                      onClick={handleRegister}
                    >
                      <UserCircle size={16} />
                      <span>Створити аккаунт</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Бургер-меню */}
          {!isMobileMenuOpen && (
            <button
              className="burger-menu"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Меню"
            >
              <Menu size={20} />
            </button>
          )}
        </div>
      </header>

      {/* Мобільне меню */}
      {isMobileMenuOpen && (
        <div
          className="mobile-menu-overlay"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      <div
        className={`mobile-menu ${isMobileMenuOpen ? "mobile-menu--open" : ""}`}
      >
        <div className="mobile-menu-content">
          <div className="mobile-menu-header">
            <div className="mobile-menu-topbar">
              <div className="mobile-menu-logo" onClick={handleHome}>
                <div className="mobile-menu-logo-icon">
                  <img src={logo} alt="Robota CZ logo" />
                </div>
                <span className="mobile-menu-logo-text">
                  Robota<span>-CZ</span>
                </span>
              </div>

              <button
                className="mobile-menu-close"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Закрити меню"
              >
                <X size={20} />
              </button>
            </div>

            {user && (
              <div className="mobile-menu-user">
                <div className="mobile-menu-user-name">{user.name}</div>
                <div className="mobile-menu-user-email">{user.email}</div>
              </div>
            )}
          </div>

          <nav className="mobile-menu-nav">
            <div className="mobile-menu-section">
              <div className="mobile-menu-section-title">Основне</div>

              <button
                className={`mobile-nav-link ${activeLink === "vacancies" ? "active" : ""}`}
                onClick={handleHome}
              >
                <svg width="22" height="22" viewBox="0 0 20 20" fill="none">
                  <rect
                    x="3"
                    y="5"
                    width="14"
                    height="12"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M7 3h6v4H7V3z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <span>Вакансії</span>
              </button>

              {user && (
                <button
                  className={`mobile-nav-link ${activeLink === "saved" ? "active" : ""}`}
                  onClick={handleSaved}
                >
                  <Heart size={20} />
                  <span>Обране</span>
                </button>
              )}
            </div>

            {user && (
              <>
                <div className="mobile-menu-section">
                  <div className="mobile-menu-section-title">Робота</div>

                  <button
                    className={`mobile-nav-link ${activeLink === "add" ? "active" : ""}`}
                    onClick={handleAddPost}
                  >
                    <PlusCircle size={20} />
                    <span>Дати оголошення</span>
                  </button>

                  <button
                    className={`mobile-nav-link ${activeLink === "my-jobs" ? "active" : ""}`}
                    onClick={handleMyJobs}
                  >
                    <Briefcase size={20} />
                    <span>Мої вакансії</span>
                  </button>
                </div>

                <div className="mobile-menu-section">
                  <div className="mobile-menu-section-title">Відгуки</div>

                  <button
                    className={`mobile-nav-link ${activeLink === "applications-my" ? "active" : ""}`}
                    onClick={handleMyApplications}
                  >
                    <MessageSquare size={20} />
                    <span>Мої відгуки</span>
                    {myApplicationsCount > 0 && (
                      <span className="menu-count-badge mobile">
                        {myApplicationsCount}
                      </span>
                    )}
                  </button>

                  <button
                    className={`mobile-nav-link ${activeLink === "applications-inbox" ? "active" : ""}`}
                    onClick={handleEmployerApplications}
                  >
                    <Inbox size={20} />
                    <span>Відгуки на вакансії</span>
                    {employerApplicationsCount > 0 && (
                      <span className="menu-count-badge mobile">
                        {employerApplicationsCount}
                      </span>
                    )}
                  </button>
                </div>

                <div className="mobile-menu-section">
                  <div className="mobile-menu-section-title">Акаунт</div>

                  <button
                    className={`mobile-nav-link ${activeLink === "profile" ? "active" : ""}`}
                    onClick={handleProfile}
                  >
                    <UserCheck size={20} />
                    <span>Мій профіль</span>
                  </button>

                  <button
                    className={`mobile-nav-link ${activeLink === "settings" ? "active" : ""}`}
                    onClick={handleSettings}
                  >
                    <Edit size={20} />
                    <span>Редагувати профіль</span>
                  </button>

                  {isAdmin && (
                    <button
                      className={`mobile-nav-link ${activeLink === "admin" ? "active" : ""}`}
                      onClick={handleAdmin}
                    >
                      <Shield size={20} />
                      <span>Адмін панель</span>
                    </button>
                  )}
                </div>
              </>
            )}

            <div className="mobile-menu-section">
              <div className="mobile-menu-section-title">Допомога</div>

              <button
                className={`mobile-nav-link ${activeLink === "analytics" ? "active" : ""}`}
                onClick={handleAnalytics}
              >
                <TrendingUp size={20} />
                <span>Аналітика</span>
              </button>

              <button
                className={`mobile-nav-link ${activeLink === "rules" ? "active" : ""}`}
                onClick={handleRules}
              >
                <Shield size={20} />
                <span>Правила</span>
              </button>

              <button
                className={`mobile-nav-link ${activeLink === "faq" ? "active" : ""}`}
                onClick={handleFaq}
              >
                <HelpCircle size={20} />
                <span>FAQ</span>
              </button>

              <button
                className={`mobile-nav-link ${activeLink === "support" ? "active" : ""}`}
                onClick={handleSupport}
              >
                <MessageSquare size={20} />
                <span>Техпідтримка</span>
              </button>
            </div>
          </nav>

          <div className="mobile-menu-divider"></div>

          <div className="mobile-menu-auth">
            {user ? (
              <button className="mobile-logout-btn" onClick={handleLogoutClick}>
                <LogOut size={18} />
                <span>Вихід</span>
              </button>
            ) : (
              <>
                <button className="mobile-login-btn" onClick={handleLogin}>
                  <User size={18} />
                  <span>Увійти в акаунт</span>
                </button>
                <button
                  className="mobile-register-btn"
                  onClick={handleRegister}
                >
                  <UserCircle size={18} />
                  <span>Створити аккаунт</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Header;
