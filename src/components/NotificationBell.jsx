import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import Icon3D from './Icon3D';
import JobsCheckCard, { JOBS_CHECK_LINK } from './JobsCheckCard';
import Modal from './Modal';
import { Popover } from './PickMenu';
import { softButton } from './profile/ProfileText';
import { shortDate } from '../utils/dateUtils';
import { plural } from '../utils/plural';
import { PHONE, useMediaQuery } from '../utils/useMediaQuery';
import { useNotifications } from '../utils/useNotifications';

const STATUS = {
  accepted: { icon: 'ok', tone: 'bg-[#DDF7EC]', title: 'Вас запрошують на роботу' },
  rejected: { icon: 'no', tone: 'bg-[#FDE8EF]', title: 'Цього разу відмовили' },
  viewed: { icon: 'eye', tone: 'bg-[#E0F0FD]', title: 'Ваш відгук переглянули' },
};

function look({ type, title, metadata, related_id: relatedId }) {
  if (type === 'application') return { icon: 'people', tone: 'bg-[#FFF1CC]', to: '/applications/inbox' };
  if (type === 'support_reply') {
    return { icon: 'help', tone: 'bg-[#DDF7EC]', to: relatedId ? `/support?ticket=${relatedId}` : '/support' };
  }
  if (type === 'employer_reply') return { icon: 'letter', tone: 'bg-[#E0F0FD]', to: '/applications/my' };
  if (type === 'jobs_check') return { icon: 'clock', tone: 'bg-[#FFF1CC]', to: JOBS_CHECK_LINK };
  if (type === 'status_change') {
    const status = STATUS[metadata?.new_status];
    return { icon: 'clock', tone: 'bg-[#FFF1CC]', ...status, title: status?.title || title, to: '/applications/my' };
  }
  return { icon: 'info', tone: 'bg-[#DDF7EC]' };
}

