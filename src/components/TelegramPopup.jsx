import { useEffect, useState } from 'react';
import { Bell, MapPin, MessageCircle, Send } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import Modal from './Modal';
import plane from '../img/icons/tg-big.webp';
import cloud from '../img/hero/cloud.webp';
import { ADD_JOB_PATH } from '../data/addJob';
import { OFFER_PATH } from '../utils/jobOffer';

const CHANNEL = 'https://t.me/robotaczcz2';
const DELAY = 9000;
// Тут роботодавці й адмін, їм канал із вакансіями не потрібен
const QUIET = ['/admin', ADD_JOB_PATH, OFFER_PATH];
const has = (key) => localStorage.getItem(key) === 'true';

const VIEWS = {
  // Тим, хто міг бути підписаний на старий канал
  moved: {
    title: 'У нас новий Telegram-канал',
    text: 'Старий канал заблокували. Свіжі вакансії тепер виходять у новому.',
    stay: 'Пізніше',
  },
  subscribe: {
    title: 'Нові вакансії в Telegram',
    text: 'Підпишіться, і свіжа робота в Чехії буде прямо в телефоні.',
    stay: 'Ні, дякую',
  },
};

const POINTS = [
  { icon: MapPin, text: 'Вакансії з різних міст Чехії' },
  { icon: MessageCircle, text: 'Можна швидше написати роботодавцю' },
  { icon: Bell, text: 'Нові пости приходять у сповіщеннях' },
];

// Яке вікно показати. Кожна людина бачить лише одне, і лише один раз
function pickView(user) {
  if (user && !has('tg_blocked_popup_dismissed')) return 'moved';
  if (!has('tg_popup_dismissed') && !has('tg_popup_joined')) return 'subscribe';
  return null;
}

function TelegramPopup() {
  const { user, isLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('subscribe');

  // Чекаємо, поки людина почне користуватись сайтом, і не перебиваємо інші вікна
  useEffect(() => {
    if (isLoading || !pickView(user)) return undefined;
    let timer;
    const show = () => {
      const next = pickView(user);
      if (!next) return;
      const busy =
        document.querySelector('[role="dialog"]') ||
        /^(input|textarea|select)$/i.test(document.activeElement?.tagName || '') ||
        QUIET.some((path) => window.location.pathname.startsWith(path));
      if (busy) {
        timer = setTimeout(show, 4000);
        return;
      }
      setView(next);
      setOpen(true);
    };
    const events = ['scroll', 'pointerdown', 'keydown'];
    const start = () => {
      events.forEach((name) => window.removeEventListener(name, start));
      timer = setTimeout(show, DELAY);
    };
    events.forEach((name) => window.addEventListener(name, start, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, start));
    };
  }, [isLoading, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    localStorage.setItem('tg_popup_dismissed', 'true');
    if (view === 'moved') localStorage.setItem('tg_blocked_popup_dismissed', 'true');
    setOpen(false);
  };

  const { title, text, stay } = VIEWS[view];

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      text={text}
      width="sm:max-w-[480px]"
      footer={
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <a
            href={CHANNEL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              localStorage.setItem('tg_popup_joined', 'true');
              close();
            }}
            className="brand-gradient flex min-h-[56px] items-center justify-center gap-2.5 rounded-[20px] px-6 text-[17px] font-semibold text-white sm:order-2"
          >
            <Send size={19} />
            Відкрити канал
          </a>
          <button
            type="button"
            onClick={close}
            className="press min-h-[52px] rounded-[20px] bg-[#EEF6F3] px-6 text-base font-semibold transition hover:bg-[#D5F6E9] sm:order-1"
          >
            {stay}
          </button>
        </div>
      }
    >
      <div
        aria-hidden="true"
        className="relative isolate h-[190px] overflow-hidden rounded-[26px] bg-[linear-gradient(180deg,#8FD6F5,#CDEFFA_60%,#FFF0D3)]"
      >
        <img src={cloud} alt="" className="absolute -left-8 bottom-1 -z-10 w-[170px] opacity-95" />
        <img src={cloud} alt="" className="absolute -right-10 top-3 -z-10 w-[150px] opacity-90" />
        <img
          src={plane}
          alt=""
          width="144"
          height="144"
          className="tg-plane absolute left-[5%] top-9 h-[112px] w-[112px] sm:left-[7%] sm:top-6 sm:h-[136px] sm:w-[136px]"
        />
        <div className="absolute bottom-6 right-[6%] w-[176px] rounded-[20px] rounded-bl-md bg-white p-3.5 text-[15px] leading-snug shadow-[0_18px_34px_-18px_rgba(6,60,90,0.6)]">
          <span className="block font-semibold">Склад, Brno</span>
          <span className="block font-semibold text-emerald-700">185 Kč за годину</span>
          <span className="block text-[#48655C]">є житло</span>
        </div>
      </div>
      <ul className="mt-4 grid gap-1">
        {POINTS.map(({ icon: Icon, text: point }) => (
          <li key={point} className="flex items-center gap-3 py-1 text-base font-medium">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[#E0F3FD] text-[#0B6FA4]">
              <Icon size={19} strokeWidth={1.9} />
            </span>
            {point}
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export default TelegramPopup;
