import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import CardMeta from '../CardMeta';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { SectionTitle, card } from '../detail/parts';
import { useToast } from '../ToastContainer';
import { industryLook } from '../../utils/industryLook';
import { gigPay, salaryParts } from '../../utils/salary';
import { useDetailLink } from '../../utils/useDetailLink';
import { mainButton, softButton } from './ProfileText';

const SHOWN = 5;
const LOOK = {
  resume: { icon: 'cv', tone: 'bg-[#DDF3FE]', kind: 'Резюме' },
  gig: { icon: 'gig', tone: 'bg-[#FFE7D6]', kind: 'Фушка' },
};

function Post({ post, onDelete }) {
  const { state } = useDetailLink('');
  const { icon, tone, kind } = LOOK[post.type] || { ...industryLook(post.industry), kind: 'Вакансія' };
  const { amount, period } = post.type === 'gig' ? gigPay(post) : salaryParts(post.salary);

  return (
    <li className="post-row group relative flex min-w-0 items-center gap-3.5 rounded-[22px] bg-[#F2FAF7] p-3 transition duration-300 hover:bg-[#E3F8EF]">
      <span className={`grid h-[60px] w-[60px] shrink-0 place-items-center rounded-[18px] ${tone}`}>
        <Icon3D name={icon} className="h-[54px] w-[54px]" />
      </span>
      <div className="min-w-0 flex-1 leading-snug">
        <h3 className="line-clamp-2 break-words text-[17px] font-semibold">
          <Link
            to={`/${post.type}/${post.id}`}
            state={state}
            className="after:absolute after:inset-0 after:rounded-[22px] after:content-['']"
          >
            {post.title}
          </Link>
        </h3>
        <p className="mt-0.5 break-words text-[15px]">
          <span className="font-semibold text-emerald-700">{amount || 'За домовленістю'}</span>{' '}
          <span className="text-[#48655C]">{period}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-[#48655C]">
          <span>{[kind, post.city].filter(Boolean).join(', ')}</span>
          <CardMeta date={post.created_at} views={post.type === 'resume' ? undefined : post.views || 0} />
        </div>
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(post)}
          aria-label={`Видалити «${post.title}»`}
          title="Видалити"
          className="press relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-[#48655C] transition hover:scale-110 hover:bg-[#FFF1F3] hover:text-[#B4233B]"
        >
          <Trash2 size={18} />
        </button>
      )}
    </li>
  );
}

function ProfilePosts({ posts, isOwn, onAdd, onDelete, className = '' }) {
  const { showToast } = useToast();
  const [all, setAll] = useState(false);
  const [asked, setAsked] = useState(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await onDelete(asked);
      setAsking(false);
      showToast('Оголошення видалено', 'success', 2500);
    } catch (error) {
      console.error('Post delete error:', error);
      showToast('Не вдалося видалити. Спробуйте ще раз', 'error', 3500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${card} ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle>Оголошення{posts.length > 0 && ` (${posts.length})`}</SectionTitle>
        {isOwn && posts.length > 0 && (
          <button type="button" onClick={onAdd} className={`${softButton} -mt-2`}>
            <Plus size={17} strokeWidth={2.3} />
            Додати
          </button>
        )}
      </div>

      {posts.length > 0 ? (
        <ul className="grid gap-2.5">
          {(all ? posts : posts.slice(0, SHOWN)).map((post) => (
            <Post
              key={`${post.type}-${post.id}`}
              post={post}
              onDelete={
                isOwn &&
                ((item) => {
                  setAsked(item);
                  setAsking(true);
                })
              }
            />
          ))}
        </ul>
      ) : isOwn ? (
        <div className="flex flex-wrap items-center gap-5 rounded-[22px] bg-[#F2FAF7] p-5">
          <Icon3D name="cv" className="h-20 w-20 shrink-0" />
          <div className="min-w-0 flex-[1_1_220px]">
            <p className="mb-3.5 text-[17px] leading-snug">
              Дайте вакансію, фушку або резюме. Це займе кілька хвилин.
            </p>
            <button type="button" onClick={onAdd} className={mainButton}>
              <Plus size={19} />
              Дати оголошення
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[17px] text-[#48655C]">Зараз оголошень немає.</p>
      )}

      {posts.length > SHOWN && !all && (
        <button type="button" onClick={() => setAll(true)} className={`${softButton} mt-3 w-full`}>
          Показати ще {posts.length - SHOWN}
        </button>
      )}

      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        icon={Trash2}
        tone="bg-[#FFE4E9] text-[#B4233B]"
        title="Видалити оголошення?"
        width="sm:max-w-[460px]"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAsking(false)}
              className={`${softButton} !min-h-[54px] !rounded-[18px]`}
            >
              Залишити
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="press min-h-[54px] rounded-[18px] bg-[#C22F49] px-4 text-base font-semibold text-white transition hover:bg-[#A8233C] disabled:opacity-60"
            >
              {busy ? 'Видаляємо' : 'Видалити'}
            </button>
          </div>
        }
      >
        <p className="text-[17px] leading-relaxed">
          «{asked?.title}» зникне з сайту. Повернути його не вийде.
        </p>
      </Modal>
    </section>
  );
}

export default ProfilePosts;
