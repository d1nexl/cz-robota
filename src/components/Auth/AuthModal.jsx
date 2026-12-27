import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import city from '../../utils/cityImages';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import Robot from '../Robot';
import SlideTabs from '../SlideTabs';
import { useToast } from '../ToastContainer';
import { useAuth } from '../contexts/AuthContext';
import { TextField } from '../post/fields';
import { mainButton } from '../profile/ProfileText';
import { MIN_PASSWORD, PasswordField } from './fields';
import { fixEmail, isEmail } from './emailTypos';

const TABS = [
  { id: 'login', label: 'Вхід', icon: 'lock' },
  { id: 'register', label: 'Реєстрація', icon: 'people' },
];

const TEXTS = {
  login: ['З поверненням', 'Увійдіть, і все ваше буде під рукою.'],
  register: ['Створіть акаунт', 'Безкоштовно, займе пів хвилини.'],
  forgot: ['Забули пароль?', 'Надішлемо лист із посиланням, щоб задати новий.'],
  sent: ['Перевірте пошту', 'Лист уже в дорозі.'],
};

// Роботодавець уже заповнив вакансію, лишився акаунт
const JOB_READY = ['Вакансія готова', 'Створіть безкоштовний акаунт, щоб її опублікувати.'];

const HELLO = {
  login: 'О, привіт! Радий бачити вас знову.',
  register: 'Привіт! Я Робік, допоможу знайти роботу в Чехії.',
  forgot: 'Буває. Зараз усе повернемо.',
  sent: 'Готово! Загляньте в пошту.',
};

const GAINS = [
  ['letter', 'Відгукуйтесь на вакансії в кілька натискань'],
  ['heart', 'Зберігайте те, що сподобалось'],
  ['work', 'Давайте оголошення й отримуйте відгуки'],
];

const SLOW = 'Забагато спроб. Зачекайте кілька хвилин і спробуйте ще раз.';

// Відповіді бази зрозумілими словами: [поле, текст]
function explain(message = '') {
  if (/invalid login/i.test(message)) {
    return ['password', 'Пошта або пароль не підходять. Якщо реєструвались через Google, увійдіть кнопкою вище.'];
  }
  if (/already (been )?registered/i.test(message)) return ['email', 'Ця пошта вже має акаунт.'];
  if (/not confirmed/i.test(message)) return ['email', 'Спершу підтвердіть пошту: відкрийте лист від нас.'];
  if (/rate limit|too many|only request this after/i.test(message)) return ['form', SLOW];
  if (/fetch|network|timeout/i.test(message)) return ['form', 'Немає зв’язку. Перевірте інтернет і спробуйте ще раз.'];
  if (/invalid.*email|email.*invalid/i.test(message)) return ['email', 'Перевірте адресу, має бути як name@email.cz'];
  if (/password/i.test(message)) return ['password', 'Такий пароль не підходить. Візьміть довший, з літерами й цифрами.'];
  return ['form', 'Щось пішло не так. Спробуйте ще раз.'];
}

function GoogleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

