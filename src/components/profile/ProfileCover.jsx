import { CalendarDays, Camera, Clock, Crown, Settings, Share2 } from 'lucide-react';
import cityAvif from '../../img/hero/prague-1600.avif';
import cityWebp from '../../img/hero/prague-1600.webp';
import { Avatar } from '../AccountMenu';
import VerifiedBadge from '../VerifiedBadge';
import { CoverButton } from '../detail/parts';

function lastSeen({ is_online: online, last_seen: seen }) {
  const date = seen ? new Date(seen) : null;
  if (!date) return null;
  const minutes = Math.floor((Date.now() - date) / 60000);
  if (online && minutes <= 2) return { text: 'Зараз на сайті', online: true };
  if (minutes < 60) return { text: `Заходив(ла) ${Math.max(1, minutes)} хв тому` };
  const time = date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) {
    return { text: `Заходив(ла) сьогодні о ${time}` };
  }
  return {
    text: `Заходив(ла) ${date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}`,
  };
}

// Обкладинка профілю: Прага з головної, знизу біла картка з людиною
function ProfileCover({ profile, isOwn, onPickPhoto, onShare, onSettings, children }) {
  const seen = isOwn ? null : lastSeen(profile);
  const joined = profile.joined_date
    ? new Date(profile.joined_date)
        .toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })
        .replace(/^\d+ | р\.$/g, '')
    : '';

  return (
    <section className="detail-cover relative isolate overflow-hidden rounded-[28px] shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:rounded-[32px]">
      <div className="absolute right-4 top-4 flex gap-2 sm:right-6 sm:top-6">
        {isOwn && (
          <CoverButton label="Налаштування профілю" onClick={onSettings}>
            <Settings size={20} strokeWidth={1.9} />
          </CoverButton>
        )}
        <CoverButton label="Поділитись профілем" onClick={onShare}>
          <Share2 size={20} strokeWidth={1.9} />
        </CoverButton>
      </div>

      <div aria-hidden="true" className="detail-cover__city mt-10 sm:mt-6">
        <picture>
          <source type="image/avif" srcSet={cityAvif} />
          <img src={cityWebp} alt="" />
        </picture>
      </div>

      <div className="detail-cover__water relative px-2.5 pb-2.5 sm:px-3 sm:pb-3">
        <div className="relative -mt-3 rounded-[20px] bg-white p-4 text-ink sm:rounded-[22px] sm:p-6">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <div className="relative -mt-16 shrink-0 sm:-mt-[92px]">
              <Avatar
                name={profile.name}
                src={profile.avatar_url}
                className="h-[104px] w-[104px] border-[5px] border-white text-[34px] shadow-[0_16px_34px_-16px_rgba(4,50,45,0.7)] sm:h-[136px] sm:w-[136px] sm:text-[44px]"
              />
              {isOwn && (
                <button
                  type="button"
                  onClick={onPickPhoto}
                  aria-label="Змінити фото"
                  title="Змінити фото"
                  className="brand-gradient absolute bottom-0 right-0 grid h-11 w-11 place-items-center rounded-full border-[3px] border-white text-white transition hover:scale-110"
                  style={{ position: 'absolute' }}
                >
                  <Camera size={18} />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-[1_1_300px]">
              <h1 className="break-words text-[clamp(26px,3.6vw,36px)] font-bold leading-[1.12] tracking-[-0.025em] [word-spacing:0.06em]">
                {profile.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-[#48655C]">
                <span
                  className={`rounded-full px-3 py-1.5 font-semibold ${
                    profile.role === 'employer'
                      ? 'bg-[#DDF7EC] text-emerald-800'
                      : 'bg-[#DDF3FE] text-[#075985]'
                  }`}
                >
                  {profile.role === 'employer' ? 'Роботодавець' : 'Шукає роботу'}
                </span>
                {profile.isAdmin && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0C2] px-3 py-1.5 font-semibold text-[#6B4100]">
                    <Crown size={15} />
                    Команда Robota-CZ
                  </span>
                )}
                {profile.role === 'employer' && profile.is_verified_employer && <VerifiedBadge />}
                {joined && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={16} />
                    На сайті з {joined}
                  </span>
                )}
                {seen && (
                  <span
                    className={`inline-flex items-center gap-1.5 ${seen.online ? 'font-semibold text-emerald-700' : ''}`}
                  >
                    {seen.online ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    ) : (
                      <Clock size={16} />
                    )}
                    {seen.text}
                  </span>
                )}
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProfileCover;
