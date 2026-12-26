import { FileText } from 'lucide-react';
import { Bubble } from '../page/parts';
import Icon3D from '../Icon3D';
import { shortDate } from '../../utils/dateUtils';
import { STATUS, statusOf } from './tickets';

export function TicketStatus({ ticket }) {
  const { icon, label, tone } = STATUS[statusOf(ticket)];
  return (
    <span className={`inline-flex min-h-8 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-1 pr-3 text-[14px] font-bold ${tone}`}>
      <Icon3D name={icon} className="h-6 w-6" />
      {label}
    </span>
  );
}

function Files({ files }) {
  if (!files.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map(({ id, url, file_name: name, file_type: type }) => (
        <li key={id}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="press flex max-w-[220px] items-center gap-2.5 rounded-[16px] bg-[#F2FAF7] p-2 pr-3.5 text-[15px] font-semibold transition hover:bg-[#DDF7EC]"
          >
            {type?.startsWith('image/') && url ? (
              <img src={url} alt="" className="h-12 w-12 shrink-0 rounded-[10px] object-cover" />
            ) : (
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-white text-emerald-700">
                <FileText size={21} />
              </span>
            )}
            <span className="truncate">{name || 'Файл'}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// Листування одного звернення. admin: дивиться підтримка, тоді «своє» це її відповіді
function Thread({ ticket, thread, admin = false, person }) {
  return (
    <div className="grid gap-4">
      <Bubble own={!admin} who={admin ? person : 'Ви'} date={shortDate(ticket.created_at)}>
        {ticket.message}
      </Bubble>
      {thread && <Files files={thread.files} />}
      {!thread && <div className="skeleton h-20 rounded-[22px]" role="status" aria-label="Завантажуємо" />}
      {thread?.replies.map((reply) => {
        const fromTeam = reply.author_type === 'admin';
        return (
          <Bubble
            key={reply.id}
            own={fromTeam === admin}
            who={fromTeam ? (admin ? 'Ви' : 'Підтримка') : admin ? person : 'Ви'}
            date={shortDate(reply.created_at)}
          >
            {reply.message}
          </Bubble>
        );
      })}
    </div>
  );
}

export default Thread;
