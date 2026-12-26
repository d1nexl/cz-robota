import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Filter,
  Home,
  Inbox,
  Link2,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  MousePointerClick,
  Phone,
  PieChart,
  RefreshCw,
  Reply,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  Zap,
  Info,
  PhoneCall,
  Loader2,
  ShieldOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../ToastContainer';
import { supabase } from '../../lib/supabase';
import { withContacts } from '../../utils/contacts';
import { useJobs } from '../contexts/JobsContext';

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_26%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8';

const containerClass = 'mx-auto w-full max-w-[1480px]';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

const inputClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]';

const selectClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 outline-none transition hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';

const textareaClass =
  'min-h-[120px] w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const softButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:translate-y-0';

const dangerButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 text-sm font-black text-red-600 transition hover:-translate-y-0.5 hover:bg-red-100 active:translate-y-0';

const tabs = [
  { id: 'dashboard', label: 'Огляд', Icon: BarChart3 },
  { id: 'users', label: 'Користувачі', Icon: Users },
  { id: 'posts', label: 'Оголошення', Icon: Briefcase },
  { id: 'gigs', label: 'Фушки', Icon: Zap },
  { id: 'support', label: 'Підтримка', Icon: MessageSquare },
  { id: 'campaigns', label: 'Реклама', Icon: MousePointerClick },
  { id: 'reports', label: 'Скарги', Icon: AlertCircle },
  { id: 'settings', label: 'Налаштування', Icon: Settings },
];

const reportStatuses = {
  new: 'Нова',
  pending: 'Нова',
  reviewed: 'Переглянуто',
  resolved: 'Вирішено',
  rejected: 'Відхилено',
};

const ticketStatuses = {
  open: 'Відкрито',
  in_progress: 'В роботі',
  resolved: 'Вирішено',
  closed: 'Закрито',
};

