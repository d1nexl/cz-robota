import { useMemo, useState } from 'react';
import { Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { mainButton, softButton } from '../profile/ProfileText';
import { plural } from '../../utils/plural';
import { dayAndTime, useAdmin, useTabData, white } from './shared';
// Ті самі листи, які надсилає сервер
import { SAMPLES, employerLetter } from '../../../supabase/functions/send-employer-letters/letters';

const employers = (n) => `${n} ${plural(n, 'роботодавець', 'роботодавці', 'роботодавців')}`;
const applications = (n) => `${n} ${plural(n, 'відгук', 'відгуки', 'відгуків')}`;

const KINDS = [
  { id: 'waiting', label: 'Нагадування' },
  { id: 'week', label: 'Підсумок тижня' },
];

async function fetchStats() {
  const { data, error } = await supabase.rpc('get_employer_letter_stats').single();
  if (error) throw error;
  return data;
}

// Листи, які сайт надсилає роботодавцям сам: вимикач, зразки й результат
function EmployerLetters() {
  const { say, fail, log, user } = useAdmin();
  const { data, failed, load } = useTabData('employerLetters', fetchStats);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('waiting');
  const [busy, setBusy] = useState(null);
  const letter = useMemo(
    () => employerLetter({ ...SAMPLES[kind], email: user?.email || SAMPLES[kind].email }),
    [kind, user?.email],
  );

  // Картинки беремо з цього ж сайту, а посилання у зразку нікуди не ведуть
  const preview = letter.html
    .replaceAll('https://robota-cz.cz/email/', '/email/')
    .replace('<head>', '<head><base target="_blank">');

  // Решта огляду працює й без цього блока
  if (failed) return null;
  if (!data) return <div className="skeleton mt-4 h-[190px] rounded-[28px]" role="status" aria-label="Завантажуємо" />;

  const { enabled } = data;
  const sent = data.sent_waiting + data.sent_week;

  const turn = async (on) => {
    setBusy('switch');
    const { error } = await supabase.rpc('admin_switch_employer_letters', { turn_on: on });
    setBusy(null);
    if (error) {
      fail(error, 'Не вдалося змінити. Спробуйте ще раз');
      return;
    }
    setOpen(false);
    say(on ? 'Листи ввімкнено' : 'Листи вимкнено', 'success', 3500);
    log(on ? 'Увімкнено листи роботодавцям' : 'Вимкнено листи роботодавцям', 'settings', null, { enabled: on });
    load();
  };

  const sample = async () => {
    setBusy('sample');
    const { error } = await supabase.functions.invoke('send-employer-letters', { body: { sample: kind } });
    setBusy(null);
    if (error) fail(error, 'Не вдалося надіслати. Спробуйте ще раз');
    else say('Зразок надіслано на вашу пошту', 'success', 4000);
  };

  const next = data.waiting_people
    ? `Без відповіді понад добу: ${applications(data.waiting_applications)}, це ${employers(data.waiting_people)}.`
    : 'Усі свіжі відгуки мають відповідь або нагадування.';

  return (
    <section className={`${white} mt-4 p-5 sm:p-7`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <Icon3D name="letter" className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
        <div className="min-w-0 flex-[1_1_300px]">
          <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-2xl">
            Листи роботодавцям {enabled ? 'ввімкнені' : 'вимкнені'}
          </h2>
          <p className="mt-1.5 text-[17px] leading-snug text-[#48655C]">
            {next}
            {sent > 0 && ` Останній лист: ${dayAndTime(data.sent_at)}.`}
            {data.stopped > 0 && ` Відписались: ${data.stopped}.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${enabled ? `${softButton} !min-h-[52px] !px-6 !text-base` : mainButton} press max-sm:w-full`}
        >
          <Mail size={19} />
          {enabled ? 'Переглянути листи' : 'Переглянути й увімкнути'}
        </button>
      </div>

      <dl className="mt-5 grid gap-2 sm:grid-cols-3 sm:gap-3">
        {[
          ['Натиснули контакт за 7 днів', data.contact_people],
          ['Листів за 30 днів', sent],
          ['Відповіли після нагадування', data.reminded ? `${data.answered_after} з ${data.reminded}` : 0],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex min-w-0 items-center justify-between gap-3 rounded-[20px] bg-[#F2FAF7] px-4 py-3 sm:flex-col-reverse sm:items-start sm:justify-end sm:gap-1 sm:px-5 sm:py-3.5"
          >
            <dt className="text-[15px] leading-tight text-[#48655C]">{label}</dt>
            <dd className="shrink-0 text-[26px] font-bold leading-none tracking-[-0.03em] sm:text-[30px]">{value}</dd>
          </div>
        ))}
      </dl>

      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        icon={Mail}
        title="Листи роботодавцям"
        text={enabled ? 'Сайт надсилає їх сам щоранку' : 'Зараз вимкнені, нікому не йдуть'}
        width="sm:max-w-[620px]"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={sample}
              className={`${softButton} !min-h-[54px] !rounded-[18px] !px-3 disabled:opacity-60`}
            >
              {busy === 'sample' ? 'Надсилаємо' : 'Зразок собі'}
            </button>
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => turn(!enabled)}
              className={`${enabled ? `${softButton} !rounded-[18px]` : mainButton} press !min-h-[54px] !px-3`}
            >
              {busy === 'switch' ? 'Зберігаємо' : enabled ? 'Вимкнути' : 'Увімкнути'}
            </button>
          </div>
        }
      >
        <div role="group" aria-label="Який лист показати" className="grid grid-cols-2 gap-2">
          {KINDS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
              className={`press min-h-12 rounded-[16px] px-2 text-base font-semibold transition ${
                kind === id ? 'bg-emerald-700 text-white' : 'bg-[#F2FAF7] hover:bg-[#DDF7EC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-base leading-relaxed text-[#28503F]">
          {kind === 'waiting'
            ? `Іде, якщо відгук понад добу без відповіді. Про кожен відгук нагадуємо один раз, старші за два тижні не чіпаємо. Зараз отримали б: ${employers(data.waiting_people)}.`
            : `Іде на початку тижня тим, у кого за 7 днів були звернення або свіжу вакансію відкрили хоча б 5 разів. Зараз отримали б: ${employers(data.week_people)}.`}
        </p>
        <p className="mt-3 text-[15px] text-[#48655C]">
          Тема: <b className="font-semibold text-ink">{letter.subject}</b>
        </p>
        <iframe
          key={kind}
          title="Зразок листа"
          srcDoc={preview}
          sandbox="allow-same-origin"
          className="mt-2.5 h-[min(48vh,500px)] w-full rounded-[20px] border border-[#D5E9E1] bg-[#EAF6F1]"
        />
      </Modal>
    </section>
  );
}

export default EmployerLetters;
