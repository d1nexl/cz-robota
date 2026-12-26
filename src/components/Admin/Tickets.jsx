import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Headset, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { withContacts } from '../../utils/contacts';
import { loadAll } from '../../utils/loadAll';
import { shortDate } from '../../utils/dateUtils';
import { Avatar } from '../AccountMenu';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import ContactLinks from '../page/ContactLinks';
import { SearchField, Tabs } from '../page/parts';
import { field } from '../detail/ApplyModal';
import { mainButton } from '../profile/ProfileText';
import Thread, { TicketStatus } from '../support/Thread';
import { STATUS, isDone, loadThread, statusOf, topicOf } from '../support/tickets';
import { Chip, LongList, Nothing, TabState, matches, mustChange, useAdmin, useTabData, white } from './shared';

async function fetchTickets() {
  const tickets = await loadAll(() =>
    supabase
      .from('support_tickets')
      .select('*, person:user_id(id, name, avatar_url)')
      .order('created_at', { ascending: false })
      .order('id'),
  );
  return tickets.map((ticket) => ({ ...ticket, person: { name: 'Людина', ...ticket.person } }));
}

function Ticket({ ticket, onOpen }) {
  const { icon, label } = topicOf(ticket);
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className={`${white} press flex w-full min-w-0 flex-wrap items-center gap-x-3.5 gap-y-2.5 !rounded-[24px] p-4 text-left transition hover:bg-[#F2FAF7] sm:px-5`}
      >
        <Icon3D name={icon} className="h-12 w-12 shrink-0" />
        <span className="min-w-0 flex-[1_1_200px] leading-snug">
          <span className="line-clamp-2 text-[17px] font-bold [overflow-wrap:anywhere]">{ticket.subject}</span>
          <span className="block truncate text-[15px] text-[#48655C]">
            {ticket.person.name}, {label.toLowerCase()}, {shortDate(ticket.created_at).toLowerCase()}
          </span>
        </span>
        {ticket.priority === 'high' && !isDone(ticket) && (
          <Chip icon="alert" tone="bg-[#FFE1E6] text-[#8F1C30]">
            Терміново
          </Chip>
        )}
        <TicketStatus ticket={ticket} />
      </button>
    </li>
  );
}

function Answer({ onSend }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    if (await onSend(text.trim())) setText('');
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="grid gap-2.5 sm:grid-cols-[1fr_auto] sm:items-end">
      <textarea
        rows={2}
        aria-label="Відповідь"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Напишіть відповідь"
        className={`${field} resize-none py-3 !text-base !font-normal leading-relaxed`}
      />
      <button type="submit" disabled={busy || !text.trim()} className={mainButton}>
        <Send size={18} />
        {busy ? 'Надсилаємо' : 'Відповісти'}
      </button>
    </form>
  );
}

