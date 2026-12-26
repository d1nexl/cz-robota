import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight, Headset, LogOut, Settings, ShieldCheck } from 'lucide-react';
import Icon3D from './Icon3D';
import { Popover } from './PickMenu';
import { useSavedJobs } from './contexts/SavedJobsContext';
import { avatarTone } from '../utils/resumeLook';
import { plural } from '../utils/plural';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

export function Avatar({ name, src, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-bold ${avatarTone(name)} ${className}`}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials(name)}
    </span>
  );
}

function Tile({ icon, tone, label, hint, count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press group relative flex min-h-[124px] flex-col justify-between gap-2 rounded-[24px] p-3.5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_28px_-18px_rgba(4,70,58,0.75)] ${tone}`}
    >
      <Icon3D name={icon} className="h-[52px] w-[52px]" />
      <span className="leading-tight">
        <span className="block text-base font-semibold">{label}</span>
        <span className="mt-0.5 block text-sm text-[#3F5B52]">{hint}</span>
      </span>
      {count > 0 && (
        <span className="absolute right-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-white px-2 text-sm font-bold">
          {count}
        </span>
      )}
    </button>
  );
}

function Row({ icon: Icon, label, onClick, danger = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press group flex min-h-[50px] min-w-0 items-center gap-2 rounded-[18px] px-2.5 text-left text-[15px] max-[389px]:gap-1.5 max-[389px]:px-1.5 max-[359px]:text-[14px] max-[359px]:tracking-[-0.02em] font-semibold transition-colors ${
        danger ? 'text-[#B4233B] hover:bg-[#FFF1F3]' : 'hover:bg-[#EAF7F1]'
      } ${className}`}
    >
      <Icon
        size={19}
        strokeWidth={1.9}
        className={`shrink-0 transition-transform duration-300 group-hover:scale-110 ${danger ? '' : 'text-emerald-700'}`}
      />
      <span className="truncate">{label}</span>
    </button>
  );
}

// Вміст меню акаунта: той самий у випадному вікні на комп'ютері і в шторці на телефоні.
// go: { profile, saved, myJobs, myApplications, inbox, settings, support, admin, logout }
export function AccountPanel({ user, avatarUrl, isAdmin, sentCount, inboxCount, go }) {
  const { savedJobs } = useSavedJobs();
  const saved = savedJobs.length;

  return (
    <div className="grid gap-2.5">
      <button
        type="button"
        onClick={go.profile}
        className="press account-head group flex min-w-0 items-center gap-3.5 rounded-[24px] p-3.5 text-left"
      >
        <Avatar
          name={user.name}
          src={avatarUrl}
          className="h-16 w-16 border-[3px] border-white text-xl transition-transform duration-300 group-hover:scale-105"
        />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-lg font-bold">{user.name}</span>
          <span className="mt-0.5 block truncate text-sm text-[#28503F]">{user.email}</span>
          <span className="mt-1.5 flex items-center gap-1 text-[15px] font-semibold text-emerald-800">
            Мій профіль
            <ChevronRight
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </span>
        </span>
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        <Tile
          icon="heart"
          tone="bg-[#FDE8EF]"
          label="Обране"
          hint={
            saved
              ? `${saved} ${plural(saved, 'оголошення', 'оголошення', 'оголошень')}`
              : 'Поки порожньо'
          }
          onClick={go.saved}
        />
        <Tile
          icon="work"
          tone="bg-[#DDF7EC]"
          label="Мої вакансії"
          hint="Перегляди й зміни"
          onClick={go.myJobs}
        />
        <Tile
          icon="letter"
          tone="bg-[#E0F0FD]"
          label="Мої відгуки"
          hint={sentCount ? 'Чекають відповіді' : 'Куди ви писали'}
          count={sentCount}
          onClick={go.myApplications}
        />
        <Tile
          icon="people"
          tone="bg-[#FFF1CC]"
          label="Кандидати"
          hint={inboxCount ? 'Є нові відгуки' : 'Хто відгукнувся'}
          count={inboxCount}
          onClick={go.inbox}
        />
      </div>

      <div className="grid grid-cols-2 gap-1">
        <Row icon={Settings} label="Налаштування" onClick={go.settings} />
        <Row icon={Headset} label="Підтримка" onClick={go.support} />
        {isAdmin && <Row icon={ShieldCheck} label="Адмін панель" onClick={go.admin} />}
        <Row icon={LogOut} label="Вийти" onClick={go.logout} danger className={isAdmin ? '' : 'col-span-2'} />
      </div>
    </div>
  );
}

// Кнопка з аватаркою в шапці та меню під нею
function AccountMenu(props) {
  const { user, avatarUrl, inboxCount } = props;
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

  const go = Object.fromEntries(
    Object.entries(props.go).map(([key, run]) => [
      key,
      () => {
        close(false);
        run();
      },
    ]),
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Меню профілю"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`press relative hidden rounded-full ring-2 ring-offset-2 transition duration-300 hover:scale-105 lg:block ${
          open ? 'ring-emerald-600' : 'ring-transparent hover:ring-[#8FE3C6]'
        }`}
      >
        <Avatar name={user.name} src={avatarUrl} className="h-11 w-11 text-[15px]" />
        {inboxCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#E8622C]" />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <Popover
            anchorRef={buttonRef}
            width={392}
            align="end"
            onClose={close}
            closeOnTab={false}
            gap={22}
            role="dialog"
            aria-label="Меню профілю"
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
              <AccountPanel {...props} go={go} />
            </div>
          </Popover>
        )}
      </AnimatePresence>
    </>
  );
}

export default AccountMenu;
