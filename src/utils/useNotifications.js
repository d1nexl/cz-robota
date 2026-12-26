import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const REFRESH = 15000;

function showOnDevice({ title, message }) {
  if (!('Notification' in window) || window.Notification.permission !== 'granted') return;
  try {
    new window.Notification(title, { body: message, icon: '/logo.png' });
  } catch {
    // Мобільний Chrome дозволяє це лише службовому скрипту
  }
}

// Сповіщення людини: завантаження, нові в реальному часі, позначка «прочитано»
export function useNotifications(userId) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      console.error('Notifications error:', error);
      // Те, що вже показали, не ховаємо через один невдалий запит
      setStatus((now) => (now === 'ready' ? now : 'error'));
      return;
    }
    setItems(data || []);
    setStatus('ready');
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    setItems([]);
    setStatus('loading');
    load();
    const timer = setInterval(load, REFRESH);

    const filter = { schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` };
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on('postgres_changes', { event: 'INSERT', ...filter }, ({ new: item }) => {
        setItems((list) => (list.some(({ id }) => id === item.id) ? list : [item, ...list]));
        showOnDevice(item);
      })
      .on('postgres_changes', { event: 'UPDATE', ...filter }, ({ new: item }) => {
        setItems((list) => list.map((old) => (old.id === item.id ? item : old)));
      })
      .subscribe();

    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [userId, load]);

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
