import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  Crown,
  Edit3,
  Eye,
  FileText,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  User,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext';
import { useToast } from './ToastContainer';
import { supabase } from '../lib/supabase';
import { loadOwnContacts, loadPublicContacts } from '../utils/contacts';
import ShareModal from './ShareModal';
import VerifiedBadge from './VerifiedBadge';

const cx = (...classes) => classes.filter(Boolean).join(' ');

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_10%_0%,rgba(16,185,129,0.12),transparent_28%),radial-gradient(circle_at_90%_10%,rgba(20,184,166,0.10),transparent_24%),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 sm:px-5 sm:py-7 lg:px-8';

const shellClass = 'mx-auto w-full max-w-[1180px]';

const panelClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_55px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

const softPanelClass =
  'rounded-[24px] border border-slate-200/80 bg-white/80 shadow-[0_12px_35px_rgba(15,23,42,0.045)] ring-1 ring-white/80';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_14px_28px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const ghostButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-700 active:translate-y-0';

const iconButtonClass =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white active:scale-100';

const dangerButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-sm font-black text-white shadow-[0_14px_28px_rgba(220,38,38,0.18)] transition hover:-translate-y-0.5 hover:bg-red-700 active:translate-y-0';

const inputClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const textareaClass =
  'w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatPhoneNumber(phone) {
  if (!phone) return phone;

  let cleaned = phone.replace(/\D/g, '');
  const hasPlus = phone.trim().startsWith('+');

  if (!cleaned) return phone;

  if (!hasPlus && cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  const groups = [];
  let remaining = cleaned;

  if (remaining.length >= 3) {
    groups.push(remaining.slice(0, 3));
    remaining = remaining.slice(3);
  } else {
    groups.push(remaining);
    remaining = '';
  }

  while (remaining.length > 0) {
    const groupSize = remaining.length >= 3 ? 3 : remaining.length;
    groups.push(remaining.slice(0, groupSize));
    remaining = remaining.slice(groupSize);
  }

  const formatted = groups.join(' ');
  return hasPlus ? `+${formatted}` : formatted;
}

function handlePhoneClick(phone) {
  const cleanPhone = phone.replace(/\D/g, '');
  window.location.href = `tel:+${cleanPhone}`;
}

function handleEmailClick(email) {
  window.location.href = `mailto:${email}`;
}

function isUserOnline(profile) {
  if (!profile?.isOnline || !profile?.lastSeen) return false;
  const lastSeenTime = new Date(profile.lastSeen).getTime();
  return Date.now() - lastSeenTime <= 2 * 60 * 1000;
}

