import { useMemo, useState } from 'react';
import { Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { mainButton, softButton } from '../profile/ProfileText';
import { plural } from '../../utils/plural';
import { dayAndTime, useAdmin, useTabData } from './shared';
// Той самий лист, який надсилає сервер
import { SAMPLE, jobsCheckLetter } from '../../../supabase/functions/send-jobs-check-email/letter';

const employersText = (n) => `${n} ${plural(n, 'роботодавець', 'роботодавці', 'роботодавців')}`;
const toEmployers = (n) => `${n} ${plural(n, 'роботодавцю', 'роботодавцям', 'роботодавцям')}`;
const letters = (n) => `${n} ${plural(n, 'лист', 'листи', 'листів')}`;

async function fetchStats() {
  const { data, error } = await supabase.rpc('get_jobs_check_email_stats').single();
  if (error) throw error;
  return data;
}

// Денна межа листів оновлюється опівночі за UTC
const nextDay = () => {
  const date = new Date();
  return dayAndTime(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1));
};

// Чому сервер не надіслав
async function reason(error) {
  const body = await error.context?.json?.().catch(() => null);
  return /quota/.test(body?.error || '')
    ? `Денну межу листів вичерпано. Спробуйте ${nextDay()}`
    : 'Не вдалося надіслати. Спробуйте ще раз';
}

// Лист на пошту тим самим людям, яким приходить нагадування на сайті
function JobsCheckEmail() {
  const { say, fail, log, user } = useAdmin();
  const { data, failed, load } = useTabData('jobsCheckEmail', fetchStats);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const letter = useMemo(() => jobsCheckLetter({ ...SAMPLE, email: user?.email || SAMPLE.email }), [user?.email]);

  // Картинки беремо з цього ж сайту, а посилання у зразку нікуди не ведуть
  const preview = letter.html
    .replaceAll('https://robota-cz.cz/email/', '/email/')
    .replace('<head>', '<head><base target="_blank">');

  if (failed || !data) return null;

  const { people, ready, left_today: leftToday, sent, sent_at: sentAt, stopped } = data;
  const now = Math.min(ready, leftToday);
  if (!people && !sent) return null;

  const send = async (sample) => {
    setBusy(sample ? 'sample' : 'all');
    const { data: result, error } = await supabase.functions.invoke('send-jobs-check-email', { body: { sample } });
    if (error) {
      fail(error, await reason(error));
      setBusy(null);
      return;
    }
    setBusy(null);
    if (sample) {
      say('Зразок надіслано на вашу пошту', 'success', 4000);
      return;
    }
    setOpen(false);
    say(result.sent ? `Лист надіслано ${toEmployers(result.sent)}` : 'Усім уже надіслано раніше', 'success', 4000);
    if (result.sent) {
      log(`Надіслано лист перевірити вакансії: ${employersText(result.sent)}`, 'notification', null, { count: result.sent });
    }
    load();
  };

  const state = !ready
    ? 'Усім, кому можна, лист уже надіслано. Одній людині він приходить не частіше ніж раз на 30 днів.'
    : now
      ? `${sent ? `Ще не отримали: ${employersText(ready)}.` : `Можуть отримати: ${employersText(ready)}.`}${
          ready > now ? ` За день іде не більше ніж 80 листів, тому сьогодні ${now}, решта завтра.` : ''
        }`
      : `Лишилось надіслати ${letters(ready)}. Продовжити можна ${nextDay()}.`;

  return (
    <div className="mt-5 rounded-[24px] bg-[#F2FAF7] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
        <Icon3D name="letter" className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-[1_1_240px]">
          <h3 className="text-lg font-bold leading-tight sm:text-xl">Лист на пошту</h3>
          <p className="mt-1 text-base leading-snug text-[#48655C]">{state}</p>
          {sent > 0 && (
            <p className="mt-1 text-[15px] leading-snug text-[#48655C]">
              Надіслано {letters(sent)}, останній {dayAndTime(sentAt)}.
              {stopped > 0 && ` Відписались: ${stopped}.`}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${now ? mainButton : `${softButton} !min-h-[52px] !bg-white !px-6 !text-base`} press max-sm:w-full`}
        >
          <Mail size={19} />
          {now ? 'Переглянути й надіслати' : 'Переглянути лист'}
        </button>
      </div>

      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        icon={Mail}
        title={now ? 'Надіслати лист?' : 'Лист роботодавцям'}
        text={now ? `Зараз ${plural(now, 'отримає', 'отримають', 'отримають')} ${employersText(now)}` : 'Зараз надсилати нікому'}
        width="sm:max-w-[620px]"
        footer={
          <div className={`grid gap-2.5 ${now ? 'grid-cols-2' : ''}`}>
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => send(true)}
              className={`${softButton} !min-h-[54px] !rounded-[18px] !px-3 disabled:opacity-60`}
            >
              {busy === 'sample' ? 'Надсилаємо' : 'Зразок собі'}
            </button>
            {now > 0 && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => send(false)}
                className={`${mainButton} press !min-h-[54px] !px-3`}
              >
                {busy === 'all' ? 'Надсилаємо' : `Надіслати ${now}`}
              </button>
            )}
          </div>
        }
      >
        <p className="text-base leading-relaxed text-[#28503F]">
          Отримують лише люди зі статусом «роботодавець», у яких є вакансії понад місяць без підтвердження. Ім’я та вакансії в
          кожного свої.
        </p>
        <p className="mt-4 text-[15px] text-[#48655C]">
          Тема: <b className="font-semibold text-ink">{letter.subject}</b>
        </p>
        <iframe
          title="Зразок листа"
          srcDoc={preview}
          sandbox="allow-same-origin"
          className="mt-2.5 h-[min(52vh,520px)] w-full rounded-[20px] border border-[#D5E9E1] bg-[#EAF6F1]"
        />
      </Modal>
    </div>
  );
}

export default JobsCheckEmail;
