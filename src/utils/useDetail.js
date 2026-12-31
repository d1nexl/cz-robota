import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getVisitorId } from './visitorId';

// true, якщо ця людина відкрила оголошення вперше
async function countView(type, id) {
  try {
    const visitorId = getVisitorId();
    const { data: seen, error } = await supabase
      .from('unique_views')
      .select('id')
      .eq('visitor_id', visitorId)
      .eq('item_id', id)
      .eq('item_type', type)
      .maybeSingle();
    if (error) throw error;
    if (seen) return false;

    const { data } = await supabase.auth.getSession();
    const { error: insertError } = await supabase.from('unique_views').insert({
      user_id: data.session?.user.id || null,
      visitor_id: visitorId,
      item_id: id,
      item_type: type,
    });
    // Та сама людина вже дивилась з іншого пристрою
    if (insertError?.code === '23505') return false;
    if (insertError) throw insertError;

    // Лічильник фушок база збільшує сама
    if (type !== 'gigs') {
      const { error: countError } = await supabase.rpc('increment_views', { table_name: type, row_id: id });
      if (countError) throw countError;
    }
    return true;
  } catch (error) {
    console.error('View count error:', error);
    return false;
  }
}

// Хто розмістив оголошення, з його оцінкою
async function loadPerson(id) {
  if (!id) return null;
  const [profile, reviews] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, name, avatar_url, joined_date, is_verified_employer')
      .eq('id', id)
      .maybeSingle(),
    supabase.from('profile_reviews').select('rating').eq('profile_id', id),
  ]);
  if (profile.error) console.error('Profile error:', profile.error);
  if (!profile.data) return null;
  const { is_verified_employer: verified, ...person } = profile.data;
  const ratings = (reviews.data || []).map(({ rating }) => rating);
  return {
    ...person,
    isVerifiedEmployer: Boolean(verified),
    reviews_count: ratings.length,
    rating: ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0,
  };
}

// Сторінка вакансії, фушки чи резюме. status: loading, ready, missing (такого немає) або failed (збій зв'язку).
// Оголошення показуємо одразу, а перегляд і автор довантажуються потім
export function useDetail({ type, id, items, getById }) {
  const known = () => items?.find((item) => item.id === id) || null;
  const [state, setState] = useState(() => {
    const item = known();
    return { id, item, person: null, status: item ? 'ready' : 'loading' };
  });
  const [attempt, setAttempt] = useState(0);
  const knownRef = useRef(known);
  knownRef.current = known;

  useEffect(() => {
    let live = true;
    let item = knownRef.current();
    const show = (patch) => live && setState({ id, item, person: null, ...patch });
    show({ status: item ? 'ready' : 'loading' });

    (async () => {
      if (!item) {
        try {
          item = await getById(id);
        } catch (error) {
          console.error('Listing load error:', error);
          show({ status: 'failed' });
          return;
        }
        show({ status: item ? 'ready' : 'missing' });
      }
      if (!item || !live) return;

      loadPerson(item.user_id)
        .then((person) => live && setState((now) => ({ ...now, person })))
        .catch((error) => console.error('Person load error:', error));
      if ((await countView(type, item.id)) && live) {
        setState((now) => ({ ...now, item: { ...now.item, views: (now.item.views ?? 0) + 1 } }));
      }
    })();

    return () => {
      live = false;
    };
  }, [type, id, getById, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  // Адреса вже нова, а дані ще попередні: чуже оголошення не показуємо
  return state.id === id ? { ...state, retry } : { item: null, person: null, status: 'loading', retry };
}