// Старі сповіщення приходять зі смайликами, а поруч уже є своя іконка
const tidy = (text) =>
  String(text ?? '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/"([^"]+)"/g, '«$1»')
    .replace(/\s+/g, ' ')
    .trim();

function when(date) {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return 'щойно';
  if (minutes < 60) return `${minutes} хв тому`;
  if (shortDate(date) !== 'Сьогодні') return shortDate(date);
  return new Date(date).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

function Item({ item, onOpen }) {
  const { icon, tone, title } = look(item);
  const message = tidy(item.message);
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={`press group flex w-full min-w-0 items-start gap-3 rounded-[22px] p-2.5 text-left transition-colors ${
          item.is_read ? 'hover:bg-[#F2FAF7]' : 'bg-[#EAF7F1] hover:bg-[#DDF7EC]'
        }`}
      >
        <span className={`grid h-[54px] w-[54px] shrink-0 place-items-center rounded-[17px] ${tone}`}>
          <Icon3D name={icon} className="h-[46px] w-[46px]" />
        </span>
        <span className="min-w-0 flex-1 pt-0.5 leading-snug">
          <span className="flex items-start gap-2">
            <span className="line-clamp-2 min-w-0 flex-1 break-words text-[15px] font-semibold">
              {tidy(title || item.title) || 'Сповіщення'}
            </span>
            {!item.is_read && (
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#E8622C]">
                <span className="sr-only">Нове</span>
              </span>
            )}
          </span>
          {message && (
            <span className="mt-0.5 line-clamp-3 break-words text-[15px] text-[#48655C]">{message}</span>
          )}
          <span className="mt-1 block text-sm text-[#48655C]">{when(item.created_at)}</span>
        </span>
      </button>
    </li>
  );
}

function Group({ title, items, onOpen }) {
  if (!items.length) return null;
  return (
    <section>
      <h3 className="px-2.5 pb-1.5 text-[15px] font-semibold text-[#48655C]">{title}</h3>
      <ul className="grid gap-1.5">
        {items.map((item) => (
          <Item key={item.id} item={item} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

function Note({ icon, title, text, children }) {
  return (
    <div className="grid justify-items-center gap-1 px-4 pb-6 pt-4 text-center">
      <Icon3D name={icon} className="mb-2 h-24 w-24" />
      <p className="text-lg font-bold">{title}</p>
      <p className="max-w-[290px] text-[15px] leading-relaxed text-[#48655C]">{text}</p>
      {children}
    </div>
  );
}

// Дозвіл на сповіщення від браузера питаємо лише за кнопкою, а не одразу після входу
function DevicePermission() {
  const [state, setState] = useState(() => ('Notification' in window ? window.Notification.permission : 'none'));
  if (state !== 'default') return null;
  return (
    <button
      type="button"
      onClick={() => window.Notification.requestPermission().then(setState).catch(() => setState('none'))}
      className={`${softButton} w-full !rounded-[18px]`}
    >
      <BellRing size={18} />
      Повідомляти на цьому пристрої
    </button>
  );
}

function List({ items, status, onOpen, onRetry }) {
  if (status === 'loading') {
    return (
      <div className="grid gap-2" role="status" aria-label="Завантажуємо сповіщення">
        {[0, 1, 2].map((n) => (
          <div key={n} className="skeleton h-[84px] rounded-[22px]" />
        ))}
      </div>
    );
  }
  if (status === 'error') {
    return (
      <Note icon="warn" title="Не вдалося завантажити" text="Перевірте інтернет і спробуйте ще раз.">
        <button type="button" onClick={onRetry} className={`${softButton} mt-3`}>
          Спробувати ще раз
        </button>
      </Note>
    );
  }
  if (!items.length) {
    return (
      <Note
        icon="letter"
        title="Поки тихо"
        text="Тут з'являться відповіді роботодавців і нові відгуки на ваші оголошення."
      />
    );
  }
  // Прохання перевірити вакансії тримаємо зверху, доки його не відкрили
  const asks = items.filter((item) => item.type === 'jobs_check' && !item.is_read);
  const rest = items.filter((item) => !asks.includes(item));
  const today = rest.filter((item) => shortDate(item.created_at) === 'Сьогодні');
  const earlier = rest.filter((item) => !today.includes(item));
  return (
    <div className="grid gap-4">
      {asks.map((item) => (
        <JobsCheckCard
          key={item.id}
          title={item.title}
          message={item.message}
          jobs={item.metadata?.jobs}
          time={when(item.created_at)}
          onOpen={() => onOpen(item)}
        />
      ))}
      <Group title="Сьогодні" items={today} onOpen={onOpen} />
      <Group title="Раніше" items={earlier} onOpen={onOpen} />
    </div>
  );
}

function NotificationBell({ user }) {
  const navigate = useNavigate();
  const phone = useMediaQuery(PHONE);
  const { items, status, load, markRead } = useNotifications(user?.id);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const close = useRef((refocus) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus({ preventScroll: true });
  }).current;

  useEffect(() => {
    if (open) panelRef.current?.focus({ preventScroll: true });
  }, [open]);

  if (!user) return null;

  const unread = items.filter((item) => !item.is_read);
  const summary = unread.length
    ? `${unread.length} ${plural(unread.length, 'нове', 'нових', 'нових')}`
    : 'Усе прочитано';

  const openItem = (item) => {
    if (!item.is_read) markRead([item.id]);
    const { to } = look(item);
    if (!to) return;
    close(false);
    navigate(to);
  };

  const readAll = unread.length > 0 && (
    <button type="button" onClick={() => markRead(unread.map(({ id }) => id))} className={softButton}>
      <CheckCheck size={18} />
      Прочитати всі
    </button>
  );
  const list = <List items={items} status={status} onOpen={openItem} onRetry={load} />;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={unread.length ? `Сповіщення, ${summary}` : 'Сповіщення'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open) load();
          setOpen(!open);
        }}
        className={`bell-btn press relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
          open ? 'bg-[#DDF7EC] text-emerald-800' : 'hover:bg-[#EAF8F2]'
        }`}
        data-new={unread.length > 0 || undefined}
      >
        <Bell size={22} strokeWidth={1.9} className="bell-btn__icon" />
        {unread.length > 0 && (
          <span
            key={unread.length}
            className="bell-btn__count absolute -right-0.5 -top-0.5 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 border-white bg-[#C8430F] px-1 text-xs font-bold leading-none text-white"
          >
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>

      {phone ? (
        <Modal
          open={open}
          onClose={() => close(true)}
          title="Сповіщення"
          text={status === 'ready' && items.length ? summary : undefined}
          icon={Bell}
          above={readAll || undefined}
        >
          {list}
          <div className="mt-4">
            <DevicePermission />
          </div>
        </Modal>
      ) : (
        <AnimatePresence>
          {open && (
            <Popover
              anchorRef={buttonRef}
              width={428}
              align="end"
              onClose={close}
              closeOnTab={false}
              gap={22}
              role="dialog"
              aria-label="Сповіщення"
            >
              <div
                ref={panelRef}
                tabIndex={-1}
                className="outline-none"
                onBlur={(event) => {
                  const next = event.relatedTarget;
                  if (next && !event.currentTarget.contains(next)) close(false);
                }}
              >
                <div className="account-head mb-3 flex min-h-[84px] items-center gap-3 rounded-[24px] px-4 py-3">
                  <div className="min-w-0 flex-1 leading-tight">
                    <h2 className="text-xl font-bold tracking-[-0.02em]">Сповіщення</h2>
                    {status === 'ready' && items.length > 0 && (
                      <p className="mt-1 text-[15px] text-[#28503F]">{summary}</p>
                    )}
                  </div>
                  {readAll}
                </div>
                {list}
                <div className="mt-3 empty:hidden">
                  <DevicePermission />
                </div>
              </div>
            </Popover>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

export default NotificationBell;
