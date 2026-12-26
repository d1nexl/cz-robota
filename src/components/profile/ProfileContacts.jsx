import { useState } from 'react';
import { ChevronRight, Eye, EyeOff, Mail, MapPin, Phone } from 'lucide-react';
import { SectionTitle, card } from '../detail/parts';
import { useToast } from '../ToastContainer';

const FIELDS = [
  { id: 'phone', show: 'showPhone', label: 'Телефон', icon: Phone, href: (v) => `tel:${v.replace(/[^\d+]/g, '')}` },
  { id: 'email', show: 'showEmail', label: 'Email', icon: Mail, href: (v) => `mailto:${v}` },
  { id: 'location', show: 'showLocation', label: 'Місто', icon: MapPin },
];

function Contact({ icon: Icon, label, value, children }) {
  return (
    <>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-emerald-700">
        <Icon size={20} strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-sm text-[#48655C]">{label}</span>
        <span className="block break-words text-base font-semibold">{value}</span>
      </span>
      {children}
    </>
  );
}

const row = 'flex min-w-0 items-center gap-3 rounded-[20px] bg-[#F2FAF7] p-2.5 pr-3';

// Свої контакти людина відкриває чи ховає прямо тут, чужі бачить лише відкриті
function ProfileContacts({ profile, isOwn, isGuest, save, onSettings, className = '' }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async ({ show, label }) => {
    const visible = !profile.privacy[show];
    setBusy(true);
    try {
      await save({ privacy_settings: { ...profile.privacy, [show]: visible } });
      showToast(`${label}: ${visible ? 'тепер видно всім' : 'приховано'}`, 'success', 2500);
    } catch (error) {
      console.error('Privacy save error:', error);
      showToast('Не вдалося зберегти. Спробуйте ще раз', 'error', 3500);
    } finally {
      setBusy(false);
    }
  };

  const open = FIELDS.filter(({ id, show }) => profile[id]?.trim() && profile.privacy[show]);

  return (
    <section className={`${card} ${className}`}>
      <SectionTitle>Контакти</SectionTitle>
      <div className="grid gap-2">
        {isOwn
          ? FIELDS.map((item) => {
              const value = profile[item.id]?.trim();
              const visible = profile.privacy[item.show];
              return value ? (
                <div key={item.id} className={row}>
                  <Contact
                    {...item}
                    label={`${item.label}, ${visible ? 'видно всім' : 'приховано'}`}
                    value={value}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={visible}
                      aria-label={`${item.label}: показувати всім`}
                      title={visible ? 'Сховати' : 'Показати всім'}
                      onClick={() => toggle(item)}
                      className={`press grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:scale-110 disabled:opacity-60 ${
                        visible ? 'bg-emerald-700 text-white' : 'bg-white text-[#48655C]'
                      }`}
                    >
                      {visible ? <Eye size={19} /> : <EyeOff size={19} />}
                    </button>
                  </Contact>
                </div>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={onSettings}
                  className={`${row} press group w-full text-left transition hover:bg-[#DDF7EC]`}
                >
                  <Contact {...item} value="Додати">
                    <ChevronRight size={20} className="shrink-0 text-emerald-700 transition-transform group-hover:translate-x-1" />
                  </Contact>
                </button>
              );
            })
          : open.map((item) =>
              item.href ? (
                <a
                  key={item.id}
                  href={item.href(profile[item.id])}
                  className={`${row} press group transition hover:bg-[#DDF7EC]`}
                >
                  <Contact {...item} value={profile[item.id]}>
                    <ChevronRight size={20} className="shrink-0 text-emerald-700 transition-transform group-hover:translate-x-1" />
                  </Contact>
                </a>
              ) : (
                <div key={item.id} className={row}>
                  <Contact {...item} value={profile[item.id]} />
                </div>
              ),
            )}
      </div>
      {!isOwn && (isGuest || !open.length) && (
        <p className="text-base leading-relaxed text-[#48655C]">
          {isGuest
            ? 'Увійдіть, щоб побачити контакти.'
            : 'Тут контактів немає. Дивіться їх в оголошеннях цієї людини.'}
        </p>
      )}
    </section>
  );
}

export default ProfileContacts;
