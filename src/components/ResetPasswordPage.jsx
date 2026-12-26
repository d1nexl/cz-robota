import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MIN_PASSWORD, PasswordField } from './Auth/fields';
import { useAuth } from './contexts/AuthContext';
import { PageEmpty } from './page/parts';
import { mainButton } from './profile/ProfileText';

// Сюди веде посилання з листа «Забули пароль?»
function ResetPasswordPage() {
  const navigate = useNavigate();
  const { setIsLoginOpen } = useAuth();
  const [step, setStep] = useState('check'); // check, form, expired, done
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    supabase.auth
      .getSession()
      .then(({ data }) => live && setStep(data.session ? 'form' : 'expired'))
      .catch(() => live && setStep('expired'));
    return () => {
      live = false;
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Треба хоча б ${MIN_PASSWORD} символів`);
      return;
    }
    setBusy(true);
    const { error: failure } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (!failure) {
      setPassword('');
      setStep('done');
      return;
    }
    console.error('Reset password error:', failure);
    if (/session|expired|jwt/i.test(failure.message)) setStep('expired');
    else if (/different from the old|same/i.test(failure.message)) setError('Це ваш старий пароль. Придумайте інший');
    else if (/fetch|network/i.test(failure.message)) setError('Немає зв’язку. Перевірте інтернет і спробуйте ще раз');
    else setError('Такий пароль не підходить. Візьміть довший, з літерами й цифрами');
  };

  return (
    <main className="mx-auto grid min-h-[80vh] w-full max-w-[560px] content-center px-4 pb-14 pt-12 text-ink sm:px-6">
      {step === 'check' && <div role="status" aria-label="Перевіряємо посилання" className="skeleton h-[380px] rounded-[32px]" />}
      {step === 'expired' && (
        <PageEmpty
          image="clock"
          title="Посилання вже не діє"
          text="Воно працює один раз і недовго. Надішлемо нове, це хвилина."
          action="Надіслати новий лист"
          onAction={() => {
            navigate('/');
            setIsLoginOpen('forgot');
          }}
        />
      )}
      {step === 'done' && (
        <PageEmpty
          image="ok"
          title="Пароль змінено"
          text="Ви вже увійшли. Наступного разу входьте з новим паролем."
          action="До вакансій"
          onAction={() => navigate('/')}
        />
      )}
      {step === 'form' && (
        <PageEmpty image="lock-big" title="Новий пароль" text="Придумайте такий, який легко запам’ятати вам і важко вгадати іншим.">
          <form onSubmit={save} noValidate className="grid w-full gap-5 rounded-[28px] bg-white p-5 text-left shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-7">
            <PasswordField
              label="Новий пароль"
              name="password"
              autoComplete="new-password"
              placeholder={`Хоча б ${MIN_PASSWORD} символів`}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              error={error}
              strength
            />
            <button type="submit" disabled={busy} className={`${mainButton} !min-h-[58px] w-full !rounded-[20px] !text-[17px]`}>
              {busy ? 'Зберігаємо' : 'Зберегти пароль'}
            </button>
          </form>
        </PageEmpty>
      )}
    </main>
  );
}

export default ResetPasswordPage;
