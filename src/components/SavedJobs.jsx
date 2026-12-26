import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownUp, ChevronDown, Search, Undo2, X } from 'lucide-react';
import { useJobs } from './contexts/JobsContext';
import { useResumes } from './contexts/ResumesContext';
import { useSavedJobs } from './contexts/SavedJobsContext';
import Icon3D from './Icon3D';
import JobCard from './JobCard';
import PickMenu from './PickMenu';
import ResumeCard from './ResumeCard';
import { Segmented } from './post/fields';
import { mainButton, softButton } from './profile/ProfileText';
import { plural } from '../utils/plural';
import { salaryRank } from '../utils/salary';
import heartBig from '../img/icons/heart-big.webp';

const SORTS = [
  { id: 'saved', label: 'Щойно додані', short: 'щойно додані' },
  { id: 'new', label: 'Нові', short: 'нові' },
  { id: 'pay', label: 'Більша зарплата', short: 'дорожчі' },
];

// Резюме зберігаються в той самий список, що й вакансії
const isResume = (item) => Array.isArray(item.skills);

const matches = (item, query) =>
  [item.title, item.company, item.name, item.city, item.salary, ...(item.tags || []), ...(item.skills || [])]
    .filter(Boolean)
    .some((value) => String(value?.label ?? value).toLowerCase().includes(query));

function Empty({ onOpen }) {
  return (
    <div className="grid justify-items-center px-4 py-10 text-center sm:py-16">
      <img src={heartBig} alt="" width="180" height="180" className="saved-heart h-[150px] w-[150px] sm:h-[180px] sm:w-[180px]" />
      <h2 className="mt-7 text-[26px] font-bold leading-tight tracking-[-0.02em]">Тут поки порожньо</h2>
      <p className="mb-6 mt-2 max-w-[400px] text-[17px] leading-relaxed text-[#48655C]">
        Натисніть на сердечко в оголошенні, і воно з&apos;явиться тут.
      </p>
      <button type="button" onClick={onOpen} className={mainButton}>
        Дивитись вакансії
      </button>
    </div>
  );
}