function formatLastSeen(lastSeen) {
  if (!lastSeen) return 'був у мережі давно';

  const date = new Date(lastSeen);
  const now = new Date();
  const diffMinutes = Math.floor((now - date) / (1000 * 60));

  if (diffMinutes < 1) return 'в мережі зараз';
  if (diffMinutes < 60) return `був у мережі ${diffMinutes} хв тому`;

  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return `був у мережі сьогодні о ${date.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }

  return `був у мережі ${date.toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
}

function Profile({ onNavigate, onAddPostClick, onSettingsClick, profileData }) {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileInputRef = useRef(null);

  const [privacySettings, setPrivacySettings] = useState({
    showEmail: false,
    showPhone: false,
    showLocation: false,
    showSocial: false,
  });
  const [tempPrivacySettings, setTempPrivacySettings] = useState(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviews, setReviews] = useState([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [showPostsModal, setShowPostsModal] = useState(false);
  const [userPosts, setUserPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [showEditBio, setShowEditBio] = useState(false);
  const [tempBio, setTempBio] = useState('');
  const [showEditSkills, setShowEditSkills] = useState(false);
  const [tempSkills, setTempSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');

  const [shareOpen, setShareOpen] = useState(false);

  const fetchUserPostsCount = async (targetUserId) => {
    try {
      const { count: jobsCount, error: jobsError } = await supabase
        .from('jobs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', targetUserId);

      if (jobsError) console.error('Error counting jobs:', jobsError);

      const { count: resumesCount, error: resumesError } = await supabase
        .from('resumes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', targetUserId);

      if (resumesError) console.error('Error counting resumes:', resumesError);

      return (jobsCount || 0) + (resumesCount || 0);
    } catch (error) {
      console.error('Error fetching posts count:', error);
      return 0;
    }
  };

  const fetchUserPosts = async (targetUserId) => {
    setIsLoadingPosts(true);

    try {
      const { data: jobs, error: jobsError } = await supabase
        .from('jobs')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false });

      if (jobsError) console.error('Error fetching jobs:', jobsError);

      const { data: resumes, error: resumesError } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false });

      if (resumesError) console.error('Error fetching resumes:', resumesError);

      const formattedJobs = (jobs || []).map((job) => ({
        id: job.id,
        title: job.title,
        type: 'job',
        typeLabel: 'Вакансія',
        created_at: job.created_at,
        views: job.views || 0,
      }));

      const formattedResumes = (resumes || []).map((resume) => ({
        id: resume.id,
        title: resume.title,
        type: 'resume',
        typeLabel: 'Резюме',
        created_at: resume.created_at,
        views: resume.views || 0,
      }));

      setUserPosts(
        [...formattedJobs, ...formattedResumes].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at),
        ),
      );
    } catch (error) {
      console.error('Error fetching user posts:', error);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const fetchReviews = async (targetUserId) => {
    try {
      const { data, error } = await supabase
        .from('profile_reviews')
        .select('*, reviewer:reviewer_id(name, avatar_url)')
        .eq('profile_id', targetUserId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setReviews(
        (data || []).map((review) => ({
          id: review.id,
          reviewerId: review.reviewer_id,
          author: review.reviewer?.name || 'Користувач',
          authorAvatar: review.reviewer?.avatar_url,
          rating: review.rating,
          text: review.text,
          date: new Date(review.created_at).toLocaleDateString('uk-UA', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
        })),
      );
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      const targetUserId = userId || currentUser?.id;

      if (!targetUserId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const { data: dbProfile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', targetUserId)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching profile:', error);
        }

        let isAdmin = false;

        if (dbProfile) {
          const { data: adminData, error: adminError } = await supabase
            .from('admins')
            .select('user_id')
            .eq('user_id', targetUserId)
            .maybeSingle();

          if (!adminError && adminData) isAdmin = true;
        }

        let profileObject;

        if (dbProfile) {
          const contacts = await (currentUser?.id === targetUserId
            ? loadOwnContacts(targetUserId)
            : loadPublicContacts(targetUserId));

          const { data: reviewsData } = await supabase
            .from('profile_reviews')
            .select('rating')
            .eq('profile_id', targetUserId);

          const avgRating =
            reviewsData && reviewsData.length > 0
              ? reviewsData.reduce((acc, rev) => acc + rev.rating, 0) /
                reviewsData.length
              : 0;

          const userPostsCount = await fetchUserPostsCount(targetUserId);

          profileObject = {
            id: targetUserId,
            name: dbProfile.name || `Користувач ${targetUserId.slice(0, 8)}`,
            ...contacts,
            location: dbProfile.location || '',
            bio: dbProfile.bio || '',
            experience: dbProfile.experience || '',
            skills: dbProfile.skills || [],
            joinedDate: dbProfile.joined_date || new Date().toISOString(),
            role: dbProfile.role || 'jobseeker',
            isAdmin,
            avatarUrl: dbProfile.avatar_url || null,
            socialLinks: dbProfile.social_links || {},
            isOnline: dbProfile.is_online || false,
            lastSeen: dbProfile.last_seen || null,
            stats: {
              jobsPosted: userPostsCount,
              responses: dbProfile.responses || 0,
              reviews: reviewsData?.length || 0,
              rating: avgRating,
              profileViews: dbProfile.profile_views || 0,
            },
            lastNameChange:
              dbProfile.last_name_change || new Date().toISOString(),
              isVerifiedEmployer: dbProfile?.is_verified_employer || false,
          };

          setPrivacySettings(
            dbProfile.privacy_settings || {
              showEmail: false,
              showPhone: false,
              showLocation: false,
              showSocial: false,
            },
          );
        } else {
          profileObject = {
            id: targetUserId,
            name: `Користувач ${targetUserId.slice(0, 8)}`,
            email: '',
            phone: '',
            location: '',
            bio: '',
            experience: '',
            skills: [],
            joinedDate: new Date().toISOString(),
            role: 'jobseeker',
            isAdmin: false,
            avatarUrl: null,
            socialLinks: {},
            isOnline: false,
            lastSeen: null,
            stats: {
              jobsPosted: 0,
              responses: 0,
              reviews: 0,
              rating: 0,
              profileViews: 0,
            },
            lastNameChange: new Date().toISOString(),
          };
        }

        setProfile(profileObject);
        setTempBio(profileObject.bio);
        setTempSkills([...profileObject.skills]);
        setAvatarPreview(profileObject.avatarUrl || null);
        await fetchReviews(targetUserId);
      } catch (error) {
        console.error('Error in fetchProfile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [userId, currentUser?.id]);

  useEffect(() => {
    setIsOwnProfile(userId === currentUser?.id || (!userId && !!currentUser));
  }, [userId, currentUser?.id]);

  useEffect(() => {
    if (showPostsModal || showPrivacyModal || showDeleteConfirm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [showPostsModal, showPrivacyModal, showDeleteConfirm]);

  const profileMeta = useMemo(() => {
    if (!profile) return null;

    const isEmployer = profile.role === 'employer';

    return {
      isAdmin: profile.isAdmin || profile.role === 'admin',
      isEmployer,
      roleLabel: isEmployer ? 'Роботодавець' : 'Шукач роботи',
      roleHint: isEmployer
        ? 'розміщує вакансії та шукає працівників'
        : 'шукає роботу та відгукується на вакансії',
      RoleIcon: isEmployer ? Building2 : UserCheck,
      online: isUserOnline(profile),
      lastSeen: formatLastSeen(profile.lastSeen),
    };
  }, [profile]);

  const profileUrl = profile
    ? `${window.location.origin}/profile/${profile.id}`
    : window.location.href;

  const checkIfUserReviewed = async (targetUserId) => {
    if (!currentUser) return false;

    try {
      const { data, error } = await supabase
        .from('profile_reviews')
        .select('id')
        .eq('reviewer_id', currentUser.id)
        .eq('profile_id', targetUserId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      console.error('Error checking review:', error);
      return false;
    }
  };

  const openPrivacyModal = () => {
    const currentProfile = profileData || profile;

    setTempPrivacySettings({
      showEmail:
        currentProfile?.email?.trim() !== ''
          ? privacySettings.showEmail
          : false,
      showPhone:
        currentProfile?.phone?.trim() !== ''
          ? privacySettings.showPhone
          : false,
      showLocation:
        currentProfile?.location?.trim() !== ''
          ? privacySettings.showLocation
          : false,
      showSocial: privacySettings.showSocial || false,
    });

    setShowPrivacyModal(true);
  };

  const savePrivacySettings = async () => {
    if (!tempPrivacySettings) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ privacy_settings: tempPrivacySettings })
        .eq('id', profile.id);

      if (error) throw error;

      setPrivacySettings(tempPrivacySettings);
      setShowPrivacyModal(false);
      showToast('Налаштування приватності збережено', 'success', 2000);
    } catch (error) {
      console.error('Error saving privacy settings:', error);
      showToast('Помилка при збереженні налаштувань', 'error', 2000);
    }
  };

  const handleAddReview = async () => {
    if (!reviewText.trim()) {
      showToast('Будь ласка, напишіть відгук', 'error', 3000);
      return;
    }

    if (!currentUser) {
      showToast('Увійдіть в акаунт, щоб залишити відгук', 'error', 3000);
      return;
    }

    const hasReviewed = await checkIfUserReviewed(profile.id);

    if (hasReviewed) {
      showToast('Ви вже залишили відгук цьому користувачу', 'warning', 4000);
      return;
    }

    setIsSubmittingReview(true);

    try {
      const { error } = await supabase.from('profile_reviews').insert({
        reviewer_id: currentUser.id,
        profile_id: profile.id,
        rating: reviewRating,
        text: reviewText,
        created_at: new Date().toISOString(),
      });

      if (error) throw error;

      await fetchReviews(profile.id);

      const { data: reviewsData } = await supabase
        .from('profile_reviews')
        .select('rating')
        .eq('profile_id', profile.id);

      const avgRating =
        reviewsData && reviewsData.length > 0
          ? reviewsData.reduce((acc, rev) => acc + rev.rating, 0) /
            reviewsData.length
          : 0;

      setProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          rating: avgRating,
          reviews: reviewsData?.length || 0,
        },
      }));

      setReviewText('');
      setReviewRating(5);
      showToast('Відгук додано!', 'success', 2000);
    } catch (error) {
      console.error('Error adding review:', error);
      showToast('Помилка при додаванні відгуку', 'error', 2000);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const { error } = await supabase
        .from('profile_reviews')
        .delete()
        .eq('id', reviewId)
        .eq('reviewer_id', currentUser.id);

      if (error) throw error;

      await fetchReviews(profile.id);

      const { data: reviewsData } = await supabase
        .from('profile_reviews')
        .select('rating')
        .eq('profile_id', profile.id);

      const avgRating =
        reviewsData && reviewsData.length > 0
          ? reviewsData.reduce((acc, rev) => acc + rev.rating, 0) /
            reviewsData.length
          : 0;

      setProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          rating: avgRating,
          reviews: reviewsData?.length || 0,
        },
      }));

      showToast('Відгук видалено', 'success', 2000);
    } catch (error) {
      console.error('Error deleting review:', error);
      showToast('Помилка при видаленні відгуку', 'error', 2000);
    }
  };

  const handleAvatarClick = () => {
    if (isOwnProfile) fileInputRef.current?.click();
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Файл занадто великий. Максимум 2MB', 'error', 2000);
      return;
    }

    if (!file.type.startsWith('image/')) {
      showToast('Будь ласка, оберіть зображення', 'error', 2000);
      return;
    }

    const reader = new FileReader();

    reader.onloadend = async () => {
      const avatarData = reader.result;
      setAvatarPreview(avatarData);

      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarData })
        .eq('id', profile.id);

      if (error) {
        console.error('Error saving avatar:', error);
        showToast('Помилка при збереженні аватара', 'error', 2000);
      } else {
        showToast('Аватар оновлено', 'success', 2000);
      }
    };

    reader.readAsDataURL(file);
  };

  const updateBio = async () => {
    if (!isOwnProfile) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ bio: tempBio })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile((prev) => ({ ...prev, bio: tempBio }));
      setShowEditBio(false);
      showToast('Опис профілю оновлено', 'success', 2000);
    } catch (error) {
      console.error('Error updating bio:', error);
      showToast('Помилка при оновленні', 'error', 2000);
    }
  };

  const updateSkills = async () => {
    if (!isOwnProfile) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ skills: tempSkills })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile((prev) => ({ ...prev, skills: tempSkills }));
      setShowEditSkills(false);
      showToast('Навички оновлено', 'success', 2000);
    } catch (error) {
      console.error('Error updating skills:', error);
      showToast('Помилка при оновленні', 'error', 2000);
    }
  };

  const addSkill = () => {
    const value = newSkill.trim();
    if (value && !tempSkills.includes(value)) {
      setTempSkills((prev) => [...prev, value]);
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove) => {
    setTempSkills((prev) => prev.filter((skill) => skill !== skillToRemove));
  };

  const isFieldFilled = (fieldName) => {
    const currentProfile = profileData || profile;
    const fieldMap = {
      showEmail: 'email',
      showPhone: 'phone',
      showLocation: 'location',
    };

    const actualField = fieldMap[fieldName] || fieldName;
    const value = currentProfile?.[actualField];
    return typeof value === 'string' && value.trim() !== '';
  };

  const handlePrivacyToggle = (field, value) => {
    if (value && !isFieldFilled(field)) {
      const names = {
        showEmail: 'Email',
        showPhone: 'Телефон',
        showLocation: 'Місто',
      };

      showToast(
        `Спочатку заповніть поле ${names[field]} в налаштуваннях профілю`,
        'warning',
        3000,
      );
      return;
    }

    setTempPrivacySettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleStatsClick = async () => {
    const targetUserId = userId || currentUser?.id;
    if (!targetUserId) return;

    await fetchUserPosts(targetUserId);
    setShowPostsModal(true);
  };

  const handleDeletePost = async () => {
    if (!postToDelete) return;

    try {
      const table = postToDelete.type === 'job' ? 'jobs' : 'resumes';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', postToDelete.id);

      if (error) throw error;

      setUserPosts((prev) =>
        prev.filter((post) => post.id !== postToDelete.id),
      );
      setProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          jobsPosted: Math.max(0, (prev.stats.jobsPosted || 1) - 1),
        },
      }));

      showToast('Оголошення видалено', 'success', 2000);
    } catch (error) {
      console.error('Error deleting post:', error);
      showToast('Помилка при видаленні оголошення', 'error', 2000);
    } finally {
      setShowDeleteConfirm(false);
      setPostToDelete(null);
    }
  };

  const renderStars = (rating, size = 16) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={star <= rating ? '#f59e0b' : 'none'}
          stroke="#f59e0b"
          strokeWidth={1.8}
        />
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <div className={pageClass}>
        <div className="flex min-h-[72vh] flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="h-14 w-14 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
            <div className="absolute inset-0 flex items-center justify-center text-emerald-600">
              <User size={20} />
            </div>
          </div>
          <p className="text-sm font-black text-slate-500">
            Завантаження профілю...
          </p>
        </div>
      </div>
    );
  }

  if (!profile || !profileMeta) {
    return (
      <div className={pageClass}>
        <div className="mx-auto flex min-h-[72vh] max-w-md items-center justify-center">
          <div className={cx(panelClass, 'w-full p-7 text-center')}>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-red-50 text-red-500 ring-1 ring-red-100">
              <AlertCircle size={34} />
            </div>
            <h2 className="mt-4 text-2xl font-black tracking-[-0.04em] text-slate-950">
              Профіль не знайдено
            </h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              Користувача з таким ID не існує або профіль ще не створено.
            </p>
            <button
              type="button"
              className={cx(primaryButtonClass, 'mt-5 w-full')}
              onClick={() => onNavigate?.('home', 'vacancies')}
            >
              Повернутись на головну
            </button>
          </div>
        </div>
      </div>
    );
  }

  const profileShareTitle = `Профіль ${profile.name} на Robota-CZ`;
  const visibleContactsCount = [
    privacySettings.showEmail && profile.email,
    privacySettings.showPhone && profile.phone,
    privacySettings.showLocation && profile.location,
  ].filter(Boolean).length;

  return (
    <div className={pageClass}>
      <div className={shellClass}>
        <section className={cx(panelClass, 'relative overflow-hidden')}>
          <div className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(circle_at_18%_20%,rgba(255,255,255,0.35),transparent_24%),linear-gradient(135deg,#059669_0%,#0f766e_52%,#0f172a_120%)] sm:h-36" />

          <div className="absolute right-3 top-3 z-20 flex gap-2 sm:right-5 sm:top-5">
            {isOwnProfile && (
              <button
                type="button"
                className={iconButtonClass}
                onClick={() => onSettingsClick?.()}
                aria-label="Налаштування"
              >
                <Settings size={18} />
              </button>
            )}

            <button
              type="button"
              className={iconButtonClass}
              onClick={() => setShareOpen(true)}
              aria-label="Поділитися"
            >
              <Share2 size={18} />
            </button>
          </div>

          <div className="relative px-4 pb-5 pt-20 sm:px-6 sm:pb-6 sm:pt-24 lg:px-8">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
              <div className="flex min-w-0 flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:text-left">
                <div
                  className={cx(
                    'group relative h-28 w-28 shrink-0 rounded-[32px] bg-white p-1.5 shadow-[0_18px_50px_rgba(15,23,42,0.22)] ring-1 ring-white/80 sm:h-32 sm:w-32',
                    isOwnProfile && 'cursor-pointer',
                  )}
                  onClick={handleAvatarClick}
                >
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt={profile.name}
                      className="h-full w-full rounded-[27px] object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-[27px] bg-gradient-to-br from-emerald-500 to-teal-600 text-4xl font-black text-white">
                      {getInitials(profile.name)}
                    </div>
                  )}

                  {isOwnProfile && (
                    <div className="absolute inset-1.5 flex items-center justify-center rounded-[27px] bg-slate-950/55 text-white opacity-0 transition group-hover:opacity-100">
                      <Camera size={24} />
                    </div>
                  )}

                  <span
                    className={cx(
                      'absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-2xl border-4 border-white shadow-sm',
                      profileMeta.online
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-400',
                    )}
                    title={profileMeta.online ? 'В мережі' : 'Не в мережі'}
                  >
                    <Clock3 size={15} />
                  </span>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    hidden
                  />
                </div>

                <div className="min-w-0 sm:pb-2">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <span
                      className={cx(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-black',
                        profileMeta.isEmployer
                          ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                          : 'border-blue-100 bg-blue-50 text-blue-700',
                      )}
                    >
                      <profileMeta.RoleIcon size={14} />
                      {profileMeta.roleLabel}
                    </span>

                     {/* ДОДАЄМО БЕЙДЖ, ЯКЩО КОРИСТУВАЧ - ПЕРЕВІРЕНИЙ РОБОТОДАВЕЦЬ */}
  {profileMeta.isEmployer && profile?.isVerifiedEmployer && (
    <VerifiedBadge size="md" />
  )}

                    {profileMeta.isAdmin && (
                      <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700">
                        <Crown size={14} />
                        Команда Robota-CZ
                      </span>
                    )}
                  </div>

                  <h1 className="mt-3 max-w-full truncate text-[28px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[24px] sm:text-[34px]">
                    {profile.name}
                  </h1>
                </div>
              </div>

              <div className="grid gap-2 lg:justify-items-end">
                <StatusPill
                  Icon={CalendarDays}
                  label="На сайті"
                  value={new Date(profile.joinedDate).toLocaleDateString(
                    'uk-UA',
                    {
                      month: 'long',
                      year: 'numeric',
                    },
                  )}
                />
                <StatusPill
                  Icon={Clock3}
                  label="Активність"
                  value={
                    profileMeta.online ? 'в мережі зараз' : profileMeta.lastSeen
                  }
                  highlight={profileMeta.online}
                />
                {privacySettings.showLocation && profile.location && (
                  <StatusPill
                    Icon={MapPin}
                    label="Місто"
                    value={profile.location}
                  />
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:hidden">
              {isOwnProfile && (
                <button
                  type="button"
                  className={primaryButtonClass}
                  onClick={() => onSettingsClick?.()}
                >
                  <Edit3 size={16} />
                  Редагувати профіль
                </button>
              )}
              <button
                type="button"
                className={ghostButtonClass}
                onClick={() => setShareOpen(true)}
              >
                <Share2 size={16} />
                Поділитися
              </button>
            </div>
          </div>
        </section>

        <section className="mt-4 grid gap-3 md:grid-cols-3">
          <MetricCard
            Icon={FileText}
            value={profile.stats.jobsPosted}
            label={
              profileMeta.isEmployer ? 'Оголошень розміщено' : 'Публікацій'
            }
            hint="вакансії та резюме"
            onClick={handleStatsClick}
          />
          <MetricCard
            Icon={Star}
            value={profile.stats.reviews}
            label="Відгуків"
            hint={
              profile.stats.reviews > 0
                ? `рейтинг ${profile.stats.rating.toFixed(1)}/5`
                : 'ще немає оцінок'
            }
            onClick={() => setActiveTab('reviews')}
            tone="amber"
          />
          <MetricCard
            Icon={LockKeyhole}
            value={visibleContactsCount}
            label="Відкритих контактів"
            hint={
              isOwnProfile ? 'налаштовується вами' : 'доступно для перегляду'
            }
            onClick={() => setActiveTab('contacts')}
            tone="slate"
          />
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <aside className={cx(panelClass, 'sticky top-4 hidden p-2 lg:block')}>
            <ProfileNav
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              reviewsCount={reviews.length}
            />
          </aside>

          <div className="lg:hidden">
            <div className={cx(panelClass, 'grid grid-cols-4 gap-1 p-1.5')}>
              <MobileNav
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                reviewsCount={reviews.length}
              />
            </div>
          </div>

          <main className="min-w-0">
            {activeTab === 'overview' && (
              <div className="grid gap-4">
                <SectionCard
                  icon={<Info size={18} />}
                  title="Коротко про користувача"
                  action={
                    isOwnProfile && !showEditBio ? (
                      <button
                        type="button"
                        className={ghostButtonClass}
                        onClick={() => setShowEditBio(true)}
                      >
                        <Edit3 size={15} />
                        <span className="max-[380px]:hidden">Змінити</span>
                      </button>
                    ) : null
                  }
                >
                  {showEditBio ? (
                    <div className="grid gap-3">
                      <textarea
                        className={textareaClass}
                        value={tempBio}
                        onChange={(event) => setTempBio(event.target.value)}
                        rows={5}
                        placeholder="Наприклад: хто ви, яку роботу шукаєте або яких працівників наймаєте..."
                      />
                      <div className="grid gap-2 sm:flex">
                        <button
                          type="button"
                          className={primaryButtonClass}
                          onClick={updateBio}
                        >
                          <CheckCircle2 size={16} />
                          Зберегти
                        </button>
                        <button
                          type="button"
                          className={ghostButtonClass}
                          onClick={() => {
                            setShowEditBio(false);
                            setTempBio(profile.bio);
                          }}
                        >
                          Скасувати
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm font-semibold leading-7 text-slate-600">
                      {profile.bio ||
                        (isOwnProfile
                          ? 'Додайте короткий опис, щоб роботодавцям або кандидатам було зрозуміло, хто ви і що шукаєте.'
                          : 'Користувач поки не додав опис профілю.')}
                    </p>
                  )}
                </SectionCard>

                {profile.experience && (
                  <SectionCard
                    icon={<BriefcaseBusiness size={18} />}
                    title="Досвід / напрямок"
                  >
                    <p className="whitespace-pre-wrap text-sm font-semibold leading-7 text-slate-600">
                      {profile.experience}
                    </p>
                  </SectionCard>
                )}

                <SectionCard
                  icon={<Sparkles size={18} />}
                  title="Що видно іншим"
                >
                  <div className="grid gap-3 sm:grid-cols-3">
                    <VisibilityTile
                      Icon={Mail}
                      label="Email"
                      enabled={privacySettings.showEmail && !!profile.email}
                    />
                    <VisibilityTile
                      Icon={Phone}
                      label="Телефон"
                      enabled={privacySettings.showPhone && !!profile.phone}
                    />
                    <VisibilityTile
                      Icon={MapPin}
                      label="Місто"
                      enabled={
                        privacySettings.showLocation && !!profile.location
                      }
                    />
                  </div>
                </SectionCard>
              </div>
            )}

            {activeTab === 'contacts' && (
              <SectionCard
                icon={<ShieldCheck size={18} />}
                title="Контакти та приватність"
                subtitle="Тут показуються тільки ті дані, які користувач дозволив показувати."
                action={
                  isOwnProfile ? (
                    <button
                      type="button"
                      className={ghostButtonClass}
                      onClick={openPrivacyModal}
                    >
                      <LockKeyhole size={15} />
                      <span className="max-[380px]:hidden">Керувати</span>
                    </button>
                  ) : null
                }
              >
                <div className="grid gap-3">
                  {privacySettings.showEmail && profile.email && (
                    <ContactRow
                      Icon={Mail}
                      label="Email"
                      value={profile.email}
                      onClick={() => handleEmailClick(profile.email)}
                    />
                  )}

                  {privacySettings.showPhone && profile.phone && (
                    <ContactRow
                      Icon={Phone}
                      label="Телефон"
                      value={formatPhoneNumber(profile.phone)}
                      onClick={() => handlePhoneClick(profile.phone)}
                    />
                  )}

                  {privacySettings.showLocation && profile.location && (
                    <ContactRow
                      Icon={MapPin}
                      label="Місто"
                      value={profile.location}
                    />
                  )}

                  <ContactRow
                    Icon={CalendarDays}
                    label="Дата реєстрації"
                    value={new Date(profile.joinedDate).toLocaleDateString(
                      'uk-UA',
                      {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      },
                    )}
                  />

                  {profile.stats.profileViews > 0 && (
                    <ContactRow
                      Icon={Eye}
                      label="Перегляди профілю"
                      value={profile.stats.profileViews}
                    />
                  )}

                  {visibleContactsCount === 0 && (
                    <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center">
                      <LockKeyhole
                        className="mx-auto text-slate-300"
                        size={34}
                      />
                      <p className="mt-3 text-sm font-black text-slate-700">
                        Контакти приховані
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs font-semibold leading-5 text-slate-400">
                        Користувач не відкрив email, телефон або місто для
                        публічного перегляду.
                      </p>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {activeTab === 'skills' && (
              <SectionCard
                icon={<Zap size={18} />}
                title="Навички та сильні сторони"
                subtitle="Для шукача це навички, для роботодавця — сфери, з якими він працює."
                action={
                  isOwnProfile && !showEditSkills ? (
                    <button
                      type="button"
                      className={ghostButtonClass}
                      onClick={() => setShowEditSkills(true)}
                    >
                      <Edit3 size={15} />
                      <span className="max-[380px]:hidden">Змінити</span>
                    </button>
                  ) : null
                }
              >
                {showEditSkills ? (
                  <div className="grid gap-4">
                    <div className="flex flex-wrap gap-2">
                      {tempSkills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-700"
                        >
                          {skill}
                          <button
                            type="button"
                            className="text-slate-400 transition hover:text-red-500"
                            onClick={() => removeSkill(skill)}
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <input
                        type="text"
                        className={inputClass}
                        value={newSkill}
                        onChange={(event) => setNewSkill(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Наприклад: склад, пакування, чеська, водійські права..."
                      />
                      <button
                        type="button"
                        className={primaryButtonClass}
                        onClick={addSkill}
                      >
                        <Plus size={16} />
                        Додати
                      </button>
                    </div>

                    <div className="grid gap-2 sm:flex">
                      <button
                        type="button"
                        className={primaryButtonClass}
                        onClick={updateSkills}
                      >
                        <Check size={16} />
                        Зберегти
                      </button>
                      <button
                        type="button"
                        className={ghostButtonClass}
                        onClick={() => {
                          setShowEditSkills(false);
                          setTempSkills([...profile.skills]);
                        }}
                      >
                        Скасувати
                      </button>
                    </div>
                  </div>
                ) : profile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, index) => (
                      <span
                        key={`${skill}-${index}`}
                        className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-xs font-black text-emerald-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <EmptyBlock
                    icon={<Zap size={32} />}
                    title="Навички ще не додані"
                    text={
                      isOwnProfile
                        ? 'Додайте кілька навичок, щоб профіль виглядав зрозуміліше.'
                        : 'Користувач ще не додав навички.'
                    }
                  />
                )}
              </SectionCard>
            )}

            {activeTab === 'reviews' && (
              <div className="grid gap-4">
                {!isOwnProfile && currentUser && (
                  <SectionCard
                    icon={<Star size={18} />}
                    title="Залишити відгук"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm font-bold text-slate-500">
                        Оцінка:
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className="transition hover:scale-110 active:scale-95"
                            onClick={() => setReviewRating(star)}
                          >
                            <Star
                              size={26}
                              fill={reviewRating >= star ? '#f59e0b' : 'none'}
                              stroke="#f59e0b"
                              strokeWidth={1.8}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      className={cx(textareaClass, 'mt-4')}
                      placeholder="Напишіть короткий відгук про співпрацю або спілкування..."
                      value={reviewText}
                      onChange={(event) => setReviewText(event.target.value)}
                      rows={4}
                    />

                    <button
                      type="button"
                      className={cx(
                        primaryButtonClass,
                        'mt-3 w-full sm:w-auto',
                      )}
                      onClick={handleAddReview}
                      disabled={isSubmittingReview}
                    >
                      <Send size={16} />
                      {isSubmittingReview
                        ? 'Відправляється...'
                        : 'Залишити відгук'}
                    </button>
                  </SectionCard>
                )}

                {reviews.length > 0 ? (
                  reviews.map((review) => (
                    <article
                      key={review.id}
                      className={cx(panelClass, 'p-4 sm:p-5')}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black text-white">
                            {review.authorAvatar ? (
                              <img
                                src={review.authorAvatar}
                                alt={review.author}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              getInitials(review.author)
                            )}
                          </div>
                          <div className="min-w-0">
                            <strong className="block truncate text-sm font-black text-slate-950">
                              {review.author}
                            </strong>
                            <div className="mt-1">
                              {renderStars(review.rating)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pl-14 sm:pl-0">
                          <span className="text-xs font-bold text-slate-400">
                            {review.date}
                          </span>
                          {currentUser &&
                            review.reviewerId === currentUser.id && (
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                                onClick={() => handleDeleteReview(review.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                        </div>
                      </div>

                      <p className="mt-4 text-sm font-semibold leading-7 text-slate-600">
                        {review.text}
                      </p>
                    </article>
                  ))
                ) : (
                  <EmptyBlock
                    icon={<MessageCircle size={34} />}
                    title="Відгуків ще немає"
                    text={
                      !isOwnProfile && currentUser
                        ? 'Можете залишити перший відгук про цього користувача.'
                        : 'Коли хтось залишить відгук, він з’явиться тут.'
                    }
                  />
                )}
              </div>
            )}
          </main>
        </section>
      </div>

      {showPrivacyModal && tempPrivacySettings && (
        <Modal onClose={() => setShowPrivacyModal(false)}>
          <ModalHeader
            icon={<LockKeyhole size={18} />}
            title="Приватність профілю"
            onClose={() => setShowPrivacyModal(false)}
          />

          <div className="grid gap-1 p-4 sm:p-5">
            <PrivacyOption
              Icon={Mail}
              title="Показувати email"
              description={
                profile.email ? profile.email : 'Email не заповнений'
              }
              checked={tempPrivacySettings.showEmail}
              disabled={!isFieldFilled('email')}
              onChange={(value) => handlePrivacyToggle('showEmail', value)}
            />
            <PrivacyOption
              Icon={Phone}
              title="Показувати телефон"
              description={
                profile.phone
                  ? formatPhoneNumber(profile.phone)
                  : 'Телефон не заповнений'
              }
              checked={tempPrivacySettings.showPhone}
              disabled={!isFieldFilled('phone')}
              onChange={(value) => handlePrivacyToggle('showPhone', value)}
            />
            <PrivacyOption
              Icon={MapPin}
              title="Показувати місто"
              description={profile.location || 'Місто не заповнене'}
              checked={tempPrivacySettings.showLocation}
              disabled={!isFieldFilled('location')}
              onChange={(value) => handlePrivacyToggle('showLocation', value)}
            />
          </div>

          <div className="border-t border-slate-100 p-4 sm:p-5">
            <button
              type="button"
              className={cx(primaryButtonClass, 'w-full')}
              onClick={savePrivacySettings}
            >
              <Check size={16} />
              Зберегти налаштування
            </button>
          </div>
        </Modal>
      )}

      {showPostsModal && (
        <Modal onClose={() => setShowPostsModal(false)} large>
          <ModalHeader
            icon={<FileText size={18} />}
            title={isOwnProfile ? 'Мої оголошення' : 'Оголошення користувача'}
            onClose={() => setShowPostsModal(false)}
          />

          <div className="max-h-[70dvh] overflow-y-auto p-4 sm:p-5">
            {isLoadingPosts ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />
                <p className="text-sm font-bold text-slate-500">
                  Завантаження...
                </p>
              </div>
            ) : userPosts.length > 0 ? (
              <div className="grid gap-3">
                {userPosts.map((post) => (
                  <div
                    key={`${post.type}-${post.id}`}
                    className="grid gap-3 rounded-[22px] border border-slate-200 bg-slate-50/70 p-3 transition hover:bg-white sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <button
                      type="button"
                      className="flex min-w-0 items-center gap-3 text-left"
                      onClick={() => {
                        setShowPostsModal(false);
                        navigate(
                          post.type === 'job'
                            ? `/job/${post.id}`
                            : `/resume/${post.id}`,
                        );
                      }}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                        {post.type === 'job' ? (
                          <BriefcaseBusiness size={18} />
                        ) : (
                          <User size={18} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-slate-900">
                          {post.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-black text-slate-600">
                            {post.typeLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                            <Eye size={12} />
                            {post.views || 0}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {new Date(post.created_at).toLocaleDateString(
                              'uk-UA',
                            )}
                          </span>
                        </div>
                      </div>
                    </button>

                    {isOwnProfile && (
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 text-sm font-black text-red-600 transition hover:bg-red-100 sm:w-10 sm:px-0"
                        onClick={() => {
                          setPostToDelete(post);
                          setShowDeleteConfirm(true);
                        }}
                      >
                        <Trash2 size={16} />
                        <span className="sm:hidden">Видалити</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyBlock
                icon={<FileText size={34} />}
                title="Оголошень ще немає"
                text={
                  isOwnProfile
                    ? 'Створіть перше оголошення або резюме.'
                    : 'Користувач ще нічого не опублікував.'
                }
                action={
                  isOwnProfile ? (
                    <button
                      type="button"
                      className={primaryButtonClass}
                      onClick={() => {
                        setShowPostsModal(false);
                        onAddPostClick?.();
                      }}
                    >
                      <Plus size={16} />
                      Створити оголошення
                    </button>
                  ) : null
                }
              />
            )}
          </div>
        </Modal>
      )}

      {showDeleteConfirm && postToDelete && (
        <Modal onClose={() => setShowDeleteConfirm(false)} small>
          <div className="border-b border-red-100 bg-red-50 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-red-600 ring-1 ring-red-100">
                <AlertCircle size={22} />
              </div>
              <h3 className="text-base font-black text-red-700">
                Видалити оголошення?
              </h3>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-sm font-semibold leading-6 text-slate-600">
              Ви впевнені, що хочете видалити{' '}
              <strong className="text-slate-950">“{postToDelete.title}”</strong>
              ?
            </p>
            <p className="mt-2 text-xs font-bold text-slate-400">
              Цю дію не можна скасувати.
            </p>
          </div>

          <div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-2 sm:p-5">
            <button
              type="button"
              className={ghostButtonClass}
              onClick={() => setShowDeleteConfirm(false)}
            >
              Скасувати
            </button>
            <button
              type="button"
              className={dangerButtonClass}
              onClick={handleDeletePost}
            >
              <Trash2 size={16} />
              Видалити
            </button>
          </div>
        </Modal>
      )}

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={profileShareTitle}
        description="Поділись профілем або скопіюй посилання"
        modalTitle="Поділитися профілем"
        url={profileUrl}
      />
    </div>
  );
}

function ProfileNav({ activeTab, setActiveTab, reviewsCount }) {
  const items = [
    {
      id: 'overview',
      label: 'Огляд профілю',
      hint: 'опис та досвід',
      Icon: Info,
    },
    {
      id: 'contacts',
      label: 'Контакти',
      hint: 'приватність і зв’язок',
      Icon: ShieldCheck,
    },
    { id: 'skills', label: 'Навички', hint: 'сильні сторони', Icon: Zap },
    {
      id: 'reviews',
      label: 'Відгуки',
      hint: `${reviewsCount} відгуків`,
      Icon: Star,
    },
  ];

  return (
    <div className="grid gap-1">
      {items.map(({ id, label, hint, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setActiveTab(id)}
          className={cx(
            'flex items-center gap-3 rounded-[22px] p-3 text-left transition',
            activeTab === id
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_14px_28px_rgba(16,185,129,0.22)]'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
          )}
        >
          <span
            className={cx(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl',
              activeTab === id
                ? 'bg-white/18 text-white'
                : 'bg-slate-50 text-emerald-600 ring-1 ring-slate-100',
            )}
          >
            <Icon size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-black">{label}</span>
            <span
              className={cx(
                'mt-0.5 block text-xs font-semibold',
                activeTab === id ? 'text-white/75' : 'text-slate-400',
              )}
            >
              {hint}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

function MobileNav({ activeTab, setActiveTab, reviewsCount }) {
  const items = [
    { id: 'overview', label: 'Огляд', Icon: Info },
    { id: 'contacts', label: 'Контакти', Icon: ShieldCheck },
    { id: 'skills', label: 'Навички', Icon: Zap },
    { id: 'reviews', label: 'Відгуки', Icon: Star, count: reviewsCount },
  ];

  return items.map(({ id, label, Icon, count }) => (
    <button
      key={id}
      type="button"
      onClick={() => setActiveTab(id)}
      className={cx(
        'relative inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-black transition max-[360px]:text-[10px]',
        activeTab === id
          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_22px_rgba(16,185,129,0.22)]'
          : 'text-slate-500 hover:bg-slate-50',
      )}
    >
      <Icon size={14} className="shrink-0" />
      <span className="truncate">{label}</span>
      {count > 0 && id === 'reviews' && (
        <span
          className={cx(
            'absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black',
            activeTab === id
              ? 'bg-white text-emerald-700'
              : 'bg-emerald-100 text-emerald-700',
          )}
        >
          {count}
        </span>
      )}
    </button>
  ));
}

function MetricCard({ Icon, value, label, hint, tone = 'emerald', onClick }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    slate: 'bg-slate-50 text-slate-600 ring-slate-100',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        panelClass,
        'group flex items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_rgba(15,23,42,0.09)] max-[380px]:gap-3 max-[380px]:p-3',
      )}
    >
      <span
        className={cx(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 max-[380px]:h-10 max-[380px]:w-10',
          tones[tone],
        )}
      >
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-2xl font-black leading-none tracking-[-0.04em] text-slate-950 max-[380px]:text-xl">
          {value}
        </span>
        <span className="mt-1 block truncate text-xs font-black text-slate-700">
          {label}
        </span>
        <span className="mt-0.5 block truncate text-[11px] font-bold text-slate-400">
          {hint}
        </span>
      </span>
      <ArrowUpRight
        className="hidden text-slate-300 transition group-hover:text-emerald-500 sm:block"
        size={18}
      />
    </button>
  );
}

function StatusPill({ Icon, label, value, highlight = false }) {
  return (
    <div
      className={cx(
        'inline-flex max-w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-bold ring-1 lg:justify-end',
        highlight
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
          : 'bg-slate-50 text-slate-500 ring-slate-200',
      )}
    >
      <Icon size={14} className="shrink-0" />
      <span className="shrink-0 text-slate-400">{label}:</span>
      <span className="truncate">{value}</span>
    </div>
  );
}

function SectionCard({ icon, title, subtitle, action, children }) {
  return (
    <section className={cx(panelClass, 'overflow-hidden')}>
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.07),transparent_35%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2 className="flex min-w-0 items-center gap-2 text-base font-black tracking-[-0.03em] text-slate-950">
            <span className="text-emerald-600">{icon}</span>
            <span className="truncate">{title}</span>
          </h2>
          {subtitle && (
            <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ContactRow({ Icon, label, value, onClick }) {
  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        softPanelClass,
        'flex w-full min-w-0 items-center gap-3 p-3 text-left transition',
        onClick &&
          'hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/70',
      )}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-slate-400">{label}</span>
        <strong className="mt-0.5 block break-words text-sm font-black text-slate-800">
          {value}
        </strong>
      </span>
      {onClick && <ArrowUpRight size={17} className="text-slate-300" />}
    </Component>
  );
}

function VisibilityTile({ Icon, label, enabled }) {
  return (
    <div className={cx(softPanelClass, 'p-4')}>
      <div className="flex items-center gap-3">
        <span
          className={cx(
            'flex h-10 w-10 items-center justify-center rounded-2xl ring-1',
            enabled
              ? 'bg-emerald-50 text-emerald-600 ring-emerald-100'
              : 'bg-slate-50 text-slate-400 ring-slate-100',
          )}
        >
          <Icon size={17} />
        </span>
        <div>
          <div className="text-sm font-black text-slate-800">{label}</div>
          <div
            className={cx(
              'mt-0.5 text-xs font-bold',
              enabled ? 'text-emerald-600' : 'text-slate-400',
            )}
          >
            {enabled ? 'відкрито' : 'приховано'}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyBlock({ icon, title, text, action }) {
  return (
    <div className={cx(panelClass, 'p-8 text-center')}>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-slate-50 text-slate-300 ring-1 ring-slate-100">
        {icon}
      </div>
      <p className="mt-4 text-base font-black text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm font-semibold leading-6 text-slate-400">
        {text}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

function Modal({ children, onClose, large = false, small = false }) {
  return (
    <div
      className="fixed inset-0 z-[3000] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-md max-[640px]:items-end"
      onClick={onClose}
    >
      <div
        className={cx(
          'w-full overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:max-h-[94dvh] max-[640px]:rounded-b-none',
          large ? 'max-w-3xl' : small ? 'max-w-md' : 'max-w-lg',
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ icon, title, onClose }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_35%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 sm:p-5">
      <h3 className="inline-flex min-w-0 items-center gap-2 text-base font-black tracking-[-0.03em] text-slate-950">
        <span className="text-emerald-600">{icon}</span>
        <span className="truncate">{title}</span>
      </h3>
      <button
        type="button"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:rotate-90 hover:bg-slate-50 hover:text-slate-900"
        onClick={onClose}
      >
        <X size={20} />
      </button>
    </div>
  );
}

function PrivacyOption({
  Icon,
  title,
  description,
  checked,
  disabled,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 last:border-b-0">
      <div
        className={cx(
          'flex min-w-0 items-center gap-3',
          disabled && 'opacity-50',
        )}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-slate-500 ring-1 ring-slate-100">
          <Icon size={18} />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-black text-slate-700">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-xs font-semibold text-slate-400">
            {description}
          </span>
        </span>
      </div>

      <label
        className={cx(
          'relative inline-flex h-7 w-12 shrink-0 items-center',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        )}
      >
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="absolute inset-0 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500" />
        <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </label>
    </div>
  );
}

export default Profile;