// Прага з головної, перед нею махає Робік
function Side({ mode, greet, jobReady }) {
  return (
    <div className="auth-side relative isolate hidden w-[390px] shrink-0 overflow-hidden lg:block">
      <picture>
        <source type="image/avif" srcSet={city.midAvif} />
        <img src={city.midWebp} alt="" className="auth-side__city" />
      </picture>
      <div className="relative p-8">
        <p
          key={mode}
          className="auth-hello w-fit max-w-[300px] rounded-[26px] rounded-bl-[8px] bg-white px-5 py-4 text-xl font-bold leading-snug tracking-[-0.02em] shadow-[0_18px_40px_-22px_rgba(4,70,58,0.8)]"
        >
          {jobReady ? 'Майже все! Вакансію я зберіг, вона вас чекає.' : HELLO[mode]}
        </p>
        {mode === 'register' && !jobReady && (
          <ul className="mt-4 grid gap-2">
            {GAINS.map(([icon, text]) => (
              <li key={icon} className="flex items-center gap-3 rounded-[20px] bg-white/80 p-2 pr-4 text-[15px] font-semibold leading-snug">
                <Icon3D name={icon} className="h-10 w-10 shrink-0" />
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Robot greet={greet} className="!absolute -bottom-7 left-1/2 h-[270px] w-[270px] -translate-x-1/2" />
    </div>
  );
}

function AuthModal() {
  const { isLoginOpen, isRegisterOpen, setIsLoginOpen, setIsRegisterOpen, login, register, isAuthActionLoading } = useAuth();
  const { showToast } = useToast();
  const open = Boolean(isLoginOpen || isRegisterOpen);

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [away, setAway] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(0);
  const [greet, setGreet] = useState(0);
  const formRef = useRef(null);
  const busy = isAuthActionLoading || away || sending;

  useEffect(() => {
    if (!open) return;
    setMode(isRegisterOpen ? 'register' : isLoginOpen === 'forgot' ? 'forgot' : 'login');
    setErrors({});
    setAway(false);
    setGreet((n) => n + 1);
    // Пароль не тримаємо в пам'яті, коли вікно закрили
    return () => setForm((old) => ({ ...old, password: '' }));
  }, [open, isLoginOpen, isRegisterOpen]);

  useEffect(() => {
    if (!wait) return undefined;
    const timer = setTimeout(() => setWait((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // Повернулись зі сторінки Google кнопкою «Назад»: браузер показує сторінку такою, як була
  useEffect(() => {
    const onShow = (event) => event.persisted && setAway(false);
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const close = () => {
    setIsLoginOpen(false);
    setIsRegisterOpen(false);
  };

  const go = (next) => {
    setErrors({});
    setMode(next);
    setGreet((n) => n + 1);
  };

  const set = (key) => (event) => {
    setForm((old) => ({ ...old, [key]: event.target.value }));
    setErrors((old) => ({ ...old, [key]: undefined, form: undefined }));
  };

  const show = (found) => {
    setErrors(found);
    setTimeout(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
  };

  const failWith = (error) => {
    const [key, text] = explain(error.message);
    show({ [key]: text });
  };

  const google = async () => {
    setAway(true);
    setErrors({});
    // Після входу повертаємо людину туди, звідки вона прийшла
    sessionStorage.setItem('after_login', window.location.pathname + window.location.search);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      console.error('Google login error:', error);
      setAway(false);
      setErrors({ form: 'Google зараз не відповідає. Спробуйте ще раз або увійдіть поштою.' });
    }
  };

  const sendLink = async () => {
    setSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    if (error) {
      console.error('Reset password error:', error);
      failWith(error);
      return;
    }
    setWait(60);
    if (mode !== 'sent') go('sent');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const { name, email, password } = form;
    const found = {};
    if (mode === 'register' && !name.trim()) found.name = 'Напишіть, як до вас звертатись';
    if (!email.trim()) found.email = 'Напишіть свою пошту';
    else if (!isEmail(email)) found.email = 'Перевірте адресу, має бути як name@email.cz';
    if (mode !== 'forgot') {
      if (!password) found.password = 'Напишіть пароль';
      else if (mode === 'register' && password.length < MIN_PASSWORD) {
        found.password = `Треба хоча б ${MIN_PASSWORD} символів`;
      }
    }
    if (Object.keys(found).length) {
      show(found);
      return;
    }
    if (mode === 'forgot') {
      sendLink();
      return;
    }
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        close();
        showToast('Ви увійшли. З поверненням!', 'success', 3500);
        return;
      }
      const { session } = await register(name.trim(), email.trim(), null, password, 'email');
      close();
      showToast(
        session ? 'Акаунт створено. Вітаємо на Robota-CZ!' : 'Майже готово: підтвердіть пошту за посиланням у листі',
        'success',
        5000,
      );
    } catch (error) {
      failWith(error);
    }
  };

  const joining = mode === 'register';
  const jobReady = joining && isRegisterOpen === 'job';
  const [title, text] = jobReady ? JOB_READY : TEXTS[mode];
  const typo = fixEmail(form.email);
  const taken = errors.email === 'Ця пошта вже має акаунт.';
  const button = `${mainButton} !min-h-[58px] w-full !rounded-[20px] !text-[17px]`;
  const textLink = 'font-semibold text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-900 hover:underline';

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      text={text}
      width="sm:max-w-[500px] lg:max-w-[900px]"
      image={
        <span aria-hidden="true" className="relative h-14 w-14 shrink-0 rounded-[20px] bg-[#DDF7EC] lg:hidden">
          <Robot className="!absolute -bottom-1 -left-3 h-20 w-20" />
        </span>
      }
      aside={<Side mode={mode} greet={greet} jobReady={jobReady} />}
      above={
        ['login', 'register'].includes(mode) && (
          <SlideTabs id="auth-tab" label="Вхід чи реєстрація" options={TABS} value={mode} onChange={go} />
        )
      }
    >
      {mode === 'sent' ? (
        <div className="grid justify-items-center gap-3 pb-2 text-center lg:min-h-[420px] lg:content-center">
          <Icon3D name="letter-big" className="page-icon h-[130px] w-[130px]" />
          <p className="mt-2 max-w-[360px] text-[17px] leading-relaxed">
            Якщо на <b className="[overflow-wrap:anywhere]">{form.email.trim()}</b> є акаунт, лист прийде за хвилину. Відкрийте
            посилання з нього й задайте новий пароль.
          </p>
          <p className="text-base text-[#48655C]">Не бачите листа? Загляньте в «Спам».</p>
          {errors.form && <p role="alert" className="text-base font-semibold text-[#B4233B]">{errors.form}</p>}
          <button type="button" onClick={sendLink} disabled={wait > 0 || sending} className={`${button} mt-3`}>
            {wait > 0 ? `Надіслати ще раз через ${wait} с` : 'Надіслати ще раз'}
          </button>
          <button type="button" onClick={() => go('login')} className={`${textLink} min-h-11 px-4`}>
            Повернутись до входу
          </button>
        </div>
      ) : (
        <form ref={formRef} onSubmit={submit} noValidate className="grid content-start gap-[18px] lg:min-h-[420px]">
          {mode !== 'forgot' && (
            <>
              <button
                type="button"
                onClick={google}
                disabled={busy}
                className="press flex min-h-[58px] w-full items-center justify-center gap-3 rounded-[20px] border-2 border-[#D5E8E0] bg-white px-5 text-[17px] font-semibold transition hover:-translate-y-0.5 hover:border-[#9ADFC8] hover:shadow-[0_16px_28px_-20px_rgba(4,70,58,0.8)] disabled:opacity-60"
              >
                {away ? <Loader2 size={22} className="animate-spin text-emerald-700" /> : <GoogleIcon />}
                {away ? 'Відкриваємо Google' : joining ? 'Продовжити через Google' : 'Увійти через Google'}
              </button>
              <p className="flex items-center gap-3 text-[15px] text-[#48655C] before:h-px before:flex-1 before:bg-[#DCEBE5] after:h-px after:flex-1 after:bg-[#DCEBE5]">
                або поштою
              </p>
            </>
          )}
          {errors.form && (
            <p role="alert" className="flex items-center gap-3 rounded-[18px] bg-[#FFF1F3] p-3 text-base font-semibold leading-snug text-[#8F1C30]">
              <Icon3D name="alert" className="h-9 w-9 shrink-0" />
              {errors.form}
            </p>
          )}
          {joining && (
            <TextField
              label="Ваше ім’я"
              name="name"
              autoComplete="name"
              placeholder="Олена"
              maxLength={60}
              value={form.name}
              onChange={set('name')}
              error={errors.name}
            />
          )}
          <div className="grid gap-2">
            <TextField
              label="Пошта"
              type="email"
              name="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@email.cz"
              value={form.email}
              onChange={set('email')}
              error={errors.email}
            />
            {taken && (
              <button type="button" onClick={() => go('login')} className={`${textLink} justify-self-start`}>
                Увійти з цією поштою
              </button>
            )}
            {typo && (
              <button
                type="button"
                onClick={() => set('email')({ target: { value: typo } })}
                className="press flex min-h-11 items-center gap-2 justify-self-start rounded-[16px] bg-[#FFF1CC] px-3.5 py-2 text-left text-[15px] leading-snug transition hover:bg-[#FFE7A8]"
              >
                <span className="[overflow-wrap:anywhere]">
                  Може, <b>{typo}</b>? Виправити
                </span>
              </button>
            )}
          </div>
          {mode !== 'forgot' && (
            <PasswordField
              label="Пароль"
              name="password"
              autoComplete={joining ? 'new-password' : 'current-password'}
              placeholder={joining ? `Хоча б ${MIN_PASSWORD} символів` : 'Ваш пароль'}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              strength={joining}
              action={
                !joining && (
                  <button type="button" onClick={() => go('forgot')} className={`${textLink} text-[15px]`}>
                    Забули пароль?
                  </button>
                )
              }
            />
          )}
          <button type="submit" disabled={busy} className={`${button} mt-1`}>
            {(isAuthActionLoading || sending) && <Loader2 size={20} className="animate-spin" />}
            {mode === 'login' && (isAuthActionLoading ? 'Входимо' : 'Увійти')}
            {joining && (isAuthActionLoading ? 'Створюємо' : 'Створити акаунт')}
            {mode === 'forgot' && (sending ? 'Надсилаємо' : 'Надіслати лист')}
          </button>
          {joining && (
            <p className="text-center text-[15px] leading-snug text-[#48655C]">
              Створюючи акаунт, ви приймаєте{' '}
              <Link to="/terms" onClick={close} className={textLink}>
                умови сайту
              </Link>{' '}
              й{' '}
              <Link to="/privacy" onClick={close} className={textLink}>
                політику приватності
              </Link>
            </p>
          )}
          {mode === 'forgot' && (
            <button type="button" onClick={() => go('login')} className={`${textLink} inline-flex min-h-11 items-center justify-center gap-2`}>
              <ArrowLeft size={18} />
              Повернутись до входу
            </button>
          )}
        </form>
      )}
    </Modal>
  );
}

export default AuthModal;
