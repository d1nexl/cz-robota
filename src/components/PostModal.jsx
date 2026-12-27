import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  FileUser,
  LogIn,
  Megaphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import Modal from './Modal';
import JobCard from './JobCard';
import GigCard from './GigCard';
import ResumeCard from './ResumeCard';
import { useAuth } from './contexts/AuthContext';
import { useGigs } from './contexts/GigsContext';
import { useJobs } from './contexts/JobsContext';
import { useResumes } from './contexts/ResumesContext';
import { supabase } from '../lib/supabase';
import { useDetailLink } from '../utils/useDetailLink';
import { clearJobDraft, readJobDraft, saveJobDraft } from '../utils/jobDraft';
import { finishOffer } from '../utils/jobOffer';
import AdText from './post/AdText';
import { checkJob } from './post/check';
import { blank, buildGig, buildJob, buildResume, isDirty, jobStep, validate } from './post/model';
import { STEPS } from './post/steps';
import helmetAvif from '../img/post/helmet.avif';
import helmetWebp from '../img/post/helmet.webp';
import cvAvif from '../img/post/cv.avif';
import cvWebp from '../img/post/cv.webp';
import gigAvif from '../img/post/gig.avif';
import gigWebp from '../img/post/gig.webp';

const KINDS = [
  {
    id: 'job',
    title: 'Шукаю працівника',
    text: 'Вакансія на постійну роботу',
    form: 'Нова вакансія',
    done: 'Вакансію опубліковано',
    icon: BriefcaseBusiness,
    image: [helmetAvif, helmetWebp],
    tone: 'bg-[#CFF5E7]',
    iconTone: 'bg-[#CFF7EC] text-[#065F4F]',
  },
  {
    id: 'resume',
    title: 'Шукаю роботу',
    text: 'Резюме, щоб вас знайшли',
    form: 'Нове резюме',
    done: 'Резюме опубліковано',
    icon: FileUser,
    image: [cvAvif, cvWebp],
    tone: 'bg-[#D5EBFC]',
    iconTone: 'bg-[#DDF3FE] text-[#075985]',
  },
  {
    id: 'gig',
    title: 'Є фушка',
    text: 'Підробіток на день чи кілька',
    form: 'Нова фушка',
    done: 'Фушку опубліковано',
    icon: Zap,
    image: [gigAvif, gigWebp],
    tone: 'bg-[#FFE8C7]',
    iconTone: 'bg-[#FFE7D6] text-[#9A3412]',
  },
];

function Picture({ image: [avif, webp], className }) {
  return (
    <picture>
      <source type="image/avif" srcSet={avif} />
      <img src={webp} alt="" className={className} />
    </picture>
  );
}

function KindList({ onPick, hasDraft }) {
  return (
    <div className="grid gap-3 pt-2 sm:grid-cols-3 sm:gap-4">
      {KINDS.map((kind) => (
        <button
          key={kind.id}
          type="button"
          onClick={() => onPick(kind.id)}
          className={`lift-card post-kind relative flex items-center gap-4 rounded-[28px] p-4 text-left max-[379px]:gap-3 max-[379px]:p-3 text-ink sm:flex-col sm:items-stretch sm:gap-5 sm:p-5 ${kind.tone}`}
        >
          <span className="grid h-[84px] w-[92px] shrink-0 max-[379px]:h-16 max-[379px]:w-16 place-items-center sm:h-[170px] sm:w-full">
            <Picture image={kind.image} className="max-h-[84px] w-auto max-[379px]:max-h-16 max-w-full sm:max-h-[162px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[19px] font-bold max-[379px]:text-[17px] leading-tight tracking-[-0.02em] sm:text-[21px]">
              {kind.title}
            </span>
            <span className="mt-1.5 block text-[15px] leading-snug text-[#28503F] sm:pr-14">
              {hasDraft(kind.id) ? 'Продовжити, що почали' : kind.text}
            </span>
          </span>
          <span className="arrow-btn grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-emerald-800 sm:!absolute sm:bottom-5 sm:right-5">
            <ChevronRight size={20} strokeWidth={2.2} />
          </span>
        </button>
      ))}
    </div>
  );
}