function SavedJobs({ onNavigate }) {
  const calm = useReducedMotion();
  const { savedJobs, addToSaved, removeFromSaved } = useSavedJobs();
  const { jobs, isLoading: jobsLoading, error: jobsError } = useJobs();
  const { resumes, isLoading: resumesLoading, error: resumesError } = useResumes();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('saved');
  const [kind, setKind] = useState('job');
  const [undo, setUndo] = useState(null);
  const [known, setKnown] = useState(savedJobs);

  // Щойно прибране оголошення можна повернути
  if (known !== savedJobs) {
    const gone = known.filter((item) => !savedJobs.some(({ id }) => id === item.id));
    setKnown(savedJobs);
    if (gone.length === 1) setUndo(gone[0]);
    else if (undo && savedJobs.some(({ id }) => id === undo.id)) setUndo(null);
  }

  // Беремо свіжі дані з сайту. Якщо оголошення вже видалили, показуємо збережену копію
  const items = useMemo(() => {
    const fresh = new Map([...jobs, ...resumes].map((item) => [item.id, item]));
    return savedJobs
      .map((item) => {
        const ready = isResume(item)
          ? !resumesLoading && !resumesError
          : !jobsLoading && !jobsError && jobs.length > 0;
        const live = fresh.get(item.id);
        return { ...(live || item), resume: isResume(item), closed: ready && !live };
      })
      .reverse();
  }, [savedJobs, jobs, resumes, jobsLoading, resumesLoading, jobsError, resumesError]);

  const resumeCount = items.filter((item) => item.resume).length;
  const both = resumeCount > 0 && resumeCount < items.length;
  const query = search.trim().toLowerCase();
  const shown = items
    .filter((item) => !both || item.resume === (kind === 'resume'))
    .filter((item) => !query || matches(item, query));
  if (sort === 'new') shown.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (sort === 'pay') shown.sort((a, b) => salaryRank(b.salary) - salaryRank(a.salary));
  const closed = items.filter((item) => item.closed);
  const total = items.length;

  return (
    <main className="mx-auto min-h-[80vh] w-full max-w-[1232px] px-4 pb-14 pt-12 text-ink sm:px-6 sm:pt-14">
      <header className="account-head relative flex items-center justify-between gap-4 overflow-hidden rounded-[28px] p-6 sm:rounded-[32px] sm:p-9">
        <div className="min-w-0">
          <h1 className="text-[clamp(32px,5vw,48px)] font-bold leading-[1.08] tracking-[-0.03em]">Обране</h1>
          <p className="mt-2 text-[17px] leading-snug text-[#1E4A3E]">
            {total
              ? `${total} ${plural(total, 'оголошення', 'оголошення', 'оголошень')}, ${total === 1 ? 'яке вам сподобалось' : 'які вам сподобались'}`
              : 'Оголошення, які вам сподобались'}
          </p>
        </div>
        {total > 0 && (
          <img
            src={heartBig}
            alt=""
            width="130"
            height="130"
            className="saved-heart h-[84px] w-[84px] shrink-0 sm:h-[130px] sm:w-[130px]"
          />
        )}
      </header>

      {total === 0 ? (
        <Empty onOpen={() => onNavigate('home', 'vacancies')} />
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {both && (
              <Segmented
                label="Що показати"
                options={[
                  { id: 'job', label: `Вакансії ${total - resumeCount}` },
                  { id: 'resume', label: `Резюме ${resumeCount}` },
                ]}
                value={kind}
                onChange={setKind}
              />
            )}
            <div className="relative min-w-0 flex-[1_1_240px]">
              <Search size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-emerald-700" />
              <input
                type="text"
                aria-label="Пошук в обраному"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Посада, місто або компанія"
                className="h-[54px] w-full rounded-full border-2 border-transparent bg-white pl-[50px] pr-14 text-base font-medium shadow-[0_10px_30px_-18px_rgba(4,90,72,0.5)] outline-none transition placeholder:font-normal placeholder:text-[#5F7A72] focus:border-[#34D399]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Очистити пошук"
                  className="close-btn absolute right-1.5 top-[5px] grid h-11 w-11 place-items-center rounded-full"
                >
                  <X size={18} />
                </button>
              )}
            </div>
            <PickMenu
              title="Спочатку показати"
              icon={ArrowDownUp}
              options={SORTS}
              value={[sort]}
              onPick={setSort}
              width={270}
              align="end"
              className="press flex h-[54px] items-center gap-2 rounded-full bg-white px-5 text-base shadow-[0_10px_30px_-18px_rgba(4,90,72,0.5)] transition hover:-translate-y-0.5"
            >
              {(open) => (
                <>
                  <span className="text-[#48655C]">Спочатку</span>
                  <span className="font-semibold text-emerald-700">
                    {SORTS.find(({ id }) => id === sort).short}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-emerald-700 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
                  />
                </>
              )}
            </PickMenu>
          </div>

          {closed.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-[#FFF0C2] py-2.5 pl-5 pr-2.5">
              <p className="text-base leading-snug">
                {closed.length} {plural(closed.length, 'оголошення', 'оголошення', 'оголошень')} уже
                прибрали з сайту
              </p>
              <button
                type="button"
                onClick={() => removeFromSaved(closed.map(({ id }) => id))}
                className={`${softButton} !bg-white`}
              >
                Прибрати й звідси
              </button>
            </div>
          )}

          {shown.length === 0 && (
            <div className="grid justify-items-center gap-4 py-16 text-center">
              <p className="text-xl font-semibold">Нічого не знайшли за «{search}»</p>
              <button type="button" onClick={() => setSearch('')} className={softButton}>
                Очистити пошук
              </button>
            </div>
          )}

          <div className="mt-5 grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map(({ resume, closed: isClosed, ...item }) => (
                <motion.div
                  key={item.id}
                  layout={!calm}
                  initial={{ opacity: 0, scale: calm ? 1 : 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: calm ? 1 : 0.86, pointerEvents: 'none', transition: { duration: 0.2 } }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  className="flex min-w-0"
                >
                  <div className={`flex min-w-0 flex-1 ${isClosed ? 'opacity-60 grayscale' : ''}`}>
                    {resume ? <ResumeCard resume={item} /> : <JobCard job={item} />}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      <AnimatePresence>
        {undo && (
          <motion.div
            key={undo.id}
            role="status"
            initial={{ opacity: 0, y: calm ? 0 : 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: calm ? 0 : 20 }}
            onAnimationComplete={() => {
              setTimeout(() => setUndo((current) => (current?.id === undo.id ? null : current)), 6000);
            }}
            className="deep-panel fixed left-4 right-[84px] bottom-[calc(98px+env(safe-area-inset-bottom))] z-[940] mx-auto flex max-w-[460px] items-center gap-3 rounded-full py-2 pl-3 pr-2 text-white shadow-[0_24px_50px_-18px_rgba(2,44,36,0.8)] sm:inset-x-4 lg:bottom-8"
          >
            <Icon3D name="heart" className="h-9 w-9 shrink-0 max-sm:hidden" />
            <span className="min-w-0 flex-1 truncate text-[15px] max-sm:pl-3">Прибрано<span className="max-sm:hidden">: {undo.title}</span></span>
            <button
              type="button"
              onClick={() => addToSaved(undo)}
              className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#FFD75E] px-4 text-[15px] font-semibold text-ink transition hover:bg-[#FFE08A]"
            >
              <Undo2 size={17} />
              Повернути
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default SavedJobs;
