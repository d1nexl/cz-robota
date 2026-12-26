import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Copy, Hash, PhoneCall, Send, ShieldCheck, ShieldOff, Trash2, UserRoundCheck, UserRoundX } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { shortDate } from '../../utils/dateUtils';
import { Avatar } from '../AccountMenu';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { contactType } from '../detail/contactTypes';
import { mainButton } from '../profile/ProfileText';
import { useAdmin } from './shared';

// Рядок, який копіюється натисканням. link: ще й подзвонити чи написати
function CopyRow({ icon: Icon, tone, label, value, link, linkLabel, linkIcon: LinkIcon }) {
  const { fail } = useAdmin();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch (error) {
      fail(error, 'Не вдалося скопіювати. Виділіть текст і скопіюйте вручну');
    }
  };

  return (
    <li className={`flex min-w-0 items-stretch gap-1.5 rounded-[20px] p-1.5 transition-colors ${copied ? 'bg-[#DDF7EC]' : 'bg-[#F2FAF7]'}`}>
      <button
        type="button"
        onClick={copy}
        aria-label={`Скопіювати: ${label} ${value}`}
        className="press group flex min-w-0 flex-1 items-center gap-3 rounded-[15px] p-1.5 text-left transition-colors hover:bg-[#DDF7EC]"
      >
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[13px] ${tone}`}>
          <Icon size={19} />
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block text-sm text-[#48655C]" role="status">
            {copied ? 'Скопійовано' : label}
          </span>
          <span className="block select-text text-[15px] font-semibold [overflow-wrap:anywhere]">{value}</span>
        </span>
        {copied ? (
          <Check size={19} className="mr-1 shrink-0 text-emerald-700" />
        ) : (
          <Copy size={18} className="mr-1 shrink-0 text-[#5F7A72] transition-colors group-hover:text-emerald-800" />
        )}
      </button>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="press grid min-h-11 shrink-0 place-items-center rounded-[15px] bg-white px-3.5 text-[15px] font-semibold text-emerald-800 transition-colors hover:bg-[#DDF7EC]"
        >
          <LinkIcon size={19} className="sm:hidden" />
          <span className="max-sm:sr-only">{linkLabel}</span>
        </a>
      )}
    </li>
  );
}

function Action({ icon: Icon, label, text, danger = false, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`press group flex w-full min-w-0 items-center gap-3.5 rounded-[20px] p-3 text-left transition-colors disabled:opacity-60 ${
        danger ? 'bg-[#FFF1F3] text-[#A81F36] hover:bg-[#FFE1E6]' : 'bg-[#EAF7F1] hover:bg-[#D5F6E9]'
      }`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white ${danger ? '' : 'text-emerald-700'}`}>
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-base font-bold">{label}</span>
        <span className={`block text-[15px] ${danger ? '' : 'text-[#48655C]'}`}>{text}</span>
      </span>
      <ChevronRight size={19} className="shrink-0 opacity-60 transition-transform group-hover:translate-x-1" />
    </button>
  );
}

async function fetchFacts(id) {
  const posts = await Promise.all(
    ['jobs', 'resumes', 'gigs'].map((table) =>
      supabase.from(table).select('id', { count: 'exact', head: true }).eq('user_id', id),
    ),
  );
  const seen = await supabase.from('profiles').select('last_seen').eq('id', id).maybeSingle();
  const failure = [...posts, seen].find(({ error }) => error)?.error;
  if (failure) throw failure;
  return { posts: posts.reduce((sum, { count }) => sum + (count || 0), 0), seen: seen.data?.last_seen };
}

