import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../ToastContainer';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { Page, PageEmpty, PageError, PageLogin } from '../page/parts';
import { softButton } from '../profile/ProfileText';
import { plural } from '../../utils/plural';
import { AdminContext } from './shared';
import Overview from './Overview';
import People from './People';
import Posts from './Posts';
import Invite from './Invite';
import Tickets from './Tickets';
import Reports from './Reports';
import Campaigns from './Campaigns';
import SiteSettings from './SiteSettings';

const TABS = [
  { id: 'overview', label: 'Огляд', icon: 'chart', View: Overview },
  { id: 'invite', label: 'Запросити', icon: 'letter', View: Invite },
  { id: 'people', label: 'Люди', icon: 'people', View: People },
  { id: 'posts', label: 'Оголошення', icon: 'work', View: Posts },
  { id: 'support', label: 'Підтримка', icon: 'help', View: Tickets },
  { id: 'reports', label: 'Скарги', icon: 'warn', View: Reports },
  { id: 'campaigns', label: 'Реклама', icon: 'rocket', View: Campaigns },
  { id: 'settings', label: 'Налаштування', icon: 'gear', View: SiteSettings },
];

// Питання перед дією, яку не повернути
function Question({ question, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    await question.action();
    setBusy(false);
    onClose();
  };
  return (
    <Modal
      open={Boolean(question)}
      onClose={() => !busy && onClose()}
      icon={TriangleAlert}
      tone="bg-[#FFE1E6] text-[#B4233B]"
      width="sm:max-w-[460px]"
      title={question?.title}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" disabled={busy} onClick={onClose} className={`${softButton} !min-h-[54px] !rounded-[18px]`}>
            Скасувати
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={run}
            className="press min-h-[54px] rounded-[18px] bg-[#C22F49] px-4 text-base font-semibold text-white transition hover:bg-[#A92039] disabled:opacity-60"
          >
            {busy ? 'Зачекайте' : question?.button || 'Видалити'}
          </button>
        </div>
      }
    >
      <p className="text-[17px] leading-relaxed text-[#28503F] [overflow-wrap:anywhere]">{question?.text}</p>
    </Modal>
  );
}

const countOf = async (table, statuses) => {
  const { count } = await supabase.from(table).select('id', { count: 'exact', head: true }).in('status', statuses);
  return count || 0;
};

function AdminPanel() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [access, setAccess] = useState('checking');
  const [counts, setCounts] = useState({ support: 0, reports: 0 });
  const [question, setQuestion] = useState(null);
  const cache = useRef({});
  const navRef = useRef(null);

  const userId = user?.id;
  const check = useCallback(async () => {
    if (!userId) return;
    setAccess('checking');
    const { data, error } = await supabase.from('admins').select('user_id').eq('user_id', userId).limit(1);
    if (error) console.error('Admin check error:', error);
    setAccess(error ? 'error' : data.length ? 'yes' : 'no');
  }, [userId]);

  const refreshCounts = useCallback(async () => {
    const [support, reports] = await Promise.all([
      countOf('support_tickets', ['open', 'in_progress']),
      countOf('reports', ['pending', 'reviewed']),
    ]);
    setCounts({ support, reports });
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (access === 'yes') refreshCounts();
  }, [access, refreshCounts]);

  const { id: tab, View } = TABS.find(({ id }) => id === params.get('tab')) || TABS[0];
  const open = useCallback((id) => setParams(id === 'overview' ? {} : { tab: id }, { replace: true }), [setParams]);

  // На телефоні обрана вкладка завжди видна
  useEffect(() => {
    const row = navRef.current;
    const active = row?.querySelector('[aria-pressed="true"]');
    if (active) row.scrollTo({ left: active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2 });
  }, [tab, access]);

  const admin = useMemo(
    () => ({
      userId,
      cache,
      open,
      refreshCounts,
      ask: setQuestion,
      say: showToast,
      fail: (error, text = 'Не вдалося. Спробуйте ще раз') => {
        console.error('Admin action error:', error);
        showToast(text, 'error', 4500);
      },
      // Запис в історію дій. Якщо не записалось, саму дію це не скасовує
      log: async (action, type, id, details = {}) => {
        const { error } = await supabase
          .from('admin_logs')
          .insert({ admin_id: userId, action, target_type: type, target_id: id, details });
        if (error) console.error('Admin log error:', error);
      },
    }),
    [userId, open, refreshCounts, showToast],
  );

  const waiting = counts.support + counts.reports;
  let text = 'Люди, оголошення, звернення, скарги й реклама';
  if (access === 'yes') {
    text = waiting
      ? `${waiting} ${plural(waiting, 'звернення чи скарга чекає', 'звернення й скарги чекають', 'звернень і скарг чекають')} на вас`
      : 'Усі звернення й скарги розглянуті';
  }

  let content = <div className="skeleton mt-5 h-[340px] rounded-[28px]" role="status" aria-label="Завантажуємо" />;
  if (!user && !isLoading) {
    content = <PageLogin image="lock-big" text="Адмін-панель відкривається лише команді сайту." />;
  } else if (access === 'error') {
    content = <PageError onRetry={check} />;
  } else if (access === 'no') {
    content = (
      <PageEmpty
        image="lock-big"
        title="Сюди може лише команда сайту"
        text="У вашого акаунта немає прав адміністратора."
        action="На головну"
        onAction={() => navigate('/')}
      />
    );
  } else if (access === 'yes') {
    content = (
      <AdminContext.Provider value={admin}>
        <nav
          ref={navRef}
          aria-label="Розділи адмін-панелі"
          className="scroll-row relative -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
        >
          {TABS.map(({ id, label, icon }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => open(id)} className="quick-chip group press">
              <Icon3D name={icon} className="h-[30px] w-[30px]" />
              {label}
              {counts[id] > 0 && (
                <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#FFD75E] px-1.5 text-sm font-bold text-ink">
                  {counts[id]}
                </span>
              )}
            </button>
          ))}
        </nav>
        <View key={tab} />
        <Question question={question} onClose={() => setQuestion(null)} />
      </AdminContext.Provider>
    );
  }

  return (
    <Page title="Адмін-панель" text={text} image="gear-big">
      {content}
    </Page>
  );
}

export default AdminPanel;
