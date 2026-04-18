import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  MessageSquare,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./NotificationBell.css";

function NotificationBell({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const popupRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();

  // Перевіряємо чи це мобільний пристрій
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    fetchNotifications();

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("📩 Realtime INSERT notification:", payload.new);

          setNotifications((prev) => {
            const exists = prev.some((n) => n.id === payload.new.id);
            const next = exists ? prev : [payload.new, ...prev];
            setUnreadCount(next.filter((n) => !n.is_read).length);
            return next;
          });

          showBrowserNotification(payload.new.title, payload.new.message);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("♻️ Realtime UPDATE notification:", payload.new);

          setNotifications((prev) => {
            const next = prev.map((n) =>
              n.id === payload.new.id ? payload.new : n,
            );
            setUnreadCount(next.filter((n) => !n.is_read).length);
            return next;
          });
        },
      )
      .subscribe((status) => {
        console.log("🔌 Notifications channel status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      fetchNotifications();
    }, 15000); // кожні 15 сек

    return () => clearInterval(interval);
  }, [user?.id]);

  useEffect(() => {
    if (isOpen && user?.id) {
      fetchNotifications();
    }
  }, [isOpen, user?.id]);

  useEffect(() => {
    console.log("👤 User in NotificationBell:", user);
    console.log("🆔 User ID:", user?.id);
  }, [user]);

  const fetchNotifications = async () => {
    if (!user?.id) return;

    console.log("🔄 Fetching notifications for user:", user?.id);

    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      const next = data || [];
      setNotifications(next);
      setUnreadCount(next.filter((n) => !n.is_read).length);
    } catch (error) {
      console.error("❌ Error fetching notifications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateUnreadCount = (notifs = notifications) => {
    const count = notifs.filter((n) => !n.is_read).length;
    setUnreadCount(count);
  };

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (error) throw error;

      setNotifications((prev) => {
        const next = prev.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n,
        );
        setUnreadCount(next.filter((n) => !n.is_read).length);
        return next;
      });
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("id", unreadIds);

      if (error) throw error;

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    setIsOpen(false);

    // Для шукача:
    // - зміна статусу відгуку
    // - відповідь роботодавця
    // ведуть у "Мої відгуки"
    if (
      notification.type === "status_change" ||
      notification.type === "employer_reply"
    ) {
      navigate("/applications/my");
      return;
    }

    // Для роботодавця новий відгук веде у "Відгуки на вакансії"
    if (notification.type === "application") {
      navigate("/applications/inbox");
      return;
    }

    // Якщо захочеш інші типи — можна додати нижче
  };

  const showBrowserNotification = (title, message) => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return;
    }

    if (window.Notification.permission === "granted") {
      new window.Notification(title, { body: message, icon: "/logo.png" });
    } else if (window.Notification.permission !== "denied") {
      window.Notification.requestPermission().catch(() => {});
    }
  };

  useEffect(() => {
    if (!user) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;

    if (window.Notification.permission === "default") {
      window.Notification.requestPermission().catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        !isMobile &&
        popupRef.current &&
        !popupRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobile]);

  // Блокуємо скрол на мобільному при відкритому вікні
  useEffect(() => {
    if (isMobile && isOpen) {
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
  }, [isMobile, isOpen]);

  const getNotificationIcon = (type, metadata) => {
    if (type === "application") {
      return <Bell size={14} className="notif-icon application" />;
    }

    if (type === "employer_reply") {
      return <MessageSquare size={14} className="notif-icon viewed" />;
    }

    if (type === "status_change") {
      const status = metadata?.new_status;

      if (status === "accepted") {
        return <CheckCircle size={14} className="notif-icon accepted" />;
      }

      if (status === "rejected") {
        return <XCircle size={14} className="notif-icon rejected" />;
      }

      if (status === "viewed") {
        return <Eye size={14} className="notif-icon viewed" />;
      }

      return <Clock size={14} className="notif-icon pending" />;
    }

    return <Bell size={14} className="notif-icon system" />;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "щойно";
    if (diffMins < 60) return `${diffMins} хв тому`;
    if (diffHours < 24) return `${diffHours} год тому`;
    if (diffDays === 1) return "вчора";
    return date.toLocaleDateString("uk-UA", { day: "numeric", month: "short" });
  };

  if (!user) return null;

  return (
    <div className="notification-bell">
      <button
        ref={buttonRef}
        className={`bell-button ${isOpen ? "active" : ""} ${unreadCount > 0 ? "has-unread" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Сповіщення"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="unread-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Десктопний попап */}
      {!isMobile && isOpen && (
        <div className="notifications-popup" ref={popupRef}>
          <div className="notifications-header">
            <h3>Сповіщення</h3>
            {unreadCount > 0 && (
              <button className="mark-all-read" onClick={markAllAsRead}>
                <Check size={14} />
                Позначити всі прочитаними
              </button>
            )}
          </div>

          <div className="notifications-list">
            {isLoading ? (
              <div className="notifications-loading">
                <div className="loading-spinner-small" />
                <span>Завантаження...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notifications-empty">
                <Bell size={32} />
                <p>Немає сповіщень</p>
                <span>Тут з'являться нові сповіщення</span>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`notification-item ${!notif.is_read ? "unread" : ""}`}
                  onClick={() => handleNotificationClick(notif)}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notif.type, notif.metadata)}
                  </div>
                  <div className="notification-content">
                    <div className="notification-title">{notif.title}</div>
                    <div className="notification-message">{notif.message}</div>
                    <div className="notification-time">
                      {formatTime(notif.created_at)}
                    </div>
                  </div>
                  {!notif.is_read && <div className="unread-dot" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Мобільне повноекранне вікно */}
      {isMobile && isOpen && (
        <div className="notifications-mobile-fullscreen">
          <div className="notifications-mobile-header">
            <button
              className="notifications-mobile-back"
              onClick={() => setIsOpen(false)}
            >
              <ArrowLeft size={24} />
            </button>
            <h3>Сповіщення</h3>
            {unreadCount > 0 ? (
              <button
                className="notifications-mobile-mark-all"
                onClick={markAllAsRead}
              >
                <Check size={20} />
              </button>
            ) : (
              <div className="notifications-mobile-header-spacer" />
            )}
          </div>

          <div className="notifications-mobile-list">
            {isLoading ? (
              <div className="notifications-loading">
                <div className="loading-spinner-small" />
                <span>Завантаження...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notifications-mobile-empty">
                <div className="notifications-mobile-empty-card">
                  <div className="notifications-mobile-empty-icon">
                    <Bell size={30} />
                  </div>
                  <h4>Немає сповіщень</h4>
                  <p>
                    Тут з’являться нові повідомлення про відгуки, статуси та
                    інші оновлення.
                  </p>
                </div>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`notification-mobile-item ${!notif.is_read ? "unread" : ""}`}
                  onClick={() => handleNotificationClick(notif)}
                >
                  <div className="notification-mobile-icon">
                    {getNotificationIcon(notif.type, notif.metadata)}
                  </div>
                  <div className="notification-mobile-content">
                    <div className="notification-mobile-title">
                      {notif.title}
                    </div>
                    <div className="notification-mobile-message">
                      {notif.message}
                    </div>
                    <div className="notification-mobile-time">
                      {formatTime(notif.created_at)}
                    </div>
                  </div>
                  {!notif.is_read && (
                    <div className="notification-mobile-unread-dot" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
