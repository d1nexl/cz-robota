import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

const REFRESH = 60 * 1000;
const LIMIT = 50;

const onDevice = () => 'Notification' in window && window.Notification.permission === 'granted';

function showOnDevice({ title, message }) {
  if (!onDevice()) return;
  try {
    new window.Notification(title, { body: message, icon: '/logo.png' });
  } catch {
    // Мобільний Chrome дозволяє це лише службовому скрипту
  }
}

const newest = (userId) =>
  supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(LIMIT);

// Сповіщення людини: увесь список один раз, далі раз на хвилину лише нові, позначка «прочитано»
export function useNotifications(userId) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  // Найновіше з показаних. null: список ще не завантажено
  const last = useRef(null);
  // Відповідь для людини, яка вже вийшла, не показуємо
  const current = useRef(userId);
  current.current = userId;

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await newest(userId);
    if (current.current !== userId) return;
    if (error) {
      console.error('Notifications error:', error);
      // Те, що вже показали, не ховаємо через один невдалий запит
      setStatus((now) => (now === 'ready' ? now : 'error'));
      return;
    }
    last.current = data[0]?.created_at || new Date(0).toISOString();
    setItems(data);
    setStatus('ready');
  }, [userId]);

  const check = useCallback(async () => {
    if (!last.current) {
      load();
      return;
    }
    const { data, error } = await newest(userId).gt('created_at', last.current);
    if (error) console.error('Notifications error:', error);
    if (!data?.length || current.current !== userId) return;
    last.current = data[0].created_at;
    setItems((list) => [...data, ...list.filter((old) => !data.some(({ id }) => id === old.id))].slice(0, LIMIT));
    showOnDevice(data[0]);
  }, [userId, load]);

  useEffect(() => {
    if (!userId) return undefined;
    last.current = null;
    setItems([]);
    setStatus('loading');
    load();

    // У згорнутій вкладці перевіряємо лише тоді, коли людина дозволила сповіщення на пристрої
    const timer = setInterval(() => (!document.hidden || onDevice()) && check(), REFRESH);
    const onReturn = () => !document.hidden && check();
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [userId, load, check]);

  const markRead = async (ids) => {
    if (!ids.length) return;
    const change = (read) => (list) =>
      list.map((item) => (ids.includes(item.id) ? { ...item, is_read: read } : item));
    setItems(change(true));
    const { error } = await supabase.from('notifications').update({ is_read: true }).in('id', ids);
    if (error) {
      console.error('Notifications update error:', error);
      setItems(change(false));
    }
  };

  return { items, status, load, markRead };
}