function PersonWindow({ open, person, role, badges, busy, isMe, onClose, onVerify, onAdmin, onDelete }) {
  const [facts, setFacts] = useState({});
  const id = person?.id;

  useEffect(() => {
    if (!open || !id) return undefined;
    let live = true;
    setFacts({});
    fetchFacts(id)
      .then((data) => live && setFacts({ ready: true, ...data }))
      .catch((error) => {
        console.error('Person facts error:', error);
        if (live) setFacts({ ready: true, failed: true });
      });
    return () => {
      live = false;
    };
  }, [open, id]);

  if (!person) return null;
  const { phone, email } = person;
  const phoneLook = contactType('phone');
  const emailLook = contactType('email');
  const stats = [
    ['work', 'Оголошень', facts.failed ? '?' : facts.posts],
    ['star', 'Реєстрація', person.joined_date ? shortDate(person.joined_date) : '?'],
    ['clock', 'Останній візит', facts.failed ? '?' : facts.seen ? shortDate(facts.seen) : 'Невідомо'],
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      cover
      width="sm:max-w-[560px]"
      image={
        <Avatar
          name={person.name}
          src={person.avatar_url}
          className="h-[68px] w-[68px] border-4 border-white text-2xl shadow-[0_14px_26px_-16px_rgba(4,50,45,0.8)] sm:h-20 sm:w-20"
        />
      }
      title={person.name}
      text={[role || 'Роль ще не вибрано', person.location].filter(Boolean).join(', ')}
      footer={
        <Link to={`/profile/${id}`} className={`${mainButton} !min-h-[56px] w-full !rounded-[20px]`}>
          Відкрити профіль
        </Link>
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap gap-2 empty:hidden">{badges}</div>

        <dl className="grid grid-cols-3 gap-2 max-[429px]:grid-cols-1">
          {stats.map(([icon, label, value]) => (
            <div key={label} className="flex min-w-0 flex-col items-start rounded-[20px] bg-[#F2FAF7] p-3 max-[429px]:flex-row max-[429px]:items-center max-[429px]:gap-3 max-[429px]:px-3 max-[429px]:py-2">
              <Icon3D name={icon} className="h-9 w-9" />
              <dt className="mt-1.5 text-sm text-[#48655C] max-[429px]:mt-0 max-[429px]:flex-1 max-[429px]:text-[15px]">{label}</dt>
              <dd className="text-[17px] font-bold leading-tight [overflow-wrap:anywhere]">
                {value === undefined ? <span className="skeleton block h-5 w-10 rounded-md" /> : value}
              </dd>
            </div>
          ))}
        </dl>

        <ul className="grid gap-2">
          <CopyRow key={id} icon={Hash} tone="bg-[#FFF1CC] text-[#6B4100]" label="ID користувача" value={id} />
          {email && (
            <CopyRow key={email} icon={emailLook.icon} tone={emailLook.tone} label="Пошта" value={email} link={emailLook.link(email)} linkLabel="Написати" linkIcon={Send} />
          )}
          {phone && (
            <CopyRow key={phone} icon={phoneLook.icon} tone={phoneLook.tone} label="Телефон" value={phone} link={phoneLook.link(phone)} linkLabel="Подзвонити" linkIcon={PhoneCall} />
          )}
        </ul>

        <div className="grid gap-2">
          <Action
            icon={person.verified ? UserRoundX : UserRoundCheck}
            label={person.verified ? 'Зняти перевірку' : 'Позначити перевіреним'}
            text={person.verified ? 'Зникне бейдж перевіреного роботодавця' : 'Люди побачать бейдж перевіреного роботодавця'}
            disabled={busy}
            onClick={onVerify}
          />
          {!isMe && (
            <Action
              icon={person.admin ? ShieldOff : ShieldCheck}
              label={person.admin ? 'Забрати права адміна' : 'Зробити адміном'}
              text={person.admin ? 'Адмін-панель більше не відкриється' : 'Доступ до цієї панелі й контактів усіх людей'}
              onClick={() => onAdmin(!person.admin)}
            />
          )}
          {!isMe && !person.admin && (
            <Action icon={Trash2} danger label="Видалити акаунт" text="Разом з усіма оголошеннями, назавжди" onClick={onDelete} />
          )}
        </div>
        {(isMe || person.admin) && (
          <p className="px-1 text-[15px] leading-snug text-[#48655C]">
            {isMe
              ? 'Це ваш акаунт. Забрати у вас права чи видалити вас може лише інший адмін.'
              : 'Щоб видалити цей акаунт, спершу заберіть права адміна.'}
          </p>
        )}
      </div>
    </Modal>
  );
}

export default PersonWindow;
