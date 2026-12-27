import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Pencil } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import ContactCard from './detail/ContactCard';
import RichText from './detail/RichText';
import { SectionTitle, card } from './detail/parts';
import { useDetailLink } from '../utils/useDetailLink';
import JobCard from './JobCard';
import { Page, PageEmpty, PageError, PageSkeleton } from './page/parts';
import { blank, buildJob, jobGaps } from './post/model';
import { mainButton, softButton } from './profile/ProfileText';
import { ADD_JOB_PATH } from '../data/addJob';
import { saveJobDraft } from '../utils/jobDraft';
import { openOffer } from '../utils/jobOffer';

function Published({ id }) {
  const { open } = useDetailLink(`/job/${id}`);
  const navigate = useNavigate();
  return (
    <PageEmpty
      image="ok"
      title="Ця вакансія вже опублікована"
      text="Змінити її або подивитись, хто відгукнувся, можна у своєму акаунті."
      action={id ? 'Переглянути вакансію' : 'Мої вакансії'}
      onAction={() => (id ? open() : navigate('/my-jobs'))}
    />
  );
}

// Вакансія, яку ми заповнили за людину з її тексту. Лишається перевірити й опублікувати.
// onFill відкриває звичайне вікно публікації
function OfferPage({ onFill }) {
  const { code } = useParams();
  const { user, setIsRegisterOpen } = useAuth();
  const navigate = useNavigate();
  const [offer, setOffer] = useState(undefined);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setOffer(await openOffer(code));
    } catch (error) {
      console.error('Open offer error:', error);
      setFailed(true);
    }
  }, [code]);

  // Щойно вакансію опублікували, кнопка «Опублікувати» тут більше не потрібна
  useEffect(() => {
    load();
    window.addEventListener('refresh-jobs', load);
    return () => window.removeEventListener('refresh-jobs', load);
  }, [load]);

  if (failed || !offer?.form) {
    return (
      <main className="mx-auto min-h-[80vh] w-full max-w-[1232px] px-4 pb-14 pt-12 text-ink sm:px-6 sm:pt-14">
        {failed && <PageError onRetry={load} />}
        {!failed && offer === undefined && <PageSkeleton count={2} />}
        {!failed && offer === null && (
          <PageEmpty
            image="alert"
            title="Посилання вже не діє"
            text="Вставте текст вакансії самі: форма заповниться за хвилину."
            action="Дати вакансію"
            onAction={() => navigate(ADD_JOB_PATH)}
          />
        )}
        {!failed && offer?.published && <Published id={offer.job_id} />}
      </main>
    );
  }

  const form = { ...blank('job'), ...offer.form };
  const job = buildJob(form);
  const gaps = jobGaps(form);
  const found = { ...offer.form, offer: code };

  const publish = () => {
    // Усе заповнено, бракує лише акаунта. Після входу вікно саме відкриється на кнопці «Опублікувати»
    if (!user && !gaps.length) {
      saveJobDraft({ ...form, offer: code });
      setIsRegisterOpen('job');
      return;
    }
    onFill({ ...found, ready: true });
  };

  return (
    <Page title="Ваша вакансія готова" text="Перевірте її й опублікуйте. Це безкоштовно." image="work-big">
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <aside className="grid gap-4 rounded-[28px] bg-[#DDF7EC] p-5 sm:p-7 lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
          {gaps.length > 0 ? (
            <div>
              <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em]">Лишилось дописати</h2>
              <ul className="mt-2.5 grid gap-1.5 text-[17px] leading-snug text-[#1E4A3E]">
                {gaps.map((gap) => (
                  <li key={gap} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-[0.5em] h-2 w-2 shrink-0 rounded-full bg-[#34D399]" />
                    {gap}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em]">Усе вже заповнено</h2>
          )}
          <div className="grid gap-2.5">
            <button type="button" onClick={publish} className={`${mainButton} press w-full`}>
              {gaps.length ? 'Дописати й опублікувати' : 'Опублікувати'}
              {gaps.length ? <ArrowRight size={19} /> : <Check size={20} strokeWidth={2.4} />}
            </button>
            <button type="button" onClick={() => onFill(found)} className={`${softButton} !min-h-[52px] w-full !bg-white !text-base`}>
              <Pencil size={18} />
              Змінити вакансію
            </button>
          </div>
          {!user && (
            <p className="text-base leading-snug text-[#1E4A3E]">
              Перед публікацією попросимо увійти. У вашому акаунті буде видно, хто відгукнувся.
            </p>
          )}
        </aside>

        <div className="grid min-w-0 gap-4 lg:col-start-1 lg:row-start-1">
          <section aria-label="Так побачать у списку" className="detail-cover min-w-0 overflow-hidden rounded-[28px] p-4 sm:p-5">
            <p className="mb-3 px-1 text-base font-semibold">Так побачать у списку</p>
            <div inert="" aria-hidden="true" className="pointer-events-none select-none">
              <JobCard
                job={{ ...job, id: 'preview', created_at: new Date().toISOString(), views: 0, title: job.title || 'Назва вакансії' }}
              />
            </div>
          </section>
          {job.description && (
            <section className={card}>
              <SectionTitle>Опис</SectionTitle>
              <RichText text={job.description} />
            </section>
          )}
          {job.contacts.length > 0 && <ContactCard contacts={job.contacts} unlocked />}
        </div>
      </div>
    </Page>
  );
}

export default OfferPage;
