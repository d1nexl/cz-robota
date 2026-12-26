import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { loadOwnContacts, loadPublicContacts } from '../../utils/contacts';
import { splitSkills } from '../../utils/skills';

const HIDDEN = { showEmail: false, showPhone: false, showLocation: false, showSocial: false };
const TABLES = { job: 'jobs', resume: 'resumes', gig: 'gigs' };

const rows = ({ data, error }, what) => {
  if (error) console.error(`Profile ${what} error:`, error);
  return data || [];
};

async function loadReviews(id) {
  return rows(
    await supabase
      .from('profile_reviews')
      .select('*, reviewer:reviewer_id(name, avatar_url)')
      .eq('profile_id', id)
      .order('created_at', { ascending: false }),
    'reviews',
  );
}

async function loadPosts(id) {
  const lists = await Promise.all(
    Object.entries(TABLES).map(async ([type, table]) =>
      rows(await supabase.from(table).select('*').eq('user_id', id), table).map((post) => ({
        ...post,
        type,
      })),
    ),
  );
  return lists.flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

// Профіль, відгуки й оголошення людини, а також їх зміна
export function useProfile(id, currentUser, refreshKey) {
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!id) {
      setStatus('missing');
      return undefined;
    }
    let live = true;
    setStatus('loading');
    (async () => {
      const own = currentUser?.id === id;
      const [found, contacts, admin, nextReviews, nextPosts] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
        own ? loadOwnContacts(id) : loadPublicContacts(id),
        supabase.from('admins').select('user_id').eq('user_id', id).maybeSingle(),
        loadReviews(id),
        loadPosts(id),
      ]);
      if (!live) return;
      if (found.error) console.error('Profile error:', found.error);
      // Свій профіль показуємо, навіть якщо запису в базі ще немає
      const data =
        found.data || (own ? { id, name: currentUser.name } : null);
      if (!data) {
        setStatus(found.error ? 'error' : 'missing');
        return;
      }
      setProfile({
        ...data,
        email: contacts.email || (own ? currentUser.email : ''),
        phone: contacts.phone,
        name: data.name || 'Користувач',
        skills: splitSkills(data.skills),
        privacy: { ...HIDDEN, ...data.privacy_settings },
        isAdmin: Boolean(admin.data) || data.role === 'admin',
      });
      setReviews(nextReviews);
      setPosts(nextPosts);
      setStatus('ready');
    })().catch((error) => {
      console.error('Profile load failed:', error);
      if (live) setStatus('error');
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, currentUser?.id]);

  // Нове оголошення з'являється у профілі без перезавантаження
  useEffect(() => {
    if (refreshKey && id) loadPosts(id).then(setPosts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // Налаштування збережено в окремому вікні
  useEffect(() => {
    if (!id || currentUser?.id !== id) return undefined;
    const onChange = ({ detail }) =>
      setProfile((prev) => prev && { ...prev, ...detail, privacy: detail.privacy_settings || prev.privacy });
    window.addEventListener('profile-changed', onChange);
    return () => window.removeEventListener('profile-changed', onChange);
  }, [id, currentUser?.id]);

  // patch: колонки таблиці profiles
  const save = useCallback(
    async (patch) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Profile was not updated');
      setProfile((prev) => ({
        ...prev,
        ...patch,
        privacy: patch.privacy_settings || prev.privacy,
      }));
    },
    [id],
  );

  const addReview = async (rating, text) => {
    const { error } = await supabase.from('profile_reviews').insert({
      reviewer_id: currentUser.id,
      profile_id: id,
      rating,
      text,
      created_at: new Date().toISOString(),
    });
    if (error) throw error;
    setReviews(await loadReviews(id));
  };

  const deleteReview = async (reviewId) => {
    const { error } = await supabase
      .from('profile_reviews')
      .delete()
      .eq('id', reviewId)
      .eq('reviewer_id', currentUser.id);
    if (error) throw error;
    setReviews((prev) => prev.filter((review) => review.id !== reviewId));
  };

  const deletePost = async (post) => {
    const { data, error } = await supabase
      .from(TABLES[post.type])
      .delete()
      .eq('id', post.id)
      .eq('user_id', currentUser.id)
      .select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('Post was not deleted');
    setPosts((prev) => prev.filter((item) => item.id !== post.id));
    if (post.type === 'job') window.dispatchEvent(new Event('refresh-jobs'));
  };

  return { profile, reviews, posts, status, save, addReview, deleteReview, deletePost };
}
