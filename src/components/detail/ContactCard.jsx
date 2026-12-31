import { useState } from 'react';
import { Check, Copy, LockKeyhole, Send } from 'lucide-react';
import { useToast } from '../ToastContainer';
import { contactType } from './contactTypes';
import { SectionTitle, card } from './parts';

function ContactRow({ contact, onContact }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const type = contactType(contact.type);
  const Icon = type.icon;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.value);
      onContact?.(contact.type);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Не вдалося скопіювати', 'error', 2500);
    }
  };

  return (
    <div className="flex min-w-0 items-center rounded-[20px] bg-[#F2FAF7] transition-colors hover:bg-[#DDF7EC]">
      <button
        type="button"
        onClick={() => {
          if (type.link) window.open(type.link(contact.value), '_blank');
          onContact?.(contact.type);
          showToast(`Зв'язок через ${type.label}`, 'info', 2000);
        }}
        className="press group flex min-h-[64px] min-w-0 flex-1 items-center gap-3 rounded-[20px] py-2 pl-2.5 text-left"
      >
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${type.tone}`}
        >
          <Icon size={20} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-sm text-[#48655C]">{type.label}</span>
          <span className="mt-0.5 block truncate max-[359px]:whitespace-normal max-[359px]:text-[16px] text-[17px] font-semibold text-ink">
            {contact.value}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? 'Скопійовано' : `Скопіювати: ${type.label}`}
        className={`mx-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-white ${
          copied ? 'text-emerald-600' : 'text-[#5F7A72]'
        }`}
      >
        {copied ? <Check size={19} strokeWidth={2.6} /> : <Copy size={18} />}
      </button>
    </div>
  );
}

// Контакти автора: гостю показуємо, які саме є, а номери відкриваються після входу.
// onContact(type): людина натиснула або скопіювала контакт
function ContactCard({ id, contacts, unlocked, onLogin, lockedText, onApply, onContact, channelText }) {
  const list = contacts || [];

  return (
    <section id={id} className={card}>
      <SectionTitle>Контакти</SectionTitle>

      {list.length === 0 ? (
        <p className="text-base text-[#48655C]">Автор не додав контактів.</p>
      ) : unlocked ? (
        <div className="grid gap-2">
          {list.map((contact, i) => (
            <ContactRow key={i} contact={contact} onContact={onContact} />
          ))}
        </div>
      ) : (
        <>
          <ul className="grid gap-2">
            {list.slice(0, 3).map((contact, i) => {
              const type = contactType(contact.type);
              const Icon = type.icon;
              return (
                <li
                  key={i}
                  className="flex min-h-[64px] items-center gap-3 rounded-[20px] bg-[#F2FAF7] px-2.5"
                >
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] ${type.tone}`}>
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-sm text-[#48655C]">{type.label}</span>
                    <span aria-hidden="true" className="mt-0.5 block truncate max-[359px]:whitespace-normal max-[359px]:text-[16px] text-[17px] font-semibold tracking-wide text-[#7C988F]">
                      {type.masked}
                    </span>
                  </span>
                  <LockKeyhole size={18} className="mr-1.5 shrink-0 text-[#7C988F]" />
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={onLogin}
            className="brand-gradient mt-4 min-h-[54px] w-full rounded-[20px] px-4 text-[17px] font-semibold text-white transition"
          >
            Увійти й побачити
          </button>
          <p className="mt-3 text-balance text-center text-[15px] leading-snug text-[#48655C]">{lockedText}</p>
        </>
      )}

      {unlocked && onApply && list.length > 0 && (
        <button
          type="button"
          onClick={onApply}
          className="brand-gradient mt-3 flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[20px] px-4 text-[17px] font-semibold text-white transition"
        >
          <Send size={19} />
          Відгукнутись
        </button>
      )}

      {unlocked && channelText && (
        <a
          href="https://t.me/robotaczcz2"
          target="_blank"
          rel="noopener noreferrer"
          className="press mt-2 flex min-h-12 items-center justify-center gap-2 rounded-[20px] text-[15px] font-semibold text-[#0B6FA4] transition hover:bg-[#E4F4FD]"
        >
          <Send size={17} />
          {channelText}
        </a>
      )}
    </section>
  );
}

export default ContactCard;
