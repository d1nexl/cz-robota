import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  MessageSquare,
  Inbox,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

import { createPortal } from 'react-dom';

function NotificationBell({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const popupRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const fetchNotifications = async ({ silent = false } = {}) => {
    if (!user?.id) return;

    if (!silent) setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const next = data || [];
      setNotifications(next);
      setUnreadCount(next.filter((n) => !n.is_read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.id) return;

    fetchNotifications();

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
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
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((prev) => {
            const next = prev.map((n) =>
              n.id === payload.new.id ? payload.new : n,
            );

            setUnreadCount(next.filter((n) => !n.is_read).length);
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      fetchNotifications({ silent: true });
    }, 15000);

    return () => clearInterval(interval);
  }, [user?.id]);

  useEffect(() => {
    if (isOpen && user?.id) {
      fetchNotifications();
    }
  }, [isOpen, user?.id]);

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

    document.addEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobile]);

  useEffect(() => {
    if (isMobile && isOpen) {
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
  }, [isMobile, isOpen]);

  useEffect(() => {
    if (!user) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    if (window.Notification.permission === 'default') {
      window.Notification.requestPermission().catch(() => {});
    }
  }, [user]);

  const showBrowserNotification = (title, message) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    if (window.Notification.permission === 'granted') {
      new window.Notification(title, { body: message, icon: '/logo.png' });
    } else if (window.Notification.permission !== 'denied') {
      window.Notification.requestPermission().catch(() => {});
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications((prev) => {
        const next = prev.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n,
        );

        setUnreadCount(next.filter((n) => !n.is_read).length);
        return next;
      });
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);

    if (unreadIds.length === 0) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', unreadIds);

      if (error) throw error;

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    setIsOpen(false);

    if (
      notification.type === 'status_change' ||
      notification.type === 'employer_reply'
    ) {
      navigate('/applications/my');
      return;
    }

    if (notification.type === 'application') {
      navigate('/applications/inbox');
    }
  };

  const getIconConfig = (type, metadata) => {
    if (type === 'application') {
      return {
        Icon: Bell,
        wrap: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
      };
    }

    if (type === 'employer_reply') {
      return {
        Icon: MessageSquare,
        wrap: 'bg-blue-50 text-blue-600 ring-blue-100',
      };
    }

    if (type === 'status_change') {
      const status = metadata?.new_status;

      if (status === 'accepted') {
        return {
          Icon: CheckCircle,
          wrap: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
        };
      }

      if (status === 'rejected') {
        return {
          Icon: XCircle,
          wrap: 'bg-red-50 text-red-500 ring-red-100',
        };
      }

      if (status === 'viewed') {
        return {
          Icon: Eye,
          wrap: 'bg-blue-50 text-blue-600 ring-blue-100',
        };
      }

      return {
        Icon: Clock,
        wrap: 'bg-amber-50 text-amber-600 ring-amber-100',
      };
    }

    return {
      Icon: Bell,
      wrap: 'bg-slate-50 text-slate-500 ring-slate-100',
    };
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();

    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'щойно';
    if (diffMins < 60) return `${diffMins} хв тому`;
    if (diffHours < 24) return `${diffHours} год тому`;
    if (diffDays === 1) return 'вчора';

    return date.toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'short',
    });
  };

  const NotificationItem = ({ notification, mobile = false }) => {
    const { Icon, wrap } = getIconConfig(
      notification.type,
      notification.metadata,
    );

    return (
      <button
        type="button"
        onClick={() => handleNotificationClick(notification)}
        className={`group relative flex w-full min-w-0 items-start gap-3 border-b border-slate-100 text-left transition ${
          mobile
            ? 'px-3 py-4 active:bg-slate-50 max-[360px]:gap-2 max-[360px]:px-2'
            : 'px-4 py-3.5 hover:bg-slate-50'
        } ${!notification.is_read ? 'bg-emerald-50/45' : 'bg-white'}`}
      >
        <div
          className={`flex shrink-0 items-center justify-center rounded-2xl ring-1 ${wrap} ${
            mobile ? 'h-11 w-11 max-[360px]:h-10 max-[360px]:w-10' : 'h-10 w-10'
          }`}
        >
          <Icon size={mobile ? 19 : 17} strokeWidth={2.3} />
        </div>

        <div className="min-w-0 flex-1 pr-4">
          <div
            className={`line-clamp-2 font-black leading-snug text-slate-900 ${
              mobile ? 'text-[14px]' : 'text-[13px]'
            }`}
          >
            {notification.title}
          </div>

          <div
            className={`mt-1 line-clamp-3 break-words font-semibold leading-5 text-slate-500 ${
              mobile ? 'text-[12.5px]' : 'text-xs'
            }`}
          >
            {notification.message}
          </div>

          <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-slate-400">
            <Clock size={12} />
            {formatTime(notification.created_at)}
          </div>
        </div>

        {!notification.is_read && (
          <span
            className={`absolute rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)] ${
              mobile
                ? 'right-4 top-5 h-2.5 w-2.5 max-[360px]:right-3'
                : 'right-4 top-4 h-2 w-2'
            }`}
          />
        )}
      </button>
    );
  };

  const EmptyState = ({ mobile = false }) => (
    <div
      className={`flex flex-1 items-center justify-center ${
        mobile ? 'px-3 py-8 max-[340px]:px-2 max-[340px]:py-6' : 'px-5 py-10'
      }`}
    >
      <div
        className={`w-full max-w-[340px] rounded-[26px] border border-slate-200 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.10),transparent_46%),linear-gradient(180deg,#ffffff,#f8fafc)] text-center shadow-[0_18px_45px_rgba(15,23,42,0.07)] ${
          mobile ? 'p-5 max-[340px]:p-4' : 'p-6'
        }`}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
          <Inbox size={30} />
        </div>

        <h4 className="mt-4 text-lg font-black tracking-[-0.03em] text-slate-950">
          Немає сповіщень
        </h4>

        <p className="mx-auto mt-2 max-w-[260px] text-sm font-semibold leading-6 text-slate-500 max-[360px]:text-xs max-[360px]:leading-5">
          Тут з’являться нові повідомлення про відгуки, статуси та інші
          оновлення.
        </p>
      </div>
    </div>
  );

  const LoadingState = ({ mobile = false }) => (
    <div
      className={`flex flex-1 flex-col items-center justify-center gap-3 text-sm font-bold text-slate-500 ${
        mobile ? 'px-4 py-12' : 'px-5 py-10'
      }`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />
      Завантаження...
    </div>
  );

  const mobileNotificationPanel =
    isMobile && isOpen
      ? createPortal(
          <div className="fixed inset-0 z-[99999] flex h-[100dvh] w-[100dvw] flex-col overflow-hidden bg-white">
            <div className="grid w-full grid-cols-[40px_1fr_40px] items-center gap-2 border-b border-slate-200 bg-white px-3 pb-3 pt-[calc(10px+env(safe-area-inset-top))] max-[340px]:grid-cols-[36px_1fr_36px] max-[340px]:px-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 max-[340px]:h-9 max-[340px]:w-9"
                aria-label="Назад"
              >
                <ArrowLeft size={21} />
              </button>

              <div className="min-w-0 text-center">
                <h3 className="truncate text-[19px] font-black tracking-[-0.04em] text-slate-950 max-[340px]:text-[17px]">
                  Сповіщення
                </h3>
                <p className="mt-0.5 truncate text-xs font-bold text-slate-500 max-[340px]:text-[11px]">
                  {unreadCount > 0
                    ? `${unreadCount} непрочитаних`
                    : 'Усе прочитано'}
                </p>
              </div>

              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 text-emerald-700 active:scale-95 max-[340px]:h-9 max-[340px]:w-9"
                  aria-label="Позначити всі прочитаними"
                >
                  <Check size={20} strokeWidth={3} />
                </button>
              ) : (
                <div className="h-10 w-10 max-[340px]:h-9 max-[340px]:w-9" />
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white pb-[calc(14px+env(safe-area-inset-bottom))] [-webkit-overflow-scrolling:touch]">
              {isLoading ? (
                <LoadingState mobile />
              ) : notifications.length === 0 ? (
                <EmptyState mobile />
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      mobile
                    />
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  if (!user) return null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Сповіщення"
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition max-[768px]:h-9 max-[768px]:w-9 ${
          isOpen
            ? 'border-emerald-100 bg-emerald-50 text-emerald-600 shadow-sm'
            : 'border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950'
        }`}
      >
        <Bell size={20} strokeWidth={2.3} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black leading-none text-white shadow-[0_0_0_3px_white]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {!isMobile && isOpen && (
        <div
          ref={popupRef}
          className="absolute right-0 top-[calc(100%+12px)] z-[1200] w-[390px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)] ring-1 ring-slate-200/70"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_35%),linear-gradient(180deg,#ffffff,#f8fafc)] px-5 py-4">
            <div>
              <h3 className="text-base font-black tracking-[-0.03em] text-slate-950">
                Сповіщення
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} непрочитаних`
                  : 'Усе прочитано'}
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 text-xs font-black text-emerald-700 transition hover:bg-emerald-100"
              >
                <Check size={14} strokeWidth={3} />
                Прочитати всі
              </button>
            )}
          </div>

          <div className="max-h-[430px] overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
            {isLoading ? (
              <LoadingState />
            ) : notifications.length === 0 ? (
              <EmptyState />
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                />
              ))
            )}
          </div>
        </div>
      )}

      {mobileNotificationPanel}
    </div>
  );
}

export default NotificationBell;