function AdminPanel() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { fetchJobs: refreshJobs } = useJobs();

  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [isUpdatingVerification, setIsUpdatingVerification] = useState(null);

  const [stats, setStats] = useState({
    users: 0,
    jobs: 0,
    resumes: 0,
    reviews: 0,
    visits: 0,
    uniqueVisitors: 0,
    todayUsers: 0,
    todayJobs: 0,
    todayResumes: 0,
    todayVisits: 0,
  });

  const [weeklyData, setWeeklyData] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [campaignStats, setCampaignStats] = useState({
    totalClicks: 0,
    uniqueClicks: 0,
    todayClicks: 0,
  });

  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [gigs, setGigs] = useState([]);
  const [reports, setReports] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [logs, setLogs] = useState([]);

  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);

  const [search, setSearch] = useState('');
  const [postFilter, setPostFilter] = useState('all');
  const [ticketFilter, setTicketFilter] = useState('all');
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [campaignRows, setCampaignRows] = useState([]);
  const [campaignLinks, setCampaignLinks] = useState([]);
  const [campaignForm, setCampaignForm] = useState({
    title: '',
    channel: 'telegram',
    sourceName: '',
    targetPath: '/',
  });
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

  const [settings, setSettings] = useState({
    siteName: 'Robota-CZ',
    contactEmail: '',
    contactPhone: '',
    aboutText: '',
  });

  const logAdminAction = useCallback(
    async (action, targetType, targetId, details = {}) => {
      if (!user?.id) return;

      try {
        await supabase.from('admin_logs').insert({
          admin_id: user.id,
          action,
          target_type: targetType,
          target_id: targetId,
          details,
        });
        fetchLogs();
      } catch (error) {
        console.error('Error logging action:', error);
      }
    },
    [user?.id],
  );

  const toggleEmployerVerification = async (userId, currentStatus) => {
  console.log('🔍 [VERIFICATION] Початок:', { userId, currentStatus });
  setIsUpdatingVerification(userId);
  
  try {
    const newStatus = !currentStatus;
    console.log('🔍 [VERIFICATION] Новий статус:', newStatus);
    
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_verified_employer: newStatus })
      .eq('id', userId)
      .select(); // Додаємо .select() щоб побачити що повернулось

    if (error) {
      console.error('❌ [VERIFICATION] Помилка Supabase:', error);
      throw error;
    }
    
    console.log('✅ [VERIFICATION] Успішно оновлено:', data);

    // Оновлюємо локальний стан
    setUsers(prev => {
      const updated = prev.map(user =>
        user.id === userId 
          ? { ...user, is_verified_employer: newStatus } 
          : user
      );
      console.log('🔍 [VERIFICATION] Локальний стан оновлено');
      return updated;
    });

    await logAdminAction(
      !currentStatus ? 'Підтверджено роботодавця' : 'Скасовано верифікацію роботодавця',
      'user',
      userId,
      { verified: !currentStatus }
    );

    showToast(
      !currentStatus 
        ? 'Користувача підтверджено як перевіреного роботодавця' 
        : 'Верифікацію роботодавця скасовано',
      'success'
    );
  } catch (error) {
    console.error('❌ [VERIFICATION] Помилка:', error);
    showToast('Помилка при оновленні статусу верифікації: ' + error.message, 'error');
  } finally {
    setIsUpdatingVerification(null);
  }
};


  useEffect(() => {
    const checkAdmin = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('admins')
          .select('user_id, role')
          .eq('user_id', user.id)
          .maybeSingle();

        setIsAdmin(Boolean(data));

        if (data) {
          await Promise.allSettled([
            fetchStats(),
            fetchUsers(),
            fetchJobsAndResumes(),
            fetchGigs(),
            fetchLogs(),
            fetchSettings(),
            fetchSupportTickets(),
            fetchReports(),
          ]);

          const links = await fetchCampaignLinks();
          await fetchCampaignStats(links);
        }
      } catch (error) {
        console.error('Admin check error:', error);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [
        usersCount,
        jobsCount,
        resumesCount,
        reviewsCount,
        visitsCount,
        todayUsers,
        todayJobs,
        todayResumes,
        todayVisits,
        uniqueVisitorsResult,
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('jobs').select('*', { count: 'exact', head: true }),
        supabase.from('resumes').select('*', { count: 'exact', head: true }),
        supabase
          .from('profile_reviews')
          .select('*', { count: 'exact', head: true }),
        supabase
          .from('page_visits')
          .select('*', { count: 'exact', head: true }),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('joined_date', today),
        supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today),
        supabase
          .from('resumes')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today),
        supabase
          .from('page_visits')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today),
        supabase.rpc('get_unique_visitors_count'),
      ]);

      const weekly = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const nextDateStr = new Date(date.getTime() + 86400000)
          .toISOString()
          .split('T')[0];

        const { count } = await supabase
          .from('page_visits')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', dateStr)
          .lt('created_at', nextDateStr);

        weekly.push(count || 0);
      }

      setStats({
        users: usersCount.count || 0,
        jobs: jobsCount.count || 0,
        resumes: resumesCount.count || 0,
        reviews: reviewsCount.count || 0,
        visits: visitsCount.count || 0,
        uniqueVisitors: Number(uniqueVisitorsResult.data || 0),
        todayUsers: todayUsers.count || 0,
        todayJobs: todayJobs.count || 0,
        todayResumes: todayResumes.count || 0,
        todayVisits: todayVisits.count || 0,
      });

      setWeeklyData(weekly);
    } catch (error) {
      console.error('Error fetching stats:', error);
      showToast('Помилка завантаження статистики', 'error');
    }
  };

  const fetchUsers = async () => {
    setIsLoadingUsers(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')  // is_verified_employer вже є в *
        .order('joined_date', { ascending: false });

      if (error) throw error;

      const { data: admins, error: adminsError } = await supabase
        .from('admins')
        .select('user_id');

      if (adminsError) throw adminsError;

      const adminIds = new Set((admins || []).map((admin) => admin.user_id));

      setUsers(
        (await withContacts(data || [])).map((item) => ({
          ...item,
          is_admin: adminIds.has(item.id),
          is_verified_employer: item.is_verified_employer || false, // <-- ДОДАНО
          formattedDate: item.joined_date
            ? new Date(item.joined_date).toLocaleDateString('uk-UA')
            : '—',
        })),
      );
    } catch (error) {
      console.error('Error fetching users:', error);
      showToast('Помилка завантаження користувачів', 'error');
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const fetchJobsAndResumes = async () => {
    setIsLoadingPosts(true);

    try {
      const [jobsData, resumesData] = await Promise.all([
        supabase
          .from('jobs')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('resumes')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      setJobs(jobsData.data || []);
      setResumes(resumesData.data || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
      showToast('Помилка завантаження оголошень', 'error');
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const fetchGigs = async () => {
  try {
    const { data, error } = await supabase
      .from('gigs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    setGigs(data || []);
  } catch (error) {
    console.error('Error fetching gigs:', error);
    showToast('Помилка завантаження фушок', 'error');
  }
};

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_logs')
        .select('*, admin:admin_id(name)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) setLogs(data);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data } = await supabase
        .from('site_settings')
        .select('*')
        .single();

      if (data) {
        setSettings({
          siteName: data.site_name || 'Robota-CZ',
          contactEmail: data.contact_email || '',
          contactPhone: data.contact_phone || '',
          aboutText: data.about_text || '',
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const { error } = await supabase.from('site_settings').upsert({
        id: 1,
        site_name: settings.siteName,
        contact_email: settings.contactEmail,
        contact_phone: settings.contactPhone,
        about_text: settings.aboutText,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      await logAdminAction(
        'Оновлення налаштувань сайту',
        'settings',
        'site',
        settings,
      );
      showToast('Налаштування збережено', 'success');
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast('Помилка збереження', 'error');
    }
  };

  const fetchSupportTickets = async () => {
    setIsLoadingTickets(true);

    try {
      const { data, error } = await supabase
        .from('support_tickets')
        .select(
          '*, user:user_id(name,email,avatar_url), replies:support_replies(count)',
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSupportTickets(data || []);
    } catch (error) {
      console.error('Error fetching support tickets:', error);
      showToast('Помилка завантаження звернень', 'error');
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const fetchTicketDetails = async (ticketId) => {
    try {
      const [ticketRes, repliesRes] = await Promise.all([
        supabase
          .from('support_tickets')
          .select('*, user:user_id(id,name,avatar_url)')
          .eq('id', ticketId)
          .single(),
        supabase
          .from('support_replies')
          .select('*')
          .eq('ticket_id', ticketId)
          .order('created_at', { ascending: true }),
      ]);

      if (ticketRes.error) throw ticketRes.error;

      const [ticketUser] = await withContacts([ticketRes.data.user]);

      setSelectedTicket({
        ...ticketRes.data,
        user: ticketUser,
        replies: repliesRes.data || [],
      });
    } catch (error) {
      console.error('Error fetching ticket details:', error);
      showToast('Помилка завантаження деталей звернення', 'error');
    }
  };

  const fetchReports = async () => {
    setIsLoadingReports(true);

    try {
      const { data, error } = await supabase
        .from('reports')
        .select(
          '*, reporter:reporter_id(id,name,avatar_url), reviewed_by_admin:reviewed_by(name)',
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      setReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setIsLoadingReports(false);
    }
  };

  const fetchCampaignLinks = async () => {
    try {
      const { data, error } = await supabase
        .from('campaign_links')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setCampaignLinks(data || []);
      return data || [];
    } catch (error) {
      console.error('Error fetching campaign links:', error);
      setCampaignLinks([]);
      return [];
    }
  };

  const fetchCampaignStats = async (linksOverride = null) => {
    setIsLoadingCampaigns(true);

    try {
      const linksToUse = linksOverride ?? campaignLinks ?? [];
      const { data, error } = await supabase.rpc('get_campaign_stats');

      if (error) throw error;

      const preparedRows = data || [];
      const activeCodes = new Set(linksToUse.map((item) => item.campaign_code));
      const activeRows = preparedRows.filter((item) =>
        activeCodes.has(item.campaign_code),
      );

      const totalClicks = activeRows.reduce(
        (sum, row) => sum + Number(row.total_clicks || 0),
        0,
      );
      const todayClicks = activeRows.reduce(
        (sum, row) => sum + Number(row.today_clicks || 0),
        0,
      );
      const uniqueClicks = activeRows.reduce(
        (sum, row) => sum + Number(row.unique_clicks || 0),
        0,
      );

      setCampaignStats({ totalClicks, uniqueClicks, todayClicks });
      setCampaignRows(preparedRows);
    } catch (error) {
      console.error('Error fetching campaign stats:', error);
      showToast('Помилка завантаження рекламної статистики', 'error');
      setCampaignRows([]);
    } finally {
      setIsLoadingCampaigns(false);
    }
  };

  const slugifyCampaignPart = (value) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/[\'"`’]/g, '')
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');
  };

  const createCampaignLink = async () => {
    const title = campaignForm.title.trim();
    const channel = campaignForm.channel.trim();
    const sourceName = campaignForm.sourceName.trim();
    const targetPath = campaignForm.targetPath.trim() || '/';

    if (!title) {
      showToast('Введи назву кампанії', 'error');
      return;
    }

    if (!sourceName) {
      showToast('Введи Telegram канал, FB групу або джерело', 'error');
      return;
    }

    setIsCreatingCampaign(true);

    try {
      const safeTitle = slugifyCampaignPart(title);
      const safeChannel = slugifyCampaignPart(channel);
      const safeSource = slugifyCampaignPart(sourceName);
      const timestamp = Date.now().toString().slice(-6);
      const campaignCode = `${safeChannel}_${safeSource}_${safeTitle}_${timestamp}`;

      const { error } = await supabase.from('campaign_links').insert({
        title,
        channel,
        source_name: sourceName,
        campaign_code: campaignCode,
        target_path: targetPath.startsWith('/') ? targetPath : `/${targetPath}`,
        created_by: user?.id || null,
      });

      if (error) throw error;

      showToast('Посилання успішно створено', 'success');

      setCampaignForm({
        title: '',
        channel: 'telegram',
        sourceName: '',
        targetPath: '/',
      });

      const links = await fetchCampaignLinks();
      await fetchCampaignStats(links);
    } catch (error) {
      console.error('Error creating campaign link:', error);
      showToast('Помилка створення посилання', 'error');
    } finally {
      setIsCreatingCampaign(false);
    }
  };

 const refreshAll = async () => {
  await Promise.allSettled([
    fetchStats(),
    fetchUsers(),
    fetchJobsAndResumes(),
    fetchGigs(),
    fetchLogs(),
    fetchSupportTickets(),
    fetchReports(),
    fetchCampaignStats(),
  ]);

  showToast('Дані оновлено', 'success');
};

  const updateUserRole = async (userId, nextRole) => {
    try {
      if (nextRole === 'admin') {
        const { error } = await supabase.from('admins').insert({
          user_id: userId,
          role: 'admin',
        });

        if (error) throw error;

        await logAdminAction(
          `Додано ${userId} до адміністраторів`,
          'user',
          userId,
        );
        showToast('Користувача додано до адмінів', 'success');
      } else {
        const { error } = await supabase
          .from('admins')
          .delete()
          .eq('user_id', userId);
        if (error) throw error;

        await logAdminAction(
          `Видалено адміністратора ${userId}`,
          'user',
          userId,
        );
        showToast('Права адміна видалено', 'success');
      }

      fetchUsers();
    } catch (error) {
      console.error('Error updating role:', error);
      showToast(`Помилка оновлення ролі: ${error.message}`, 'error');
    }
  };

  const deleteUser = async (userId) => {
    if (!confirm('Ви впевнені, що хочете видалити цього користувача?')) return;

    try {
      await supabase.from('profiles').delete().eq('id', userId);
      await logAdminAction(`Видалення користувача ${userId}`, 'user', userId);
      showToast('Користувача видалено', 'success');
      fetchUsers();
      fetchStats();
    } catch (error) {
      console.error('Error deleting user:', error);
      showToast('Помилка видалення', 'error');
    }
  };

  const deletePost = async (id, type) => {
    if (!id) {
      showToast('Немає ID оголошення', 'error');
      return;
    }

    if (!confirm(`Видалити оголошення з ID: ${id}?`)) return;

    try {
      const table = type === 'job' ? 'jobs' : 'resumes';
      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error('Оголошення не видалилось. Перевір RLS DELETE policy.');
      }

      await logAdminAction(
        `Видалення ${type === 'job' ? 'вакансії' : 'резюме'} ${id}`,
        type,
        id,
      );
      showToast('Оголошення видалено', 'success');

      fetchJobsAndResumes();
      fetchStats();
    } catch (error) {
      console.error('Error deleting post:', error);
      showToast(error.message || 'Помилка видалення', 'error');
    }
  };

  const deleteGig = async (id) => {
  if (!id) {
    showToast('Немає ID фушки', 'error');
    return;
  }

  if (!confirm(`Видалити фушку з ID: ${id}?`)) return;

  try {
    const { error } = await supabase
      .from('gigs')
      .delete()
      .eq('id', id);

    if (error) throw error;

    await logAdminAction(`Видалення фушки ${id}`, 'gig', id);
    showToast('Фушку видалено', 'success');

    fetchGigs();
    fetchStats();
  } catch (error) {
    console.error('Error deleting gig:', error);
    showToast(error.message || 'Помилка видалення', 'error');
  }
};

  const toggleTopStatus = async (job) => {
    if (!job?.id) return;

    try {
      const nextValue = !job.is_top;
      const { error } = await supabase
        .from('jobs')
        .update({ is_top: nextValue })
        .eq('id', job.id);

      if (error) throw error;

      await logAdminAction(
        nextValue ? 'Піднято вакансію в ТОП' : 'Знято вакансію з ТОП',
        'job',
        job.id,
      );

      setJobs((prev) =>
        prev.map((item) =>
          item.id === job.id ? { ...item, is_top: nextValue } : item,
        ),
      );

      refreshJobs?.();
      showToast(
        nextValue ? 'Вакансію піднято в ТОП' : 'Вакансію знято з ТОП',
        'success',
      );
    } catch (error) {
      console.error('Error toggling top:', error);
      showToast('Не вдалося змінити ТОП-статус', 'error');
    }
  };

  const toggleGigTopStatus = async (gig) => {
  if (!gig?.id) return;

  try {
    const nextValue = !gig.is_top;
    const { error } = await supabase
      .from('gigs')
      .update({ is_top: nextValue, top_at: nextValue ? new Date().toISOString() : null })
      .eq('id', gig.id);

    if (error) throw error;

    await logAdminAction(
      nextValue ? 'Піднято фушку в ТОП' : 'Знято фушку з ТОП',
      'gig',
      gig.id,
    );

    setGigs((prev) =>
      prev.map((item) =>
        item.id === gig.id ? { ...item, is_top: nextValue } : item,
      ),
    );

    showToast(
      nextValue ? 'Фушку піднято в ТОП' : 'Фушку знято з ТОП',
      'success',
    );
  } catch (error) {
    console.error('Error toggling gig top:', error);
    showToast('Не вдалося змінити ТОП-статус', 'error');
  }
};

  const updateTicketStatus = async (ticketId, status) => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status })
        .eq('id', ticketId);

      if (error) throw error;

      setSupportTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId ? { ...ticket, status } : ticket,
        ),
      );

      setSelectedTicket((prev) =>
        prev?.id === ticketId ? { ...prev, status } : prev,
      );
      showToast('Статус звернення оновлено', 'success');
    } catch (error) {
      console.error('Error updating ticket:', error);
      showToast('Не вдалося оновити статус', 'error');
    }
  };

  const sendSupportReply = async () => {
    if (!selectedTicket?.id || !replyMessage.trim()) {
      showToast('Напишіть відповідь', 'warning');
      return;
    }

    setIsSendingReply(true);

    try {
      const { error } = await supabase.from('support_replies').insert({
        ticket_id: selectedTicket.id,
        author_id: user.id,
        author_type: 'admin',
        message: replyMessage.trim(),
      });

      if (error) throw error;

      await supabase
        .from('support_tickets')
        .update({
          status:
            selectedTicket.status === 'open'
              ? 'in_progress'
              : selectedTicket.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedTicket.id);

      setReplyMessage('');
      showToast('Відповідь надіслано', 'success');
      fetchTicketDetails(selectedTicket.id);
      fetchSupportTickets();
    } catch (error) {
      console.error('Error sending reply:', error);
      showToast('Не вдалося надіслати відповідь', 'error');
    } finally {
      setIsSendingReply(false);
    }
  };

  const updateReportStatus = async (reportId, status) => {
    try {
      const { error } = await supabase
        .from('reports')
        .update({ status })
        .eq('id', reportId);

      if (error) throw error;

      setReports((prev) =>
        prev.map((report) =>
          report.id === reportId ? { ...report, status } : report,
        ),
      );

      showToast('Статус скарги оновлено', 'success');
    } catch (error) {
      console.error('Error updating report:', error);
      showToast('Помилка оновлення скарги', 'error');
    }
  };

  const deleteReport = async (reportId) => {
    if (!confirm('Видалити цю скаргу?')) return;

    try {
      const { error } = await supabase
        .from('reports')
        .delete()
        .eq('id', reportId);
      if (error) throw error;

      setReports((prev) => prev.filter((report) => report.id !== reportId));
      showToast('Скаргу видалено', 'success');
    } catch (error) {
      console.error('Error deleting report:', error);
      showToast('Помилка видалення скарги', 'error');
    }
  };

 const handleViewPost = (item) => {
  const id = item.target_id || item.id;

  if (!id) return;

  if (item.target_type === 'resume' || item.type === 'resume') {
    navigate(`/resume/${id}`);
    return;
  }

  if (item.target_type === 'gig' || item.type === 'gig') {
    navigate(`/gig/${id}`);
    return;
  }

  navigate(`/job/${id}`);
};

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast('Скопійовано', 'success');
    } catch {
      showToast('Не вдалося скопіювати', 'error');
    }
  };

  const allPosts = useMemo(() => {
    const formattedJobs = jobs.map((job) => ({
      ...job,
      type: 'job',
      typeLabel: 'Вакансія',
      owner: job.company || '—',
      date: job.created_at,
    }));

    const formattedResumes = resumes.map((resume) => ({
      ...resume,
      type: 'resume',
      typeLabel: 'Резюме',
      owner: resume.name || resume.company || '—',
      date: resume.created_at,
    }));

    return [...formattedJobs, ...formattedResumes].sort(
      (a, b) => new Date(b.date || 0) - new Date(a.date || 0),
    );
  }, [jobs, resumes]);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();

    if (!q) return users;

    return users.filter((item) =>
      [item.name, item.email, item.phone, item.location, item.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q)),
    );
  }, [search, users]);

  const filteredPosts = useMemo(() => {
    const q = search.toLowerCase().trim();

    return allPosts.filter((item) => {
      const matchesFilter = postFilter === 'all' || item.type === postFilter;
      const matchesSearch =
        !q ||
        [item.title, item.company, item.name, item.city, item.id]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));

      return matchesFilter && matchesSearch;
    });
  }, [allPosts, postFilter, search]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'all') return supportTickets;
    return supportTickets.filter((ticket) => ticket.status === ticketFilter);
  }, [supportTickets, ticketFilter]);

  if (isLoading) {
    return (
      <div className={pageClass}>
        <div className="flex min-h-[62vh] flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
            <div className="absolute inset-0 rounded-full bg-emerald-400/10 blur-xl" />
          </div>
          <p className="text-sm font-black text-slate-500">
            Завантаження адмін-панелі...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={pageClass}>
        <div
          className={`${containerClass} flex min-h-[62vh] items-center justify-center`}
        >
          <section
            className={`${glassCardClass} max-w-md px-6 py-10 text-center`}
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-red-100 bg-red-50 text-red-500">
              <Shield size={40} />
            </div>
            <h1 className="mt-5 text-2xl font-black tracking-[-0.04em] text-slate-950">
              Доступ заборонено
            </h1>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              Ця сторінка доступна тільки адміністраторам Robota-CZ.
            </p>
            <button
              type="button"
              className={`${primaryButtonClass} mt-6 w-full`}
              onClick={() => navigate('/')}
            >
              <Home size={16} />
              На головну
            </button>
          </section>
        </div>
      </div>
    );
  }

  const totalPosts = stats.jobs + stats.resumes;
  const pendingReports = reports.filter((item) =>
    ['new', 'pending', undefined, null].includes(item.status),
  ).length;
  const openTickets = supportTickets.filter((item) =>
    ['open', 'in_progress'].includes(item.status),
  ).length;

  return (
    <div className={pageClass}>
      <div className={containerClass}>
        <header
          className={`${glassCardClass} relative overflow-hidden p-4 sm:p-6`}
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <button
                type="button"
                className="mb-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-700"
                onClick={() => navigate('/')}
              >
                <ArrowLeft size={16} />
                На сайт
              </button>

              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <ShieldCheck size={13} />
                Admin workspace
              </div>

              <h1 className="mt-3 text-[30px] font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-[25px] sm:text-4xl">
                Адмін-панель Robota-CZ
              </h1>

              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px]">
                Керуйте користувачами, оголошеннями, скаргами, підтримкою та
                рекламними переходами в одному чистому кабінеті.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:min-w-[360px]">
              <button
                type="button"
                className={softButtonClass}
                onClick={refreshAll}
              >
                <RefreshCw size={16} />
                Оновити
              </button>
              <button
                type="button"
                className={primaryButtonClass}
                onClick={() => setActiveTab('reports')}
              >
                <AlertCircle size={16} />
                Скарги: {pendingReports}
              </button>
            </div>
          </div>
        </header>

        <div className="mt-4 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
          <nav className={`${glassCardClass} flex min-w-max gap-1.5 p-1.5`}>
            {tabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              const badge =
                id === 'reports'
                  ? pendingReports
                  : id === 'support'
                    ? openTickets
                    : null;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-3.5 text-xs font-black transition sm:px-4 ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                  {badge ? (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-red-100 text-red-600'
                      }`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <main className="mt-4">
          {activeTab === 'dashboard' && (
            <DashboardTab
              stats={stats}
              totalPosts={totalPosts}
              weeklyData={weeklyData}
              campaignStats={campaignStats}
              logs={logs}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'users' && (
            <UsersTab
              users={filteredUsers}
              isLoading={isLoadingUsers}
              search={search}
              setSearch={setSearch}
              onUpdateRole={updateUserRole}
              onDelete={deleteUser}
              onViewProfile={(id) => navigate(`/profile/${id}`)}
              onOpenDetails={setSelectedUser}
              onToggleVerification={toggleEmployerVerification}  // <-- ДОДАНО
              isUpdatingVerification={isUpdatingVerification}    // <-- ДОДАНО
            />
          )}

          {activeTab === 'posts' && (
            <PostsTab
              posts={filteredPosts}
              isLoading={isLoadingPosts}
              search={search}
              setSearch={setSearch}
              postFilter={postFilter}
              setPostFilter={setPostFilter}
              onDelete={deletePost}
              onView={handleViewPost}
              onToggleTop={toggleTopStatus}
            />
          )}

          {activeTab === 'gigs' && (
  <GigsTab
    gigs={gigs}
    isLoading={isLoadingPosts}
    search={search}
    setSearch={setSearch}
    onDelete={deleteGig}
    onView={handleViewPost}
    onToggleTop={toggleGigTopStatus}
  />
)}

          {activeTab === 'support' && (
            <SupportTab
              tickets={filteredTickets}
              allTickets={supportTickets}
              isLoading={isLoadingTickets}
              selectedTicket={selectedTicket}
              setSelectedTicket={setSelectedTicket}
              onSelectTicket={fetchTicketDetails}
              ticketFilter={ticketFilter}
              setTicketFilter={setTicketFilter}
              replyMessage={replyMessage}
              setReplyMessage={setReplyMessage}
              isSendingReply={isSendingReply}
              onSendReply={sendSupportReply}
              onUpdateStatus={updateTicketStatus}
            />
          )}

          {activeTab === 'campaigns' && (
            <CampaignsTab
              rows={campaignRows}
              links={campaignLinks}
              isLoading={isLoadingCampaigns}
              stats={campaignStats}
              form={campaignForm}
              setForm={setCampaignForm}
              onCreate={createCampaignLink}
              isCreating={isCreatingCampaign}
              onCopy={copyText}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsTab
              reports={reports}
              isLoading={isLoadingReports}
              onUpdateStatus={updateReportStatus}
              onDeleteReport={deleteReport}
              onViewTarget={handleViewPost}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              setSettings={setSettings}
              onSave={saveSettings}
            />
          )}
        </main>
      </div>

      {selectedUser && (
        <UserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdateRole={updateUserRole}
          onDelete={deleteUser}
          onViewProfile={(id) => navigate(`/profile/${id}`)}
        />
      )}
    </div>
  );
}

function DashboardTab({
  stats,
  totalPosts,
  weeklyData,
  campaignStats,
  logs,
  setActiveTab,
}) {
  const maxWeekly = Math.max(...weeklyData, 1);
  const postsTotal = Math.max(totalPosts, 1);
  const jobsPercent = Math.round((stats.jobs / postsTotal) * 100);
  const resumesPercent = 100 - jobsPercent;

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          Icon={Users}
          label="Користувачі"
          value={stats.users}
          today={stats.todayUsers}
          tone="emerald"
        />
        <StatCard
          Icon={Briefcase}
          label="Оголошення"
          value={totalPosts}
          today={(stats.todayJobs || 0) + (stats.todayResumes || 0)}
          tone="blue"
        />
        <StatCard
          Icon={Eye}
          label="Перегляди"
          value={stats.visits}
          today={stats.todayVisits}
          tone="violet"
        />
        <StatCard
          Icon={UserCheck}
          label="Унікальні"
          value={stats.uniqueVisitors}
          tone="emerald"
        />
        <StatCard
          Icon={MousePointerClick}
          label="Реклама"
          value={campaignStats.totalClicks}
          today={campaignStats.todayClicks}
          tone="amber"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className={`${glassCardClass} p-4 sm:p-5`}>
          <PanelHeader
            Icon={BarChart3}
            title="Відвідування за 7 днів"
            subtitle="Активність по днях"
          />

          <div className="mt-6 flex h-52 items-end gap-2 sm:gap-4">
            {weeklyData.map((value, index) => {
              const height = Math.max(8, (value / maxWeekly) * 100);
              const date = new Date();
              date.setDate(date.getDate() - (6 - index));

              return (
                <div
                  key={index}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2"
                >
                  <div className="relative flex h-40 w-full items-end justify-center rounded-2xl bg-slate-50 p-1 ring-1 ring-slate-100">
                    <div
                      className="w-full max-w-[46px] rounded-xl bg-gradient-to-t from-emerald-600 to-teal-400 shadow-[0_10px_24px_rgba(16,185,129,0.16)] transition-all duration-500 hover:scale-[1.03]"
                      style={{ height: `${height}%` }}
                      title={`${value} переглядів`}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] font-black text-slate-700">
                      {value}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {date.toLocaleDateString('uk-UA', { weekday: 'short' })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={`${glassCardClass} p-4 sm:p-5`}>
          <PanelHeader
            Icon={PieChart}
            title="Структура оголошень"
            subtitle="Вакансії проти резюме"
          />

          <div className="mt-6 grid gap-4 sm:grid-cols-[160px_1fr] sm:items-center">
            <div
              className="relative mx-auto h-40 w-40 rounded-full bg-[conic-gradient(#10b981_0deg,#10b981_var(--jobs),#f59e0b_var(--jobs),#f59e0b_360deg)] p-4 shadow-inner"
              style={{ '--jobs': `${jobsPercent * 3.6}deg` }}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
                <div className="text-3xl font-black tracking-[-0.05em] text-slate-950">
                  {totalPosts}
                </div>
                <div className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-400">
                  всього
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <LegendRow
                color="bg-emerald-500"
                label="Вакансії"
                value={stats.jobs}
                percent={jobsPercent}
              />
              <LegendRow
                color="bg-amber-500"
                label="Резюме"
                value={stats.resumes}
                percent={resumesPercent}
              />
              <LegendRow
                color="bg-violet-500"
                label="Відгуки"
                value={stats.reviews}
              />
              <LegendRow
                color="bg-blue-500"
                label="Унікальні відвідувачі"
                value={stats.uniqueVisitors}
              />
            </div>
          </div>
        </section>
      </div>

      <section className={`${glassCardClass} p-4 sm:p-5`}>
        <PanelHeader
          Icon={Zap}
          title="Швидкі дії"
          subtitle="Найчастіші розділи адмін-панелі"
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction
            Icon={Users}
            title="Користувачі"
            text="Перегляд і ролі"
            onClick={() => setActiveTab('users')}
          />
          <QuickAction
            Icon={Briefcase}
            title="Оголошення"
            text="Модерація та ТОП"
            onClick={() => setActiveTab('posts')}
          />
          <QuickAction
            Icon={MessageSquare}
            title="Підтримка"
            text="Звернення користувачів"
            onClick={() => setActiveTab('support')}
          />
          <QuickAction
            Icon={Megaphone}
            title="Реклама"
            text="Кампанії та кліки"
            onClick={() => setActiveTab('campaigns')}
          />
        </div>
      </section>

      <section className={`${glassCardClass} p-4 sm:p-5`}>
        <PanelHeader
          Icon={Activity}
          title="Останні дії"
          subtitle="Логи адміністраторів"
        />

        <div className="mt-4 grid gap-2">
          {logs.length === 0 ? (
            <EmptyInline Icon={Activity} text="Поки немає записів у логах" />
          ) : (
            logs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 ring-1 ring-emerald-100">
                  <Activity size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black text-slate-800">
                    {log.action}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs font-bold text-slate-400">
                    <span>{log.admin?.name || 'Адмін'}</span>
                    <span>•</span>
                    <span>{formatDateTime(log.created_at)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function UsersTab({
  users,
  isLoading,
  search,
  setSearch,
  onUpdateRole,
  onDelete,
  onViewProfile,
  onOpenDetails,
  onToggleVerification,
  isUpdatingVerification,
}) {
  const mobileActionClass =
    'inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-2 text-[12px] font-black text-slate-600 shadow-sm transition active:scale-[0.98]';

  const mobileDangerClass =
    'inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-red-100 bg-red-50 px-2 text-[12px] font-black text-red-600 transition active:scale-[0.98]';

  return (
    <section className={`${glassCardClass} max-w-full overflow-hidden`}>
      <TableHeader
        Icon={Users}
        title="Користувачі"
        subtitle="Пошук, ролі, верифікація та профілі користувачів"
      >
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Пошук по імені, email, телефону, ID..."
        />
      </TableHeader>

      {isLoading ? (
        <LoadingBlock text="Завантаження користувачів..." />
      ) : users.length === 0 ? (
        <EmptyBlock
          Icon={Users}
          title="Користувачів не знайдено"
          text="Спробуйте інший пошук."
        />
      ) : (
        <>
          {/* ДЕСКТОПНА ТАБЛИЦЯ */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1100px] border-collapse">
              <thead className="bg-slate-50 text-left">
                <tr className="text-xs font-black uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-5 py-4">Користувач</th>
                  <th className="px-5 py-4">Контакт</th>
                  <th className="px-5 py-4">Місто</th>
                  <th className="px-5 py-4">Роль</th>
                  <th className="px-5 py-4">Верифікація</th>
                  <th className="px-5 py-4">Дата</th>
                  <th className="px-5 py-4 text-right">Дії</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {users.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <UserCell user={item} />
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                      {item.email || item.phone || '—'}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                      {item.location || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <RoleBadge admin={item.is_admin} role={item.role} />
                    </td>

                    <td className="px-5 py-4">
                      <VerificationBadgeCell
                        isVerified={item.is_verified_employer}
                        isLoading={isUpdatingVerification === item.id}
                        onToggle={() => onToggleVerification(item.id, item.is_verified_employer)}
                        userRole={item.role}
                      />
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-500">
                      {item.formattedDate}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <IconButton
                          title="Деталі"
                          Icon={Eye}
                          onClick={() => onOpenDetails(item)}
                        />

                        <IconButton
                          title="Профіль"
                          Icon={User}
                          onClick={() => onViewProfile(item.id)}
                        />

                        <IconButton
                          title={
                            item.is_admin ? 'Зняти адміна' : 'Зробити адміном'
                          }
                          Icon={Shield}
                          tone={item.is_admin ? 'amber' : 'emerald'}
                          onClick={() =>
                            onUpdateRole(
                              item.id,
                              item.is_admin ? 'user' : 'admin',
                            )
                          }
                        />

                        <IconButton
                          title="Видалити"
                          Icon={Trash2}
                          tone="red"
                          onClick={() => onDelete(item.id)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* МОБІЛЬНІ КАРТКИ */}
          <div className="grid max-w-full gap-3 p-2 min-[380px]:p-3 lg:hidden">
            {users.map((item) => (
              <MobileCard key={item.id}>
                <div className="flex min-w-0 items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <UserCell user={item} />
                  </div>

                  <div className="shrink-0">
                    <RoleBadge admin={item.is_admin} role={item.role} />
                  </div>
                </div>

                <div className="mt-4 grid min-w-0 gap-2 text-sm font-semibold text-slate-500">
                  <InfoLine
                    Icon={Mail}
                    text={item.email || 'Email не вказано'}
                  />
                  <InfoLine
                    Icon={MapPin}
                    text={item.location || 'Місто не вказано'}
                  />
                  <InfoLine Icon={Calendar} text={item.formattedDate} />
                  
                  {/* ВЕРИФІКАЦІЯ В МОБІЛЬНІЙ КАРТЦІ */}
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                    <span className="text-xs font-bold text-slate-500">Статус роботодавця:</span>
                    <VerificationBadgeCell
                      isVerified={item.is_verified_employer}
                      isLoading={isUpdatingVerification === item.id}
                      onToggle={() => onToggleVerification(item.id, item.is_verified_employer)}
                      userRole={item.role}
                      compact
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                  <button
                    type="button"
                    className={mobileActionClass}
                    onClick={() => onOpenDetails(item)}
                  >
                    <Eye size={14} />
                    Деталі
                  </button>

                  <button
                    type="button"
                    className={mobileActionClass}
                    onClick={() => onViewProfile(item.id)}
                  >
                    <User size={14} />
                    Профіль
                  </button>

                  <button
                    type="button"
                    className={mobileActionClass}
                    onClick={() =>
                      onUpdateRole(item.id, item.is_admin ? 'user' : 'admin')
                    }
                  >
                    <Shield size={14} />
                    {item.is_admin ? 'Зняти' : 'Адмін'}
                  </button>

                  <button
                    type="button"
                    className={mobileDangerClass}
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 size={14} />
                    Видалити
                  </button>
                </div>
              </MobileCard>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// КОМПОНЕНТ ДЛЯ ВІДОБРАЖЕННЯ СТАТУСУ ВЕРИФІКАЦІЇ
function VerificationBadgeCell({ isVerified, isLoading, onToggle, userRole, compact = false }) {
  // Якщо користувач не роботодавець - показуємо сірий бейдж
  if (userRole !== 'employer') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-400">
        <ShieldOff size={compact ? 10 : 12} />
        {!compact && "Не доступно"}
      </span>
    );
  }

  // Якщо верифікований
  if (isVerified) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-700">
          <ShieldCheck size={compact ? 10 : 12} />
          {!compact && "Підтверджено"}
        </span>
        <button
          type="button"
          onClick={onToggle}
          disabled={isLoading}
          className="rounded-full p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
          title="Скасувати верифікацію"
        >
          {isLoading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <X size={14} />
          )}
        </button>
      </div>
    );
  }

  // Не верифікований роботодавець
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={isLoading}
      className="inline-flex items-center gap-1 rounded-full border border-dashed border-emerald-300 bg-emerald-50/50 px-2 py-1 text-[11px] font-bold text-emerald-600 transition hover:bg-emerald-100 hover:shadow-sm disabled:opacity-50"
    >
      {isLoading ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <ShieldCheck size={12} />
      )}
      {!compact && "Підтвердити"}
    </button>
  );
}

function PostsTab({
  posts,
  isLoading,
  search,
  setSearch,
  postFilter,
  setPostFilter,
  onDelete,
  onView,
  onToggleTop,
}) {
  return (
    <section className={`${glassCardClass} overflow-hidden`}>
      <TableHeader
        Icon={Briefcase}
        title="Оголошення"
        subtitle="Вакансії та резюме, модерація і ТОП"
      >
        <div className="grid w-full gap-2 sm:grid-cols-[minmax(0,1fr)_190px]">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Пошук по назві, місту, ID..."
          />
          <select
            value={postFilter}
            onChange={(e) => setPostFilter(e.target.value)}
            className={selectClass}
          >
            <option value="all">Всі типи</option>
            <option value="job">Вакансії</option>
            <option value="resume">Резюме</option>
          </select>
        </div>
      </TableHeader>

      {isLoading ? (
        <LoadingBlock text="Завантаження оголошень..." />
      ) : posts.length === 0 ? (
        <EmptyBlock
          Icon={Briefcase}
          title="Оголошень не знайдено"
          text="Спробуйте інший фільтр або пошук."
        />
      ) : (
        <div className="grid gap-3 p-3">
          {posts.map((item) => (
            <article
              key={`${item.type}-${item.id}`}
              className="group rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_18px_45px_rgba(15,23,42,0.08)]"
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <button
                  type="button"
                  className="min-w-0 text-left"
                  onClick={() => onView(item)}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge type={item.type} />
                    {item.is_top && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[11px] font-black text-amber-700">
                        <Sparkles size={12} />
                        TOP
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-400">
                      {formatDate(item.date)}
                    </span>
                  </div>

                  <h3 className="mt-2 line-clamp-2 text-lg font-black tracking-[-0.03em] text-slate-950">
                    {item.title || 'Без назви'}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-500">
                    <span>{item.owner}</span>
                    {item.city && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={14} />
                          {item.city}
                        </span>
                      </>
                    )}
                    {item.views !== undefined && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye size={14} />
                          {item.views || 0}
                        </span>
                      </>
                    )}
                  </div>
                </button>

                <div className="grid gap-2 sm:flex lg:justify-end">
                  {item.type === 'job' && (
                    <button
                      className={
                        item.is_top ? softButtonClass : primaryButtonClass
                      }
                      onClick={() => onToggleTop(item)}
                    >
                      <Sparkles size={16} />
                      {item.is_top ? 'Зняти TOP' : 'У TOP'}
                    </button>
                  )}
                  <button
                    className={softButtonClass}
                    onClick={() => onView(item)}
                  >
                    <Eye size={16} />
                    Відкрити
                  </button>
                  <button
                    className={dangerButtonClass}
                    onClick={() => onDelete(item.id, item.type)}
                  >
                    <Trash2 size={16} />
                    Видалити
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function GigsTab({
  gigs,
  isLoading,
  search,
  setSearch,
  onDelete,
  onView,
  onToggleTop,
}) {
  const filteredGigs = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return gigs;

    return gigs.filter((item) =>
      [item.title, item.company, item.city, item.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q)),
    );
  }, [gigs, search]);

  return (
    <section className={`${glassCardClass} overflow-hidden`}>
      <TableHeader
        Icon={Zap}
        title="Фушки (підробітки)"
        subtitle="Модерація фушок, ТОП і видалення"
      >
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Пошук по назві, місту, ID..."
        />
      </TableHeader>

      {isLoading ? (
        <LoadingBlock text="Завантаження фушок..." />
      ) : filteredGigs.length === 0 ? (
        <EmptyBlock
          Icon={Zap}
          title="Фушок не знайдено"
          text="Спробуйте інший пошук."
        />
      ) : (
        <div className="grid gap-3 p-3">
          {filteredGigs.map((gig) => (
            <article
              key={gig.id}
              className="group rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_18px_45px_rgba(15,23,42,0.08)]"
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <button
                  type="button"
                  className="min-w-0 text-left"
                  onClick={() => onView(gig)}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge type="gig" />
                    {gig.is_top && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[11px] font-black text-amber-700">
                        <Sparkles size={12} />
                        TOP
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-400">
                      {formatDate(gig.created_at)}
                    </span>
                  </div>

                  <h3 className="mt-2 line-clamp-2 text-lg font-black tracking-[-0.03em] text-slate-950">
                    {gig.title || 'Без назви'}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-500">
                    <span>{gig.company || 'Роботодавець'}</span>
                    {gig.city && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={14} />
                          {gig.city}
                        </span>
                      </>
                    )}
                    {gig.views !== undefined && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye size={14} />
                          {gig.views || 0}
                        </span>
                      </>
                    )}
                    {gig.start_date && gig.end_date && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(gig.start_date).toLocaleDateString('uk-UA')} - {new Date(gig.end_date).toLocaleDateString('uk-UA')}
                        </span>
                      </>
                    )}
                  </div>
                </button>

                <div className="grid gap-2 sm:flex lg:justify-end">
                  <button
                    className={gig.is_top ? softButtonClass : primaryButtonClass}
                    onClick={() => onToggleTop(gig)}
                  >
                    <Sparkles size={16} />
                    {gig.is_top ? 'Зняти TOP' : 'У TOP'}
                  </button>
                  <button
                    className={softButtonClass}
                    onClick={() => onView(gig)}
                  >
                    <Eye size={16} />
                    Відкрити
                  </button>
                  <button
                    className={dangerButtonClass}
                    onClick={() => onDelete(gig.id)}
                  >
                    <Trash2 size={16} />
                    Видалити
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function SupportTab({
  tickets,
  allTickets,
  isLoading,
  selectedTicket,
  setSelectedTicket,
  onSelectTicket,
  ticketFilter,
  setTicketFilter,
  replyMessage,
  setReplyMessage,
  isSendingReply,
  onSendReply,
  onUpdateStatus,
}) {
  return (
    <section className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
      <div className={`${glassCardClass} overflow-hidden`}>
        <div className="border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_34%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4">
          <PanelHeader
            Icon={MessageSquare}
            title="Підтримка"
            subtitle={`${allTickets.length} звернень`}
          />
          <div className="mt-4">
            <select
              value={ticketFilter}
              onChange={(e) => setTicketFilter(e.target.value)}
              className={selectClass}
            >
              <option value="all">Всі звернення</option>
              <option value="open">Відкриті</option>
              <option value="in_progress">В роботі</option>
              <option value="resolved">Вирішені</option>
              <option value="closed">Закриті</option>
            </select>
          </div>
        </div>

        <div className="max-h-[680px] overflow-y-auto p-3">
          {isLoading ? (
            <LoadingBlock text="Завантаження..." compact />
          ) : tickets.length === 0 ? (
            <EmptyInline Icon={Inbox} text="Звернень не знайдено" />
          ) : (
            <div className="grid gap-2">
              {tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() =>
                    onSelectTicket
                      ? onSelectTicket(ticket.id)
                      : setSelectedTicket(ticket)
                  }
                  className={`rounded-[22px] border p-3 text-left transition hover:-translate-y-0.5 ${
                    selectedTicket?.id === ticket.id
                      ? 'border-emerald-200 bg-emerald-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-emerald-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-sm font-black text-slate-900">
                        {ticket.subject || 'Без теми'}
                      </h3>
                      <p className="mt-1 truncate text-xs font-semibold text-slate-500">
                        {ticket.user?.name ||
                          ticket.user?.email ||
                          'Користувач'}
                      </p>
                    </div>
                    <StatusBadge status={ticket.status} map={ticketStatuses} />
                  </div>
                  <div className="mt-2 text-[11px] font-bold text-slate-400">
                    {formatDateTime(ticket.created_at)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`${glassCardClass} min-h-[520px] overflow-hidden`}>
        {!selectedTicket ? (
          <div className="flex min-h-[520px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-[28px] border border-emerald-100 bg-emerald-50 text-emerald-600">
              <MessageSquare size={38} />
            </div>
            <h3 className="mt-5 text-xl font-black tracking-[-0.04em] text-slate-950">
              Оберіть звернення
            </h3>
            <p className="mt-2 max-w-sm text-sm font-semibold leading-6 text-slate-500">
              Відкрийте тікет зліва, щоб побачити повідомлення та відповісти.
            </p>
          </div>
        ) : (
          <div className="flex max-h-[780px] flex-col">
            <div className="border-b border-slate-100 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-black tracking-[-0.04em] text-slate-950">
                    {selectedTicket.subject || 'Без теми'}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    {selectedTicket.user?.name ||
                      selectedTicket.user?.email ||
                      'Користувач'}
                  </p>
                </div>

                <select
                  value={selectedTicket.status || 'open'}
                  onChange={(e) =>
                    onUpdateStatus(selectedTicket.id, e.target.value)
                  }
                  className="min-h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-700 outline-none"
                >
                  <option value="open">Відкрито</option>
                  <option value="in_progress">В роботі</option>
                  <option value="resolved">Вирішено</option>
                  <option value="closed">Закрито</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-black uppercase tracking-[0.1em] text-slate-400">
                  Повідомлення
                </div>
                <p className="whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-700">
                  {selectedTicket.message || '—'}
                </p>
              </div>

              {Array.isArray(selectedTicket.replies) &&
                selectedTicket.replies.length > 0 && (
                  <div className="mt-4 grid gap-2">
                    <div className="text-xs font-black uppercase tracking-[0.1em] text-slate-400">
                      Відповіді
                    </div>
                    {selectedTicket.replies.map((reply) => (
                      <div
                        key={reply.id}
                        className={`rounded-[20px] border p-3 ${
                          reply.author_type === 'admin' || reply.is_admin
                            ? 'border-emerald-100 bg-emerald-50/70'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-[0.08em] text-slate-400">
                          <span>
                            {reply.author_type === 'admin' || reply.is_admin
                              ? 'Адмін'
                              : 'Користувач'}
                          </span>
                          <span>{formatDateTime(reply.created_at)}</span>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-6 text-slate-700">
                          {reply.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

              <div className="mt-4">
                {selectedTicket.status === 'resolved' ||
                selectedTicket.status === 'closed' ? (
                  <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4 text-center">
                    <CheckCircle
                      className="mx-auto text-emerald-600"
                      size={28}
                    />
                    <p className="mt-2 text-sm font-black text-slate-700">
                      Це звернення вже закрито
                    </p>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder="Напишіть відповідь користувачу..."
                      className={textareaClass}
                    />
                    <div className="mt-3 flex justify-end">
                      <button
                        className={primaryButtonClass}
                        onClick={onSendReply}
                        disabled={isSendingReply}
                      >
                        <Reply size={16} />
                        {isSendingReply ? 'Надсилання...' : 'Відповісти'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function CampaignsTab({
  rows,
  links,
  isLoading,
  stats,
  form,
  setForm,
  onCreate,
  isCreating,
  onCopy,
}) {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://robota-cz.cz';

  const previewCode = form.sourceName
    ? form.sourceName
        .toLowerCase()
        .trim()
        .replace(/[\'"`’]/g, '')
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '')
    : 'campaign';

  const normalizedPreviewPath = form.targetPath?.startsWith('/')
    ? form.targetPath
    : `/${form.targetPath || ''}`;
  const generatedUrl = `${origin}${normalizedPreviewPath}?campaign=${previewCode}`;

  const buildTrackingLink = (campaignCode, targetPath = '/') => {
    const normalizedPath = targetPath?.startsWith('/')
      ? targetPath
      : `/${targetPath || ''}`;
    return `${origin}${normalizedPath}?campaign=${campaignCode}`;
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          Icon={MousePointerClick}
          label="Кліки"
          value={stats.totalClicks}
          today={stats.todayClicks}
          tone="emerald"
        />
        <StatCard
          Icon={Users}
          label="Унікальні"
          value={stats.uniqueClicks}
          tone="blue"
        />
        <StatCard
          Icon={Link2}
          label="Посилання"
          value={links.length}
          tone="violet"
        />
      </div>

      <section className={`${glassCardClass} p-4 sm:p-5`}>
        <PanelHeader
          Icon={Megaphone}
          title="Створити рекламне посилання"
          subtitle="Для Telegram, Facebook, партнерів або груп"
        />

        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          <input
            className={inputClass}
            placeholder="Назва кампанії"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <select
            className={selectClass}
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value })}
          >
            <option value="telegram">Telegram</option>
            <option value="facebook">Facebook</option>
            <option value="viber">Viber</option>
            <option value="instagram">Instagram</option>
            <option value="partner">Партнер</option>
            <option value="other">Інше</option>
          </select>
          <input
            className={inputClass}
            placeholder="Джерело / канал / група"
            value={form.sourceName}
            onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
          />
          <input
            className={inputClass}
            placeholder="/ або /jobs"
            value={form.targetPath}
            onChange={(e) => setForm({ ...form, targetPath: e.target.value })}
          />
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <input className={inputClass} readOnly value={generatedUrl} />
          <button
            className={softButtonClass}
            onClick={() => onCopy(generatedUrl)}
          >
            <Copy size={16} />
            Копіювати
          </button>
          <button
            className={primaryButtonClass}
            onClick={onCreate}
            disabled={isCreating}
          >
            <Sparkles size={16} />
            {isCreating ? 'Створення...' : 'Створити'}
          </button>
        </div>
      </section>

      <section className={`${glassCardClass} overflow-hidden`}>
        <TableHeader
          Icon={MousePointerClick}
          title="Створені рекламні посилання"
          subtitle="Посилання збережені в базі + статистика кліків"
        />

        {isLoading ? (
          <LoadingBlock text="Завантаження кампаній..." />
        ) : links.length === 0 ? (
          <EmptyBlock
            Icon={MousePointerClick}
            title="Посилань ще немає"
            text="Створіть перше рекламне посилання вище."
          />
        ) : (
          <div className="grid gap-3 p-3">
            {links.map((link) => {
              const stat = rows.find(
                (row) => row.campaign_code === link.campaign_code,
              ) || {
                total_clicks: 0,
                unique_clicks: 0,
                registrations: 0,
                conversion_rate: 0,
                today_clicks: 0,
                last_click_at: null,
              };
              const fullLink = buildTrackingLink(
                link.campaign_code,
                link.target_path,
              );

              return (
                <article
                  key={link.id || link.campaign_code}
                  className="rounded-[24px] border border-slate-200 bg-white p-4"
                >
                  <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700 ring-1 ring-emerald-100">
                          {link.channel || '—'}
                        </span>
                        <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-black text-slate-500 ring-1 ring-slate-200">
                          {link.source_name || '—'}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-black text-slate-950">
                        {link.title || link.campaign_code}
                      </h3>
                      <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <input
                          className={inputClass}
                          readOnly
                          value={fullLink}
                        />
                        <button
                          className={softButtonClass}
                          onClick={() => onCopy(fullLink)}
                        >
                          <Copy size={16} />
                          Копіювати
                        </button>
                      </div>
                      <p className="mt-2 break-all text-xs font-bold text-slate-400">
                        campaign: {link.campaign_code}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5 xl:min-w-[520px]">
                      <MiniMetric
                        label="Кліки"
                        value={stat.total_clicks || 0}
                      />
                      <MiniMetric
                        label="Унікальні"
                        value={stat.unique_clicks || 0}
                      />
                      <MiniMetric
                        label="Реєстрації"
                        value={stat.registrations || 0}
                      />
                      <MiniMetric
                        label="Конверсія"
                        value={`${stat.conversion_rate || 0}%`}
                      />
                      <MiniMetric
                        label="Сьогодні"
                        value={stat.today_clicks || 0}
                      />
                    </div>
                  </div>
                  <div className="mt-3 text-xs font-bold text-slate-400">
                    Останній перехід:{' '}
                    {stat.last_click_at
                      ? formatDateTime(stat.last_click_at)
                      : '—'}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function ReportsTab({
  reports,
  isLoading,
  onUpdateStatus,
  onDeleteReport,
  onViewTarget,
}) {
  return (
    <section className={`${glassCardClass} overflow-hidden`}>
      <TableHeader
        Icon={AlertCircle}
        title="Скарги"
        subtitle="Модерація скарг на вакансії, резюме та користувачів"
      />

      {isLoading ? (
        <LoadingBlock text="Завантаження скарг..." />
      ) : reports.length === 0 ? (
        <EmptyBlock
          Icon={AlertCircle}
          title="Скарг немає"
          text="Все чисто, можна видихнути."
        />
      ) : (
        <div className="grid gap-3 p-3">
          {reports.map((report) => (
            <article
              key={report.id}
              className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={report.status || 'pending'}
                      map={reportStatuses}
                    />
                    <span className="text-xs font-bold text-slate-400">
                      {formatDateTime(report.created_at)}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-slate-950">
                    {report.reason || 'Скарга'}
                  </h3>

                  {report.description && (
                    <p className="mt-2 line-clamp-3 text-sm font-semibold leading-6 text-slate-500">
                      {report.description}
                    </p>
                  )}

                  <div className="mt-2 text-xs font-bold text-slate-400">
                    Target: {report.target_type || '—'} /{' '}
                    {report.target_id || '—'}
                  </div>
                </div>

                <div className="grid gap-2 sm:flex lg:justify-end">
                  <button
                    className={softButtonClass}
                    onClick={() => onViewTarget(report)}
                  >
                    <Eye size={16} />
                    Відкрити
                  </button>
                  <button
                    className={primaryButtonClass}
                    onClick={() => onUpdateStatus(report.id, 'resolved')}
                  >
                    <CheckCircle size={16} />
                    Вирішено
                  </button>
                  <button
                    className={dangerButtonClass}
                    onClick={() => onDeleteReport(report.id)}
                  >
                    <Trash2 size={16} />
                    Видалити
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function SettingsTab({ settings, setSettings, onSave }) {
  return (
    <section className={`${glassCardClass} p-4 sm:p-5`}>
      <PanelHeader
        Icon={Settings}
        title="Налаштування сайту"
        subtitle="Основна інформація Robota-CZ"
      />

      <div className="mt-4 grid gap-4">
        <div>
          <label className="mb-2 block text-sm font-black text-slate-700">
            Назва сайту
          </label>
          <input
            className={inputClass}
            value={settings.siteName}
            onChange={(e) =>
              setSettings({ ...settings, siteName: e.target.value })
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-black text-slate-700">
              Email підтримки
            </label>
            <input
              className={inputClass}
              value={settings.contactEmail}
              onChange={(e) =>
                setSettings({ ...settings, contactEmail: e.target.value })
              }
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-black text-slate-700">
              Телефон
            </label>
            <input
              className={inputClass}
              value={settings.contactPhone}
              onChange={(e) =>
                setSettings({ ...settings, contactPhone: e.target.value })
              }
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-black text-slate-700">
            Про сайт
          </label>
          <textarea
            className={textareaClass}
            value={settings.aboutText}
            onChange={(e) =>
              setSettings({ ...settings, aboutText: e.target.value })
            }
          />
        </div>

        <div className="flex justify-end">
          <button className={primaryButtonClass} onClick={onSave}>
            <CheckCircle size={16} />
            Зберегти налаштування
          </button>
        </div>
      </div>
    </section>
  );
}

function StatCard({ Icon, label, value, today, tone = 'emerald' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  };

  return (
    <div
      className={`${glassCardClass} group p-4 transition hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(15,23,42,0.10)]`}
    >
      <div className="flex items-center gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${tones[tone]}`}
        >
          <Icon size={21} />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-black uppercase tracking-[0.09em] text-slate-400">
            {label}
          </div>
          <div className="mt-1 text-3xl font-black tracking-[-0.06em] text-slate-950">
            {Number(value || 0).toLocaleString('cs-CZ')}
          </div>
          {today !== undefined && (
            <div className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">
              +{today || 0} сьогодні
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PanelHeader({ Icon, title, subtitle, children }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
          <Icon size={19} />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-black tracking-[-0.04em] text-slate-950">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm font-semibold text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

function TableHeader({ Icon, title, subtitle, children }) {
  return (
    <div className="border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_34%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 sm:p-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,520px)] xl:items-center">
        <PanelHeader Icon={Icon} title={title} subtitle={subtitle} />
        {children}
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={18}
      />
      <input
        className={`${inputClass} pl-11`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function UserCell({ user }) {
  const initials = getInitials(user.name || user.email || 'U');

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black text-white">
        {user.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user.name || 'User'}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-black text-slate-900">
          {user.name || 'Користувач'}
        </div>
        <div className="truncate text-xs font-semibold text-slate-400">
          {user.email || user.id}
        </div>
      </div>
    </div>
  );
}

function RoleBadge({ admin, role }) {
  if (admin) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
        <Shield size={13} />
        Адмін
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-black text-slate-600">
      {role === 'employer' ? 'Роботодавець' : 'Користувач'}
    </span>
  );
}

function TypeBadge({ type }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${
        type === 'job'
          ? 'bg-blue-50 text-blue-700 ring-blue-100'
          : type === 'resume'
            ? 'bg-amber-50 text-amber-700 ring-amber-100'
            : 'bg-purple-50 text-purple-700 ring-purple-100'
      }`}
    >
      {type === 'job' ? 'Вакансія' : type === 'resume' ? 'Резюме' : 'Фушка'}
    </span>
  );
}

function StatusBadge({ status, map }) {
  const normalized = status || 'pending';
  const tones = {
    open: 'bg-red-50 text-red-600 ring-red-100',
    in_progress: 'bg-amber-50 text-amber-700 ring-amber-100',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    closed: 'bg-slate-50 text-slate-500 ring-slate-200',
    new: 'bg-red-50 text-red-600 ring-red-100',
    pending: 'bg-red-50 text-red-600 ring-red-100',
    reviewed: 'bg-blue-50 text-blue-700 ring-blue-100',
    rejected: 'bg-slate-50 text-slate-500 ring-slate-200',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${tones[normalized] || tones.pending}`}
    >
      {map[normalized] || normalized}
    </span>
  );
}

function IconButton({ Icon, title, tone = 'slate', onClick }) {
  const tones = {
    slate: 'bg-slate-50 text-slate-600 hover:bg-slate-100 ring-slate-200',
    emerald:
      'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-700 hover:bg-amber-100 ring-amber-100',
    red: 'bg-red-50 text-red-600 hover:bg-red-100 ring-red-100',
  };

  return (
    <button
      type="button"
      title={title}
      className={`flex h-10 w-10 items-center justify-center rounded-2xl ring-1 transition hover:-translate-y-0.5 ${tones[tone]}`}
      onClick={onClick}
    >
      <Icon size={16} />
    </button>
  );
}

function QuickAction({ Icon, title, text, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-[24px] border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_18px_45px_rgba(15,23,42,0.08)]"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 transition group-hover:scale-105">
        <Icon size={19} />
      </div>
      <div className="mt-3 text-sm font-black text-slate-900">{title}</div>
      <div className="mt-1 text-xs font-semibold text-slate-500">{text}</div>
    </button>
  );
}

function LegendRow({ color, label, value, percent }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className={`h-3 w-3 rounded-full ${color}`} />
        <span className="text-sm font-black text-slate-700">{label}</span>
      </div>
      <div className="text-sm font-black text-slate-950">
        {value}
        {percent !== undefined && (
          <span className="ml-1 text-xs text-slate-400">({percent}%)</span>
        )}
      </div>
    </div>
  );
}

function MiniMetric({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-lg font-black text-slate-950">{value}</div>
      <div className="text-[11px] font-bold text-slate-400">{label}</div>
    </div>
  );
}

function InfoLine({ Icon, text }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Icon size={15} className="shrink-0 text-emerald-600" />
      <span className="min-w-0 truncate">{text}</span>
    </div>
  );
}

function MobileCard({ children }) {
  return (
    <article className="max-w-full overflow-hidden rounded-[24px] border border-slate-200 bg-white p-3 shadow-sm min-[380px]:p-4">
      {children}
    </article>
  );
}

function LoadingBlock({ text, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${compact ? 'py-10' : 'py-16'}`}
    >
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />
      <p className="text-sm font-black text-slate-500">{text}</p>
    </div>
  );
}

function EmptyBlock({ Icon, title, text }) {
  return (
    <div className="px-4 py-14 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-slate-200 bg-slate-50 text-slate-300">
        <Icon size={38} />
      </div>
      <h3 className="mt-5 text-xl font-black tracking-[-0.04em] text-slate-950">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
        {text}
      </p>
    </div>
  );
}

function EmptyInline({ Icon, text }) {
  return (
    <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
      <Icon className="mx-auto text-slate-300" size={30} />
      <p className="mt-2 text-sm font-bold text-slate-400">{text}</p>
    </div>
  );
}

function UserModal({ user, onClose, onUpdateRole, onDelete, onViewProfile }) {
  return (
    <div
      className="fixed inset-0 z-[4000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-md max-[640px]:items-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.28)] max-[640px]:rounded-b-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_36%),linear-gradient(180deg,#ffffff,#f8fafc)] p-5">
          <div className="flex items-start justify-between gap-3">
            <UserCell user={user} />
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:rotate-90 hover:text-slate-900"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="grid gap-3 p-5">
          <DetailRow Icon={Mail} label="Email" value={user.email || '—'} />
          <DetailRow
            Icon={PhoneCall}
            label="Телефон"
            value={user.phone || '—'}
          />
          <DetailRow Icon={MapPin} label="Місто" value={user.location || '—'} />
          <DetailRow
            Icon={Calendar}
            label="Реєстрація"
            value={user.formattedDate || '—'}
          />
          <DetailRow Icon={Info} label="ID" value={user.id} mono />
        </div>

        <div className="grid gap-2 border-t border-slate-100 p-5 sm:grid-cols-2">
          <button
            className={softButtonClass}
            onClick={() => onViewProfile(user.id)}
          >
            <User size={16} />
            Профіль
          </button>
          <button
            className={softButtonClass}
            onClick={() =>
              onUpdateRole(user.id, user.is_admin ? 'user' : 'admin')
            }
          >
            <Shield size={16} />
            {user.is_admin ? 'Зняти адміна' : 'Зробити адміном'}
          </button>
          <button
            className={`${dangerButtonClass} sm:col-span-2`}
            onClick={() => onDelete(user.id)}
          >
            <Trash2 size={16} />
            Видалити користувача
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ Icon, label, value, mono = false }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-black uppercase tracking-[0.1em] text-slate-400">
          {label}
        </div>
        <div
          className={`mt-1 break-all text-sm font-black text-slate-800 ${mono ? 'font-mono' : ''}`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function getInitials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('uk-UA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default AdminPanel;
