import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Trash2 } from 'lucide-react';
import { Avatar } from '../AccountMenu';
import { SectionTitle, card } from '../detail/parts';
import { field } from '../detail/ApplyModal';
import { useToast } from '../ToastContainer';
import { shortDate } from '../../utils/dateUtils';
import { plural } from '../../utils/plural';
import { mainButton, softButton } from './ProfileText';

const SHOWN = 5;
const WORDS = ['', 'Погано', 'Так собі', 'Нормально', 'Добре', 'Чудово'];

function Stars({ value, size = 17 }) {
  return (
    <span role="img" aria-label={`Оцінка ${value} з 5`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} color="#EF9F27" fill={n <= Math.round(value) ? '#FFC93C' : 'none'} />
      ))}
    </span>
  );
}

function ReviewForm({ onAdd }) {
  const { showToast } = useToast();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const shown = hover || rating;

  const submit = async (event) => {
    event.preventDefault();
    if (!rating) return setError('Поставте оцінку');
    if (!text.trim()) return setError('Напишіть кілька слів');
    setError('');
    setBusy(true);
    try {
      await onAdd(rating, text.trim());
      showToast('Дякуємо за відгук', 'success', 2500);
    } catch (problem) {
      console.error('Review error:', problem);
      setError('Не вдалося надіслати. Спробуйте ще раз');
      setBusy(false);
    }
    return undefined;
  };

  return (
    <form onSubmit={submit} noValidate className="mb-4 grid gap-3 rounded-[22px] bg-[#FFF8E1] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-[17px] font-semibold">Як вам ця людина?</span>
        <div className="-ml-1.5 flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} з 5, ${WORDS[n]}`}
              aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="press grid h-11 w-10 place-items-center transition hover:scale-125"
            >
              <Star size={27} color="#EF9F27" fill={n <= shown ? '#FFC93C' : 'none'} />
            </button>
          ))}
        </div>
        <span className="text-[15px] text-[#6B4100]">{WORDS[shown]}</span>
      </div>
      <textarea
        rows={3}
        maxLength={1000}
        aria-label="Відгук"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Що сподобалось або що було не так"
        className={`${field} resize-y !bg-white py-3.5 leading-relaxed`}
      />
      {error && (
        <p role="alert" className="text-[15px] font-medium text-[#B4233B]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${mainButton} justify-self-start`}>
        {busy ? 'Надсилаємо' : 'Залишити відгук'}
      </button>
    </form>
  );
}

function ProfileReviews({ reviews, isOwn, user, onAdd, onDelete, className = '' }) {
  const { showToast } = useToast();
  const [all, setAll] = useState(false);
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const canWrite = user && !isOwn && !reviews.some((review) => review.reviewer_id === user.id);

  const remove = async (id) => {
    try {
      await onDelete(id);
      showToast('Відгук видалено', 'success', 2500);
    } catch (error) {
      console.error('Review delete error:', error);
      showToast('Не вдалося видалити. Спробуйте ще раз', 'error', 3500);
    }
  };

  return (
    <section className={`${card} ${className}`}>
      <SectionTitle>Відгуки</SectionTitle>
      {average > 0 && (
        <div className="-mt-1 mb-4 flex items-center gap-3">
          <span className="text-[40px] font-bold leading-none tracking-[-0.03em]">
            {average.toFixed(1).replace('.', ',')}
          </span>
          <span className="text-[15px] text-[#48655C]">
            <Stars value={average} />
            {reviews.length} {plural(reviews.length, 'відгук', 'відгуки', 'відгуків')}
          </span>
        </div>
      )}
      {canWrite && <ReviewForm onAdd={onAdd} />}
      {reviews.length > 0 ? (
        <ul className="grid gap-2.5">
          {(all ? reviews : reviews.slice(0, SHOWN)).map((review) => {
            const name = review.reviewer?.name || 'Користувач';
            return (
              <li key={review.id} className="rounded-[22px] bg-[#F2FAF7] p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={name} src={review.reviewer?.avatar_url} className="h-12 w-12 text-base" />
                  <div className="min-w-0 flex-1 leading-snug">
                    <Link
                      to={`/profile/${review.reviewer_id}`}
                      className="link-line block w-fit max-w-full truncate text-base font-semibold"
                    >
                      {name}
                    </Link>
                    <span className="flex items-center gap-2 text-sm text-[#48655C]">
                      <Stars value={review.rating} size={15} />
                      {shortDate(review.created_at)}
                    </span>
                  </div>
                  {user?.id === review.reviewer_id && (
                    <button
                      type="button"
                      onClick={() => remove(review.id)}
                      aria-label="Видалити мій відгук"
                      className="press grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#48655C] transition hover:bg-[#FFF1F3] hover:text-[#B4233B]"
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed">
                  {review.text}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        !canWrite && (
          <p className="text-[17px] leading-relaxed text-[#48655C]">
            {isOwn
              ? 'Поки порожньо. Попросіть людей, з якими працювали, написати кілька слів.'
              : 'Поки порожньо.'}
          </p>
        )
      )}
      {reviews.length > SHOWN && !all && (
        <button type="button" onClick={() => setAll(true)} className={`${softButton} mt-3 w-full`}>
          Показати ще {reviews.length - SHOWN}
        </button>
      )}
    </section>
  );
}

export default ProfileReviews;
