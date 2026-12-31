import { LockKeyhole, Phone, Send } from 'lucide-react';
import { phoneOf } from './contactTypes';

// На телефоні контакти далеко внизу, тому головні дії завжди під пальцем
function ActionBar({ contacts, unlocked, onLogin, onApply, onContacts, onContact }) {
  if (!contacts?.length) return null;
  const phone = unlocked ? phoneOf(contacts) : null;
  const main =
    'brand-gradient flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-[20px] px-4 text-[17px] max-[379px]:gap-1.5 max-[379px]:px-2 max-[379px]:text-[15px] font-semibold text-white';
  const second =
    'press flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-[20px] bg-[#D5F6E9] px-4 text-[17px] max-[379px]:gap-1.5 max-[379px]:px-2 max-[379px]:text-[15px] font-semibold text-emerald-800';

  return (
    <div className="sticky bottom-0 z-20 -mx-3 mt-4 flex gap-2.5 rounded-t-[26px] bg-white px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-[0_-16px_36px_-18px_rgba(4,60,50,0.5)] sm:-mx-6 sm:px-6 lg:hidden">
      {!unlocked ? (
        <button type="button" onClick={onLogin} className={main}>
          <LockKeyhole size={19} />
          Показати контакти
        </button>
      ) : (
        <>
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
              onClick={() => onContact?.('phone')}
              className={onApply ? second : main}
            >
              <Phone size={19} />
              Подзвонити
            </a>
          ) : (
            <button type="button" onClick={onContacts} className={onApply ? second : main}>
              Контакти
            </button>
          )}
          {onApply && (
            <button type="button" onClick={onApply} className={main}>
              <Send size={18} />
              Відгукнутись
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default ActionBar;
