import { Link } from 'react-router-dom';
import { Briefcase, Clock, Crown, GraduationCap, Heart, Languages } from 'lucide-react';
import CardFooter from './CardFooter';
import { useSavedJobs } from './contexts/SavedJobsContext';
import { useToast } from './ToastContainer';
import { salaryParts } from '../utils/salary';
import { useDetailLink } from '../utils/useDetailLink';
import { avatarTone, experienceLabel, languageLabel } from '../utils/resumeLook';

const pill =
  'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-[7px] text-sm font-medium leading-none';

function ResumeCard({ resume }) {
  const to = `/resume/${resume.id}`;
  const { state, open } = useDetailLink(to);
  const { isSaved, toggleSaved } = useSavedJobs();
  const { showToast } = useToast();
  const saved = isSaved(resume.id);

  const skills = resume.skills || [];
  const hiddenSkills = skills.slice(4);
  const { amount, period } = salaryParts(resume.salary);

  const facts = [
    { icon: Briefcase, label: experienceLabel(resume.experience) },
    { icon: Languages, label: languageLabel(resume.language) },
    { icon: GraduationCap, label: resume.education },
    { icon: Clock, label: resume.schedule || 'Гнучкий графік' },
  ].filter((fact) => fact.label);

  const handleCardClick = (e) => {
    if (e.target.closest('[data-card-action="true"]') || e.target.closest('a')) return;
    open();
  };

  const handleToggleSaved = (e) => {
    e.stopPropagation();
    toggleSaved(resume);
    // На сторінці «Обране» є своя плашка з кнопкою «Повернути»
    if (saved && window.location.pathname === '/saved') return;
    if (saved) showToast(`"${resume.title}" видалено з обраного`, 'info', 5000);
    else showToast(`"${resume.title}" додано в обране`, 'heart', 5000);
  };

  return (
    <article
      onClick={handleCardClick}
      className={`lift-card relative flex w-full min-w-0 cursor-pointer flex-col gap-3.5 rounded-[28px] p-5 text-ink sm:p-[22px] ${
        resume.isVip ? 'lift-card--vip bg-[#FFF8E1] ring-2 ring-[#FFD75E]' : 'bg-white'
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`card-tile grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full text-[22px] font-bold ${avatarTone(resume.name)}`}
        >
          {resume.name?.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div className="min-w-0 flex-1 text-[15px] leading-snug">
          <div className="truncate font-semibold">{resume.name || 'Кандидат'}</div>
          <div className="truncate text-[#48655C]">{resume.city || 'Чехія'}</div>
        </div>
        <button
          type="button"
          data-card-action="true"
          onClick={handleToggleSaved}
          aria-pressed={saved}
          aria-label={saved ? 'Видалити з обраного' : 'Додати в обране'}
          className={`heart-btn -mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-[#FCE4EC] hover:text-rose-600 ${
            saved ? 'text-rose-600' : 'text-[#48655C]'
          }`}
        >
          <Heart size={22} strokeWidth={1.9} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {resume.isVip && (
        <div>
          <span className={`${pill} bg-[#FFD75E] font-semibold`}>
            <Crown size={15} />
            Преміум
          </span>
        </div>
      )}

      <h3 className="line-clamp-3 break-words text-[19px] font-semibold leading-[1.3]">
        <Link to={to} state={state} className="card-title text-inherit no-underline">
          {resume.title}
        </Link>
      </h3>

      {amount && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] text-[#48655C]">хоче</span>
          <span className="text-[25px] font-bold leading-tight tracking-[-0.015em] text-emerald-700 [word-spacing:0.08em]">
            {amount}
          </span>
          <span className="text-[15px] text-[#48655C]">{period}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {facts.map(({ icon: Icon, label }) => (
          <span key={label} className={`${pill} bg-[#DDF7EC]`}>
            <Icon size={16} className="shrink-0" />
            <span className="truncate leading-tight">{label}</span>
          </span>
        ))}
        {skills.slice(0, 4).map((skill) => (
          <span key={skill} className={`${pill} bg-[#EEF4F2]`}>
            <span className="truncate leading-tight">{skill}</span>
          </span>
        ))}
        {hiddenSkills.length > 0 && (
          <span
            className={`${pill} bg-[#EEF4F2] text-[#48655C]`}
            title={hiddenSkills.join(', ')}
          >
            +{hiddenSkills.length}
          </span>
        )}
      </div>

      <CardFooter
        date={resume.created_at || resume.date}
        contacts={resume.contacts}
        to={to}
        linkState={state}
        title={resume.title}
        whose="кандидата"
      />
    </article>
  );
}

export default ResumeCard;