function Tickets() {
  const { say, fail, log, userId, refreshCounts } = useAdmin();
  const { data: tickets, setData, failed, load } = useTabData('support', fetchTickets);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('waiting');
  const [thread, setThread] = useState(null);
  const [contacts, setContacts] = useState(null);
  const lastRef = useRef(null);
  const endRef = useRef(null);

  const list = tickets || [];
  const openId = params.get('ticket');
  const ticket = list.find(({ id }) => id === openId);
  if (ticket) lastRef.current = ticket;
  const view = ticket || lastRef.current;
  const personId = ticket?.person.id;

  const open = (id) => setParams(id ? { tab: 'support', ticket: id } : { tab: 'support' }, { replace: true });

  useEffect(() => {
    if (!openId) return undefined;
    let alive = true;
    setThread(null);
    loadThread(openId)
      .then((next) => alive && setThread(next))
      .catch((error) => alive && fail(error, 'Листування не завантажилось'));
    return () => {
      alive = false;
    };
  }, [openId, fail]);

  useEffect(() => {
    if (!personId) return undefined;
    let alive = true;
    setContacts(null);
    withContacts([{ id: personId }]).then(([person]) => alive && setContacts(person));
    return () => {
      alive = false;
    };
  }, [personId]);

  const replies = thread?.replies.length;
  useEffect(() => {
    if (replies) endRef.current?.scrollIntoView({ block: 'end' });
  }, [replies]);

  const patch = (id, change) => setData((old) => old.map((item) => (item.id === id ? { ...item, ...change } : item)));

  // Людина бачить це в дзвіночку. Якщо не дійшло, сама відповідь на сайті вже є
  const notify = async (title, message) => {
    const { error } = await supabase
      .from('notifications')
      .insert({ user_id: ticket.user_id, type: 'support_reply', title, message, related_id: ticket.id });
    if (error) console.error('Support notification error:', error);
  };

  const setStatus = async (status) => {
    if (status === statusOf(ticket)) return;
    const change = {
      status,
      updated_at: new Date().toISOString(),
      resolved_at: ['resolved', 'closed'].includes(status) ? new Date().toISOString() : null,
    };
    try {
      mustChange(await supabase.from('support_tickets').update(change).eq('id', ticket.id).select('id'));
      patch(ticket.id, change);
      refreshCounts();
      log(`Звернення «${ticket.subject}»: ${STATUS[status].label.toLowerCase()}`, 'support', ticket.id);
      say(`Статус: ${STATUS[status].label.toLowerCase()}`, 'success', 2500);
      if (status === 'resolved') notify('Ваше звернення вирішено', `Звернення «${ticket.subject}» позначено вирішеним`);
    } catch (error) {
      fail(error);
    }
  };

  const answer = async (message) => {
    const { data, error } = await supabase
      .from('support_replies')
      .insert({ ticket_id: ticket.id, author_id: userId, author_type: 'admin', message })
      .select('id, author_type, message, created_at')
      .single();
    if (error) {
      fail(error, 'Не вдалося надіслати. Спробуйте ще раз');
      return false;
    }
    setThread((old) => ({ files: [], ...old, replies: [...(old?.replies || []), data] }));
    const change = {
      status: isDone(ticket) ? ticket.status : 'in_progress',
      updated_at: new Date().toISOString(),
    };
    const saved = await supabase.from('support_tickets').update(change).eq('id', ticket.id);
    if (saved.error) console.error('Ticket status error:', saved.error);
    else patch(ticket.id, change);
    notify('Підтримка відповіла вам', message.length > 160 ? `${message.slice(0, 157)}...` : message);
    log(`Відповідь на звернення «${ticket.subject}»`, 'support', ticket.id);
    say('Відповідь надіслано', 'mail', 2500);
    return true;
  };

  const found = list.filter((t) => matches(query, [t.subject, t.message, t.person.name]));
  const fits = (id) => (t) => id === 'all' || (id === 'waiting' ? !isDone(t) : isDone(t));
  const shown = found.filter(fits(tab));

  return (
    <TabState data={tickets} failed={failed} onRetry={load}>
      <SearchField label="Знайти звернення" placeholder="Тема, текст або ім’я" value={query} onChange={setQuery} className="mt-5" />
      <Tabs
        label="Які звернення показати"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'waiting', label: 'Чекають', icon: 'clock', count: found.filter(fits('waiting')).length },
          { id: 'done', label: 'Завершені', icon: 'ok', count: found.filter(fits('done')).length },
          { id: 'all', label: 'Усі', icon: 'help', count: found.length },
        ]}
      />
      {shown.length ? (
        <LongList
          key={tab + query}
          items={shown}
          render={(item) => <Ticket key={item.id} ticket={item} onOpen={() => open(item.id)} />}
        />
      ) : (
        <Nothing>{tab === 'waiting' && !query ? 'Ніхто не чекає на відповідь' : 'Таких звернень немає'}</Nothing>
      )}

      <Modal
        open={Boolean(ticket)}
        onClose={() => open(null)}
        icon={Headset}
        title={view?.subject}
        text={view && topicOf(view).label}
        width="sm:max-w-[680px]"
        footer={<Answer key={view?.id} onSend={answer} />}
      >
        {view && (
          <div className="grid gap-5">
            <div className="flex items-center gap-3">
              <Avatar name={view.person.name} src={view.person.avatar_url} className="h-12 w-12 text-base" />
              <p className="min-w-0 truncate text-[17px] font-bold">{view.person.name}</p>
            </div>
            <ContactLinks
              contacts={[
                { type: 'phone', value: contacts?.phone },
                { type: 'email', value: contacts?.email },
              ]}
            />
            <div role="group" aria-label="Статус звернення" className="flex flex-wrap gap-2">
              {Object.entries(STATUS).map(([id, { label }]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={statusOf(view) === id}
                  onClick={() => setStatus(id)}
                  className="choice choice--small"
                >
                  {label}
                </button>
              ))}
            </div>
            <Thread admin ticket={view} thread={thread} person={view.person.name.split(' ')[0]} />
            <span ref={endRef} />
          </div>
        )}
      </Modal>
    </TabState>
  );
}

export default Tickets;
