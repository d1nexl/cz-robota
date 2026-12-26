import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck, ChevronRight, Plus, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import Icon3D from './Icon3D';
import { card } from './detail/parts';
import { field } from './detail/ApplyModal';
import { PageError, PageLogin, SearchField, Tabs } from './page/parts';
import { mainButton, softButton } from './profile/ProfileText';
import { askRobik } from '../utils/askRobik';
import { shortDate } from '../utils/dateUtils';
import { useSiteSettings } from '../utils/siteSettings';
import NewTicket from './support/NewTicket';
import Thread, { TicketStatus } from './support/Thread';
import { isDone, loadThread, topicOf } from './support/tickets';

const LIST = 'id, subject, message, status, priority, category, created_at, user_id';

function Action({ icon, label, text, ...props }) {
  const Tag = props.to ? Link : props.href ? 'a' : 'button';
  return (
    <Tag
      {...(Tag === 'button' && { type: 'button' })}
      {...props}
      className="press group flex min-h-[92px] min-w-0 items-center gap-4 rounded-[26px] bg-white p-4 text-left shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-22px_rgba(4,90,72,0.6)] sm:px-5"
    >
      <Icon3D name={icon} className="h-[52px] w-[52px] shrink-0" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-[17px] font-bold">{label}</span>
        <span className="block break-words text-[15px] text-[#48655C]">{text}</span>
      </span>
      <ChevronRight size={20} className="shrink-0 text-emerald-700 transition-transform group-hover:translate-x-1" />
    </Tag>
  );
}

