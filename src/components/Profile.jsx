import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';
import Icon3D from './Icon3D';
import ShareModal from './ShareModal';
import ProfileContacts from './profile/ProfileContacts';
import ProfileCover from './profile/ProfileCover';
import ProfilePosts from './profile/ProfilePosts';
import ProfileProgress from './profile/ProfileProgress';
import ProfileReviews from './profile/ProfileReviews';
import { AboutCard, SkillsCard, mainButton } from './profile/ProfileText';
import { useProfile } from './profile/useProfile';
import { squareImage } from '../utils/squareImage';
import { plural } from '../utils/plural';

const page = 'mx-auto w-full max-w-[1232px] px-4 pb-14 pt-12 text-ink sm:px-6 sm:pt-14';

function Message({ title, text, action, onAction }) {
  return (
    <main className={`${page} grid min-h-[70vh] place-items-center`}>
      <div className="grid max-w-[440px] justify-items-center text-center">
        <Icon3D name="people" className="h-28 w-28" />
        <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.02em]">{title}</h1>
        <p className="mb-6 mt-2 text-[17px] leading-relaxed text-[#48655C]">{text}</p>
        <button type="button" onClick={onAction} className={mainButton}>
          {action}
        </button>
      </div>
    </main>
  );
}

function Loading() {
  return (
    <main className={page} aria-busy="true" aria-label="Завантаження профілю">
      <div className="skeleton h-[330px] rounded-[32px]" />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="skeleton h-[260px] rounded-[28px]" />
        <div className="skeleton h-[260px] rounded-[28px]" />
      </div>
    </main>
  );
}

function ProfileContent({ data, isOwn, user, onAddPostClick, onSettingsClick }) {
  const { profile, reviews, posts, save, addReview, deleteReview, deletePost } = data;
  const { showToast } = useToast();
  const [shareOpen, setShareOpen] = useState(false);
  const [editBio, setEditBio] = useState(false);
  const [editSkills, setEditSkills] = useState(false);
  const fileRef = useRef(null);

  const pickPhoto = () => fileRef.current?.click();

  const changePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Можна додати тільки зображення', 'error', 3000);
      return;
    }
    try {
      const avatar = await squareImage(file);
      await save({ avatar_url: avatar });
      window.dispatchEvent(new CustomEvent('avatar-changed', { detail: avatar }));
      showToast('Фото оновлено', 'success', 2000);
    } catch (error) {
      console.error('Avatar error:', error);
      showToast('Не вдалося зберегти фото. Спробуйте інше', 'error', 3500);
    }
  };

  const steps = [
    { label: 'Фото', done: profile.avatar_url, onClick: pickPhoto },
    { label: 'Про себе', done: profile.bio?.trim(), onClick: () => setEditBio(true) },
    { label: 'Телефон', done: profile.phone?.trim(), onClick: onSettingsClick },
    { label: 'Місто', done: profile.location?.trim(), onClick: onSettingsClick },
    { label: 'Навички', done: profile.skills.length, onClick: () => setEditSkills(true) },
  ];

  const rating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const numbers = [
    { value: posts.length, label: plural(posts.length, 'оголошення', 'оголошення', 'оголошень') },
    { value: rating && rating.toFixed(1).replace('.', ','), label: 'оцінка' },
    { value: reviews.length, label: plural(reviews.length, 'відгук', 'відгуки', 'відгуків') },
  ].filter(({ value }) => value);

  // На телефоні картки йдуть одним стовпчиком у зручнішому порядку, тому order-*
  const column = 'max-lg:contents lg:grid lg:content-start lg:gap-5';

  return (
    <main className={page}>
      <ProfileCover
        profile={profile}
        isOwn={isOwn}
        onPickPhoto={pickPhoto}
        onShare={() => setShareOpen(true)}
        onSettings={onSettingsClick}
      >
        {numbers.length > 0 && (
          <dl className="flex flex-wrap gap-x-7 gap-y-2">
            {numbers.map(({ value, label }) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-[15px] text-[#48655C]">{label}</dt>
                <dd className="text-[28px] font-bold leading-none tracking-[-0.02em] text-emerald-700">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </ProfileCover>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={changePhoto} />

      <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5">
        <div className={column}>
          {isOwn && <ProfileProgress steps={steps} className="order-1" />}
          <AboutCard
            profile={profile}
            isOwn={isOwn}
            editing={editBio}
            setEditing={setEditBio}
            save={save}
            className="order-2"
          />
          <ProfilePosts
            posts={posts}
            isOwn={isOwn}
            onAdd={onAddPostClick}
            onDelete={deletePost}
            className="order-4"
          />
          <ProfileReviews
            reviews={reviews}
            isOwn={isOwn}
            user={user}
            onAdd={addReview}
            onDelete={deleteReview}
            className="order-6"
          />
        </div>
        <div className={column}>
          <ProfileContacts
            profile={profile}
            isOwn={isOwn}
            isGuest={!user}
            save={save}
            onSettings={onSettingsClick}
            className="order-3"
          />
          <SkillsCard
            profile={profile}
            isOwn={isOwn}
            editing={editSkills}
            setEditing={setEditSkills}
            save={save}
            className="order-5"
          />
        </div>
      </div>

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={`${profile.name} на Robota-CZ`}
        modalTitle="Поділитись профілем"
        url={`${window.location.origin}/profile/${profile.id}`}
      />
    </main>
  );
}

function Profile({ onNavigate, onAddPostClick, onSettingsClick, refreshKey }) {
  const { userId } = useParams();
  const { user } = useAuth();
  const id = userId || user?.id;
  const data = useProfile(id, user, refreshKey);

  if (data.status === 'loading') return <Loading />;
  if (data.status === 'error') {
    return (
      <Message
        title="Профіль не завантажився"
        text="Перевірте інтернет і спробуйте ще раз."
        action="Оновити сторінку"
        onAction={() => window.location.reload()}
      />
    );
  }
  if (data.status === 'missing') {
    return (
      <Message
        title="Такого профілю немає"
        text="Можливо, його видалили або в адресі помилка."
        action="До вакансій"
        onAction={() => onNavigate('home', 'vacancies')}
      />
    );
  }
  return (
    <ProfileContent
      key={data.profile.id}
      data={data}
      isOwn={user?.id === data.profile.id}
      user={user}
      onAddPostClick={onAddPostClick}
      onSettingsClick={onSettingsClick}
    />
  );
}

export default Profile;