function Progress({ steps, current, onGo }) {
  return (
    <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
      {steps.map(([name], index) => {
        const passed = index < current;
        return (
          <li key={name}>
            <button
              type="button"
              disabled={!passed}
              onClick={() => onGo(index)}
              aria-current={index === current ? 'step' : undefined}
              aria-label={`Крок ${index + 1}: ${name}`}
              className="group block w-full py-2 text-left"
            >
              <span className="block h-2 overflow-hidden rounded-full bg-[#DCEEE7]">
                <span
                  className={`brand-gradient block h-full origin-left rounded-full transition-transform duration-500 ease-out ${
                    index <= current ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </span>
              <span
                className={`mt-2 hidden items-center gap-1.5 text-[15px] leading-tight sm:flex ${
                  index === current ? 'font-semibold text-ink' : 'text-[#48655C]'
                } ${passed ? 'group-hover:text-emerald-700' : ''}`}
              >
                {passed && <Check size={16} strokeWidth={2.8} className="text-emerald-700" />}
                {name}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const EMPTY_TITLE = { job: 'Назва вакансії', resume: 'Бажана робота', gig: 'Назва фушки' };

// Та сама картка, що й на сайті, лише без натискань
function Preview({ type, form, user }) {
  const shared = { id: 'preview', created_at: new Date().toISOString(), views: 0 };
  const titled = (data) => ({ ...data, ...shared, title: data.title || EMPTY_TITLE[type] });
  return (
    <div className="detail-cover overflow-hidden rounded-[28px] p-4">
      <p className="mb-3 px-1 text-base font-semibold">Так побачать у списку</p>
      <div inert="" aria-hidden="true" className="pointer-events-none select-none">
        {type === 'job' && <JobCard job={titled(buildJob(form))} />}
        {type === 'resume' && <ResumeCard resume={titled(buildResume(form))} />}
        {type === 'gig' && <GigCard gig={titled(buildGig(form, user))} />}
      </div>
    </div>
  );
}

function Done({ kind, id, onClose }) {
  const { open } = useDetailLink(`/${kind.id}/${id}`);
  const calm = useReducedMotion();
  return (
    <div className="flex flex-col items-center px-2 pb-4 text-center">
      <motion.div
        initial={calm ? false : { scale: 0.5, rotate: -14, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13 }}
        className={`post-kind grid h-[210px] w-[210px] place-items-center rounded-full ${kind.tone}`}
      >
        <Picture image={kind.image} className="max-h-[150px] w-auto max-w-[160px]" />
      </motion.div>
      <p className="mt-6 max-w-[34ch] text-[17px] leading-normal text-[#48655C]">
        Оголошення вже на сайті. Його можна відкрити й надіслати друзям або в групу.
      </p>
      <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="press order-2 min-h-[56px] rounded-[20px] bg-[#EEF6F3] px-5 text-[17px] font-semibold transition hover:bg-[#D5F6E9] sm:order-1"
        >
          Закрити
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            open();
          }}
          className="brand-gradient order-1 min-h-[56px] rounded-[20px] px-5 text-[17px] font-semibold text-white sm:order-2"
        >
          Переглянути
        </button>
      </div>
    </div>
  );
}

async function uploadJobImage(file, userId) {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const name = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const bucket = supabase.storage.from('job-images');
  const { error } = await bucket.upload(name, file, { cacheControl: '3600', upsert: false });
  if (error) throw error;
  return bucket.getPublicUrl(name).data?.publicUrl || null;
}

const failure = ({ message = '' }) => {
  if (message.includes('duplicate')) return 'Таке оголошення вже є на сайті';
  if (message.includes('daily limit')) return 'За добу можна додати обмежену кількість оголошень. Решту додайте завтра';
  if (message.includes('permission')) return 'Цей акаунт не може додавати оголошення';
  if (/network|fetch/i.test(message)) return "Немає зв'язку з сайтом. Перевірте інтернет і спробуйте ще раз";
  return `Не вдалося опублікувати: ${message || 'спробуйте ще раз'}`;
};

function Note({ children }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] bg-[#E3F8EF] px-4 py-3.5 text-base leading-snug text-[#1E4A3E]">
      <Sparkles size={20} aria-hidden="true" className="shrink-0 text-emerald-700" />
      {children}
    </div>
  );
}

// Зауваження ШІ перед публікацією. Вирішує людина: виправити чи лишити як є
function Noted({ list, onFix, disabled }) {
  return (
    <section role="alert" className="rounded-[26px] bg-[#FFF1D6] p-4 text-[#5B3A00] sm:p-5">
      <h3 className="flex items-center gap-2.5 text-[19px] font-bold leading-tight tracking-[-0.02em]">
        <Sparkles size={21} aria-hidden="true" className="shrink-0" />
        Перевірте перед публікацією
      </h3>
      <ul className="mt-3 grid gap-2.5">
        {list.map(({ kind, step, text }) => (
          <li key={kind} className="flex flex-col gap-3 rounded-[18px] bg-white p-3.5 sm:flex-row sm:items-center">
            <span className="min-w-0 flex-1 text-base leading-snug">{text}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onFix(step)}
              className="press min-h-11 shrink-0 rounded-[14px] bg-[#FFE2A8] px-5 text-base font-semibold transition hover:bg-[#FFD684]"
            >
              Виправити
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[15px] leading-snug">Якщо все правильно, натисніть «Опублікувати так».</p>
    </section>
  );
}

// Лише те, що ШІ справді знайшов: порожнє не затирає введеного людиною
const foundOnly = (form) =>
  Object.fromEntries(
    Object.entries(form).filter(([key, value]) =>
      key === 'contacts' ? value.some((contact) => contact.value) : value !== '' && value !== null,
    ),
  );

const brandButton =
  'brand-gradient flex min-h-[56px] items-center justify-center gap-2.5 rounded-[20px] px-7 text-[17px] font-semibold text-white transition disabled:opacity-60';

// Вікно «Дати оголошення»: вибір типу, чотири кроки форми, готово.
// Введене лишається, якщо вікно випадково закрили.
// Вакансію можна заповнити без акаунта: його просимо перед самою публікацією.
// prefill: поля вакансії, які ШІ заповнив на сторінці для роботодавців або адмін у «Готовій вакансії».
// В останньої є ще offer (код посилання) і ready: одразу до того, чого бракує, або до публікації
function PostModal({ open, prefill, onClose, onPublished }) {
  const { user, markEmployer, setIsLoginOpen, setIsRegisterOpen } = useAuth();
  const { addJob } = useJobs();
  const { addResume } = useResumes();
  const { addGig } = useGigs();
  const calm = useReducedMotion();
  const bodyRef = useRef(null);

  const [type, setType] = useState(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [drafts, setDrafts] = useState({});
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [published, setPublished] = useState(null);
  // ШІ вже заповнив форму
  const [filled, setFilled] = useState(false);
  const [another, setAnother] = useState(false);
  // Готова вакансія: заповнені кроки пропускаємо
  const [quick, setQuick] = useState(false);
  // Повернулись після реєстрації: { photo: чи загубилось фото }
  const [resumed, setResumed] = useState(null);
  // Що ШІ помітив перед публікацією: { of: перевірена вакансія, list: зауваження }
  const [notes, setNotes] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const owner = useRef(user?.id);

  const name = user?.name || '';
  const kind = KINDS.find((item) => item.id === type);
  const steps = type ? STEPS[type] : [];
  const form = type ? drafts[type] || blank(type, name) : null;
  const last = step === steps.length - 1;
  const noted = type === 'job' && last && notes?.of === JSON.stringify(buildJob(form)) ? notes.list : [];

  const start = (next) => {
    setType(next);
    setStep(0);
    setDirection(1);
    setErrors({});
    setSendError('');
    setQuick(false);
  };

  const fillJob = (found) => {
    setDrafts((current) => {
      const job = current.job || blank('job');
      // Другий текст це вже інша вакансія, тож від першої лишаємо тільки фото
      const base = filled ? { ...blank('job'), imageFile: job.imageFile, imagePreview: job.imagePreview } : job;
      return { ...current, job: { ...base, ...foundOnly(found) } };
    });
    setErrors({});
    setFilled(true);
    setAnother(false);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  // Чернетка належить тому, хто її писав. Хто заповнив без акаунта, забирає її в новий
  useEffect(() => {
    const before = owner.current;
    owner.current = user?.id;
    if (!before || before === user?.id) return;
    setDrafts({});
    setType(null);
    setFilled(false);
    setResumed(null);
    clearJobDraft();
  }, [user?.id]);

  useEffect(() => {
    if (open !== 'gig' && open !== 'job') return;
    const waiting = open === 'job' && !prefill && readJobDraft();
    if (waiting) {
      const lost = waiting.photo && !drafts.job?.imageFile;
      setDrafts((current) => ({ ...current, job: current.job || { ...blank('job'), ...waiting.form } }));
      setType('job');
      setStep(STEPS.job.length - 1);
      setResumed({ photo: lost });
      return;
    }
    start(open);
    if (!prefill) return;
    const { ready, ...found } = prefill;
    fillJob(found);
    if (!ready) return;
    const whole = { ...blank('job'), ...foundOnly(found) };
    const first = jobStep(whole);
    setQuick(true);
    setStep(first);
    showErrors(validate('job', first, whole));
  }, [open, prefill]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [type, step]);

  // Показуємо перше поле, яке треба виправити
  const showErrors = (found) => {
    setErrors(found);
    setTimeout(() => {
      bodyRef.current
        ?.querySelector('[data-error]')
        ?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }, 60);
  };

  const set = (patch, ...clear) => {
    setDrafts((current) => ({
      ...current,
      [type]: { ...(current[type] || blank(type, name)), ...patch },
    }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of [...Object.keys(patch), ...clear]) delete next[key];
      return next;
    });
  };

  const goTo = (index) => {
    setDirection(index > step ? 1 : -1);
    setErrors({});
    setSendError('');
    setStep(index);
  };

  const publish = async () => {
    setIsSending(true);
    setSendError('');
    try {
      let created;
      if (type === 'job') {
        await markEmployer();
        const job = buildJob(form);
        if (form.imageFile) {
          try {
            job.image_url = await uploadJobImage(form.imageFile, user.id);
          } catch (error) {
            console.error('Image upload error:', error);
            setSendError('Фото не завантажилось. Приберіть його в кроці «Опис» або спробуйте ще раз');
            return;
          }
        }
        created = await addJob(job);
        if (form.offer && created?.id) await finishOffer(form.offer, created.id);
      } else if (type === 'resume') {
        created = await addResume(buildResume(form));
      } else {
        created = await addGig(buildGig(form, user));
      }
      if (form.imagePreview) URL.revokeObjectURL(form.imagePreview);
      setPublished({ kind, id: created?.id });
      setDrafts((current) => ({ ...current, [type]: undefined }));
      setType(null);
      setStep(0);
      if (type === 'job') {
        setFilled(false);
        setResumed(null);
        clearJobDraft();
      }
      onPublished(kind.id);
    } catch (error) {
      console.error('Error creating post:', error);
      setSendError(failure(error));
    } finally {
      setIsSending(false);
    }
  };

  const isBusy = isSending || isChecking;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isBusy) return;
    const found = validate(type, step, form);
    if (Object.keys(found).length) {
      showErrors(found);
      return;
    }
    if (!last) {
      goTo(quick ? Math.max(step + 1, jobStep(form)) : step + 1);
      return;
    }
    // Попередні кроки теж мають бути заповнені
    for (let index = 0; index < step; index += 1) {
      const missed = validate(type, index, form);
      if (Object.keys(missed).length) {
        goTo(index);
        showErrors(missed);
        return;
      }
    }
    if (!user) {
      saveJobDraft(form);
      onClose();
      setIsRegisterOpen('job');
      return;
    }
    if (type === 'job' && !noted.length) {
      setIsChecking(true);
      const job = buildJob(form);
      const list = await checkJob(form, job);
      setIsChecking(false);
      if (list.length) {
        setNotes({ of: JSON.stringify(job), list });
        bodyRef.current?.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
        return;
      }
    }
    publish();
  };

  const close = () => {
    if (isBusy) return;
    setPublished(null);
    setResumed(null);
    clearJobDraft();
    onClose();
  };

  if (!user && type && type !== 'job') {
    const leave = () => {
      setType(null);
      onClose();
    };
    const go = (openAuth) => () => {
      leave();
      openAuth(true);
    };
    return (
      <Modal
        open={Boolean(open)}
        onClose={leave}
        icon={Megaphone}
        title="Дати оголошення"
        text="Спершу увійдіть, щоб потім його змінити чи прибрати"
      >
        <div className="flex items-end justify-center gap-2 rounded-[28px] bg-[#E3F8EF] px-4 py-6">
          {KINDS.map(({ id, image }) => (
            <span key={id} className="post-kind min-w-0">
              <Picture image={image} className="max-h-[120px] w-auto max-w-full" />
            </span>
          ))}
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={go(setIsLoginOpen)} className={brandButton}>
            <LogIn size={20} />
            Увійти
          </button>
          <button
            type="button"
            onClick={go(setIsRegisterOpen)}
            className="press min-h-[56px] rounded-[20px] bg-[#EEF6F3] px-5 text-[17px] font-semibold transition hover:bg-[#D5F6E9]"
          >
            Створити акаунт
          </button>
        </div>
      </Modal>
    );
  }

  if (published) {
    return (
      <Modal
        open={Boolean(open)}
        onClose={close}
        icon={Check}
        title={published.kind.done}
        width="sm:max-w-[520px]"
      >
        <Done kind={published.kind} id={published.id} onClose={close} />
      </Modal>
    );
  }

  const Step = type ? steps[step][1] : null;
  const publishLabel =
    (isChecking && 'Перевіряємо') || (isSending && 'Публікуємо') || (noted.length ? 'Опублікувати так' : 'Опублікувати');

  return (
    <Modal
      open={Boolean(open)}
      onClose={close}
      bodyRef={bodyRef}
      icon={kind?.icon || Megaphone}
      tone={kind?.iconTone}
      title={kind?.form || 'Дати оголошення'}
      text={kind ? `Крок ${step + 1} з ${steps.length}: ${steps[step][0].toLowerCase()}` : 'Що саме публікуємо?'}
      width={type ? 'sm:max-w-[720px] lg:max-w-[1080px] sm:h-[880px]' : 'sm:max-w-[880px]'}
      above={type && <Progress steps={steps} current={step} onGo={goTo} />}
      footer={
        type && (
          <div className="grid gap-3">
            {sendError && (
              <p role="alert" className="rounded-[18px] bg-rose-50 px-4 py-3 text-[15px] font-medium text-[#B4233B]">
                {sendError}
              </p>
            )}
            <div className="flex gap-2.5 sm:justify-between">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => (step ? goTo(step - 1) : setType(null))}
                aria-label="Назад"
                className="back-btn press flex min-h-[56px] min-w-[56px] items-center justify-center gap-2.5 rounded-[20px] bg-[#EEF6F3] text-[17px] font-semibold transition hover:bg-[#D5F6E9] sm:px-6"
              >
                <ArrowLeft size={20} />
                <span className="hidden sm:inline">Назад</span>
              </button>
              <button
                type="submit"
                form="post-form"
                disabled={isBusy}
                className={`${brandButton} flex-1 sm:min-w-[250px] sm:flex-none`}
              >
                {last ? publishLabel : 'Далі'}
                {last ? <Check size={20} strokeWidth={2.4} /> : <ArrowRight size={20} />}
              </button>
            </div>
          </div>
        )
      }
    >
      {type ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <motion.form
            key={`${type}-${step}`}
            id="post-form"
            noValidate
            onSubmit={handleSubmit}
            initial={calm ? { opacity: 0 } : { opacity: 0, x: direction * 36 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
            className="grid min-w-0 gap-7"
          >
            {type === 'job' && step === 0 && (!filled || another) && (
              <section aria-label="Заповнити з тексту" className="rounded-[26px] bg-[#DDF7EC] p-4 sm:p-5">
                <h3 className="mb-3 flex items-center gap-2.5 text-[19px] font-bold leading-tight tracking-[-0.02em]">
                  <Sparkles size={21} aria-hidden="true" className="shrink-0 text-emerald-700" />
                  ШІ заповнить форму за вас
                </h3>
                <AdText onFill={fillJob} rows={4} />
              </section>
            )}
            {type === 'job' && filled && !resumed && !another && !noted.length && (
              <Note>
                <span className="min-w-0 flex-1">
                  {form.offer ? 'Вакансія вже заповнена. Перевірте, чи все правильно.' : 'Заповнив ШІ. Перевірте, чи все правильно.'}
                </span>
                {step === 0 && (
                  <button
                    type="button"
                    onClick={() => setAnother(true)}
                    className="min-h-11 font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
                  >
                    Вставити інший текст
                  </button>
                )}
              </Note>
            )}
            {type === 'job' && last && user && resumed && (
              <Note>
                <span className="min-w-0 flex-1">
                  Акаунт готовий. Лишилось натиснути «Опублікувати».
                  {resumed.photo && ' Фото додайте ще раз у кроці «Опис».'}
                </span>
              </Note>
            )}
            {noted.length > 0 && <Noted list={noted} onFix={goTo} disabled={isSending} />}
            <Step form={form} set={set} errors={errors} />
            {type === 'job' && last && !user && (
              <p className="text-base leading-snug text-[#48655C]">
                Далі попросимо створити безкоштовний акаунт: туди прийдуть відгуки людей.
              </p>
            )}
          </motion.form>
          {/* На телефоні картка з'являється в кінці, коли вже є що показати */}
          <aside className={`${last ? '' : 'hidden'} lg:sticky lg:top-0 lg:block`}>
            <Preview type={type} form={form} user={user} />
          </aside>
        </div>
      ) : (
        <KindList onPick={start} hasDraft={(id) => isDirty(drafts[id], id, name)} />
      )}
    </Modal>
  );
}

export default PostModal;