function Hero({ tickets, onCreate }) {
  const active = tickets.filter((ticket) => !isDone(ticket)).length;
  const stats = [
    ['Звернень', tickets.length],
    ['В роботі', active],
    ['Вирішено', tickets.length - active],
  ];
  return (
    <header className="account-head relative overflow-hidden rounded-[28px] p-6 sm:rounded-[36px] sm:p-10">
      <div className="pointer-events-none absolute right-3 top-4 sm:inset-y-0 sm:right-12 sm:grid sm:place-items-center">
        <Icon3D name="help-big" className="page-icon h-[92px] w-[92px] sm:h-[170px] sm:w-[170px] lg:h-[230px] lg:w-[230px]" />
      </div>
      <div className="relative sm:max-w-[60%]">
        <h1 className="max-w-[10ch] text-[clamp(32px,5.4vw,56px)] font-bold leading-[1.05] tracking-[-0.03em] sm:max-w-none">
          Як ми можемо вам допомогти?
        </h1>
        <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed text-[#1E4A3E] sm:text-[19px]">
          Напишіть нам про будь-яку проблему із сайтом, оголошенням чи акаунтом. Відповідає жива людина.
        </p>
        <button type="button" onClick={onCreate} className={`${mainButton} mt-6 !min-h-[56px] !rounded-[20px] !px-7 !text-[17px]`}>
          <Plus size={20} strokeWidth={2.4} />
          Нове звернення
        </button>
        {tickets.length > 0 && (
          <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-3">
            {stats.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-[15px] text-[#1E4A3E]">{label}</dt>
                <dd className="text-[32px] font-bold leading-none tracking-[-0.03em]">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}

function TicketButton({ ticket, active, onClick }) {
  const { icon, label } = topicOf(ticket);
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-current={active ? 'true' : undefined}
        onClick={onClick}
        className={`press group flex w-full min-w-0 items-start gap-3.5 rounded-[22px] p-3.5 text-left transition ${
          active ? 'bg-[#DDF7EC]' : 'bg-[#F2FAF7] hover:bg-[#E3F8EF]'
        }`}
      >
        <Icon3D name={icon} className="h-11 w-11 shrink-0" />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="line-clamp-2 text-[17px] font-bold [overflow-wrap:anywhere]">{ticket.subject}</span>
          <span className="mb-2 mt-0.5 block text-[15px] text-[#48655C]">
            {label}, {shortDate(ticket.created_at).toLowerCase()}
          </span>
          <TicketStatus ticket={ticket} />
        </span>
      </button>
    </li>
  );
}

function Details({ ticket, thread, failed, onRetry, onBack, onReply, onResolve }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const done = isDone(ticket);

  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    if (await onReply(text.trim())) setText('');
    setBusy(false);
  };

  return (
    <section className={`${card} scroll-mt-28`} aria-label="Звернення">
      <button type="button" onClick={onBack} className={`${softButton} mb-4 lg:hidden`}>
        <ArrowLeft size={18} />
        Усі звернення
      </button>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-[1_1_240px]">
          <h2 className="text-[24px] font-bold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{ticket.subject}</h2>
          <p className="mt-1 text-[15px] text-[#48655C]">
            {topicOf(ticket).label}, {shortDate(ticket.created_at).toLowerCase()}
          </p>
        </div>
        <TicketStatus ticket={ticket} />
      </div>

      <Thread ticket={ticket} thread={failed ? { replies: [], files: [] } : thread} />
      {failed && (
        <p className="mt-4 flex flex-wrap items-center gap-3 text-base">
          Відповіді не завантажились.
          <button type="button" onClick={onRetry} className={softButton}>
            Спробувати ще раз
          </button>
        </p>
      )}

      {done ? (
        <p className="mt-6 flex items-center gap-3 rounded-[22px] bg-[#DDF7EC] p-4 text-base leading-snug">
          <Icon3D name="ok" className="h-11 w-11 shrink-0" />
          Це звернення завершене. Якщо щось залишилось, створіть нове.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-2.5 border-t border-[#E1F0EA] pt-5">
          <textarea
            rows={3}
            maxLength={5000}
            aria-label="Ваша відповідь"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Дописати щось до звернення"
            className={`${field} resize-y py-3 !text-base !font-normal leading-relaxed`}
          />
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" disabled={busy || !text.trim()} className={`${mainButton} flex-1 sm:flex-none`}>
              <Send size={18} />
              {busy ? 'Надсилаємо' : 'Надіслати'}
            </button>
            <button type="button" onClick={onResolve} className={`${softButton} !min-h-[52px] flex-1 whitespace-nowrap !rounded-[18px] sm:flex-none`}>
              <CircleCheck size={19} />
              Питання вирішене
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function SupportPage() {
  const { user, isLoading: authLoading, setIsLoginOpen } = useAuth();
  const { showToast } = useToast();
  const settings = useSiteSettings();
  const [params, setParams] = useSearchParams();
  const [tickets, setTickets] = useState(null);
  const [failed, setFailed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [thread, setThread] = useState(null);
  const [threadFailed, setThreadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mineRef = useRef(null);

  const userId = user?.id;
  const openId = params.get('ticket');

  const load = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    const { data, error } = await supabase
      .from('support_tickets')
      .select(LIST)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Tickets load error:', error);
      setFailed(true);
      return;
    }
    setTickets(data);
  }, [userId]);

  useEffect(() => {
    setTickets(null);
    load();
  }, [load]);

  const list = tickets || [];
  const ticket = list.find(({ id }) => id === openId);
  const ticketId = ticket?.id;

  useEffect(() => {
    if (!ticketId) return undefined;
    let alive = true;
    setThread(null);
    setThreadFailed(false);
    loadThread(ticketId)
      .then((next) => alive && setThread(next))
      .catch((error) => {
        console.error('Thread load error:', error);
        if (alive) setThreadFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [ticketId, attempt]);

  const open = (id) => {
    setParams(id ? { ticket: id } : {}, { replace: true });
    // На телефоні звернення відкривається замість списку, тож показуємо його початок
    if (window.innerWidth < 1024) setTimeout(() => mineRef.current?.scrollIntoView({ block: 'start' }), 0);
  };

  const create = () => (user ? setCreating(true) : setIsLoginOpen(true));

  const reply = async (message) => {
    const { data, error } = await supabase
      .from('support_replies')
      .insert({ ticket_id: ticket.id, author_id: userId, author_type: 'user', message })
      .select('id, author_type, message, created_at')
      .single();
    if (error) {
      console.error('Support reply error:', error);
      showToast('Не вдалося надіслати. Спробуйте ще раз', 'error', 3500);
      return false;
    }
    setThread((old) => ({ files: [], ...old, replies: [...(old?.replies || []), data] }));
    showToast('Надіслано', 'mail', 2500);
    return true;
  };

  const resolve = async () => {
    const change = { status: 'resolved', resolved_at: new Date().toISOString() };
    const { data, error } = await supabase.from('support_tickets').update(change).eq('id', ticket.id).select('id');
    if (error || !data.length) {
      console.error('Ticket resolve error:', error);
      showToast('Не вдалося змінити. Спробуйте ще раз', 'error', 3500);
      return;
    }
    setTickets((old) => old.map((item) => (item.id === ticket.id ? { ...item, ...change } : item)));
    showToast('Раді, що все вирішилось', 'success', 3000);
  };

  const found = list.filter(({ subject, message }) => `${subject} ${message}`.toLowerCase().includes(query.trim().toLowerCase()));
  const fits = (id) => (item) => id === 'all' || isDone(item) === (id === 'done');
  const shown = found.filter(fits(tab));

  let content;
  if (!user && !authLoading) {
    content = <PageLogin image="letter-big" text="Після входу можна написати нам і побачити тут усі відповіді." />;
  } else if (failed) {
    content = <PageError onRetry={load} />;
  } else if (!tickets) {
    content = <div className="skeleton h-[260px] rounded-[28px]" role="status" aria-label="Завантажуємо" />;
  } else if (!list.length) {
    content = (
      <div className={`${card} grid justify-items-center !py-10 text-center`}>
        <Icon3D name="letter-big" className="page-icon h-[130px] w-[130px]" />
        <h3 className="mt-5 text-[22px] font-bold">Звернень ще немає</h3>
        <p className="mb-5 mt-1.5 max-w-[42ch] text-[17px] leading-relaxed text-[#48655C]">
          Коли ви напишете нам, тут буде все листування.
        </p>
        <button type="button" onClick={create} className={softButton}>
          <Plus size={18} />
          Написати
        </button>
      </div>
    );
  } else {
    content = (
      <div className="grid items-start gap-[18px] lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className={`min-w-0 ${ticket ? 'hidden lg:block' : ''}`}>
          {list.length > 3 && (
            <>
              <SearchField label="Знайти звернення" placeholder="Тема або текст" value={query} onChange={setQuery} />
              <div className="-mt-2 mb-3">
                <Tabs
                  label="Які звернення показати"
                  value={tab}
                  onChange={setTab}
                  options={[
                    { id: 'all', label: 'Усі', count: found.length },
                    { id: 'active', label: 'В роботі', count: found.filter(fits('active')).length },
                    { id: 'done', label: 'Вирішені', count: found.filter(fits('done')).length },
                  ]}
                />
              </div>
            </>
          )}
          <ul className={`${card} grid gap-2 !p-3`}>
            {shown.map((item) => (
              <TicketButton key={item.id} ticket={item} active={item.id === openId} onClick={() => open(item.id)} />
            ))}
            {!shown.length && <li className="py-8 text-center text-base font-semibold">Нічого не знайшли</li>}
          </ul>
        </div>
        {ticket ? (
          <Details
            key={ticket.id}
            ticket={ticket}
            thread={thread}
            failed={threadFailed}
            onRetry={() => setAttempt((n) => n + 1)}
            onBack={() => open(null)}
            onReply={reply}
            onResolve={resolve}
          />
        ) : (
          <div className={`${card} hidden min-h-[320px] place-items-center text-center lg:grid`}>
            <div className="grid justify-items-center gap-4">
              <Icon3D name="talk" className="h-24 w-24" />
              <p className="max-w-[30ch] text-[17px] leading-relaxed text-[#48655C]">
                Оберіть звернення ліворуч, щоб прочитати відповіді
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="mx-auto min-h-[80vh] w-full max-w-[1232px] px-4 pb-14 pt-12 text-ink sm:px-6 sm:pt-14">
      <Hero tickets={list} onCreate={create} />

      {settings.note && (
        <p className="mt-[18px] flex items-center gap-4 whitespace-pre-line rounded-[26px] bg-[#FFF3D1] p-4 text-[17px] leading-relaxed [overflow-wrap:anywhere] sm:px-6">
          <Icon3D name="info" className="h-11 w-11 shrink-0" />
          {settings.note}
        </p>
      )}

      <div className={`mt-[18px] grid gap-3 sm:grid-cols-2 sm:gap-[18px] ${settings.phone ? '' : 'lg:grid-cols-3'}`}>
        <Action icon="letter" label="Написати на пошту" text={settings.email} href={`mailto:${settings.email}`} />
        {settings.phone && (
          <Action icon="talk" label="Подзвонити" text={settings.phone} href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`} />
        )}
        <Action icon="ask" label="Часті питання" text="Договори, житло, документи" to="/faq" />
        <Action icon="info" label="Запитати Робіка" text="Відповість одразу" onClick={() => askRobik('')} />
      </div>

      <section ref={mineRef} className="mt-10 scroll-mt-28">
        <h2 className="mb-4 text-[clamp(26px,3.4vw,34px)] font-bold leading-tight tracking-[-0.025em]">Мої звернення</h2>
        {content}
      </section>

      <NewTicket
        open={creating}
        onClose={() => setCreating(false)}
        userId={userId}
        onCreated={(created) => {
          setTickets((old) => [created, ...(old || [])]);
          setCreating(false);
          open(created.id);
        }}
      />
    </main>
  );
}

export default SupportPage;
