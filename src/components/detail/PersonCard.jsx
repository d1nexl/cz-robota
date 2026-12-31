import { Link } from 'react-router-dom';
import { ChevronRight, Star } from 'lucide-react';
import RoleBadge from '../RoleBadge';
import { avatarTone } from '../../utils/resumeLook';
import { SectionTitle, card } from './parts';

const joined = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Новий на сайті';
  return `На сайті з ${date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' р.', '')}`;
};

// Хто розмістив оголошення
function PersonCard({ title, person, userId, fallbackName = 'Користувач' }) {
  const name = person?.name || fallbackName || 'Без імені';

  return (
    <section className={card}>
      <SectionTitle>{title}</SectionTitle>
      <Link to={`/profile/${person?.id || userId}`} className="group flex min-w-0 items-center gap-3.5">
        <span
          className={`grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full text-2xl font-bold transition-transform duration-300 group-hover:scale-105 ${avatarTone(name)}`}
        >
          {person?.avatar_url ? (
            <img src={person.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            name.trim().charAt(0).toUpperCase() || '?'
          )}
        </span>
        <span className="min-w-0 flex-1 text-[15px] leading-snug text-[#48655C]">
          <span className="block truncate text-lg font-semibold text-ink transition-colors group-hover:text-emerald-700">
            {name}
          </span>
          <span className="flex items-center gap-1.5">
            <Star
              size={15}
              fill={person?.rating > 0 ? '#EF9F27' : 'none'}
              color="#EF9F27"
              className="shrink-0"
            />
            {person?.rating > 0
              ? `${person.rating.toFixed(1)} (${person.reviews_count})`
              : 'Ще немає відгуків'}
          </span>
          <span className="block">{joined(person?.joined_date)}</span>
        </span>
        <ChevronRight
          size={22}
          className="shrink-0 text-emerald-700 transition-transform duration-300 group-hover:translate-x-1"
        />
      </Link>
      {person?.isVerifiedEmployer && <RoleBadge role="verified" className="mt-4" />}
    </section>
  );
}

export default PersonCard;
