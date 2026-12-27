import { useState } from 'react';
import { Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Icon3D from '../Icon3D';
import JobsCheckCard from '../JobsCheckCard';
import Modal from '../Modal';
import { mainButton, softButton } from '../profile/ProfileText';
import { plural } from '../../utils/plural';
import JobsCheckEmail from './JobsCheckEmail';
import { dayAndTime, useAdmin, useTabData, white } from './shared';

const WEEK = 7 * 24 * 60 * 60 * 1000;

const employersText = (n) => `${n} ${plural(n, 'роботодавець', 'роботодавці', 'роботодавців')}`;
const toEmployers = (n) => `${n} ${plural(n, 'роботодавцю', 'роботодавцям', 'роботодавцям')}`;
const jobsText = (n) => `${n} ${plural(n, 'вакансія', 'вакансії', 'вакансій')}`;

async function fetchStats() {
  const { data, error } = await supabase.rpc('get_jobs_check_stats').single();
  if (error) throw error;
  return data;
}

// Нагадування всім, чиї вакансії понад місяць без підтвердження
function JobsCheck() {
  const { say, fail, log } = useAdmin();
  const { data, failed, load } = useTabData('jobsCheck', fetchStats);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Решта огляду працює й без цього блока
  if (failed) return null;
  if (!data) return <div className="skeleton mt-4 h-[190px] rounded-[28px]" role="status" aria-label="Завантажуємо" />;

  const { employers, jobs, ready, sent_at: sentAt, sent, opened, confirmed } = data;

  const send = async () => {
    setBusy(true);
    const { data: count, error } = await supabase.rpc('admin_send_jobs_check');
    setBusy(false);
    if (error) {
      fail(error, 'Не вдалося надіслати. Спробуйте ще раз');
      return;
    }
    setOpen(false);
    say(count ? `Надіслано ${toEmployers(count)}` : 'Усім уже надіслано раніше', 'success', 4000);
    if (count) log(`Надіслано нагадування перевірити вакансії: ${employersText(count)}`, 'notification', null, { count });
    load();
  };

  return (
    <section className={`${white} mt-4 p-5 sm:p-7`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <Icon3D name="clock" className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
        <div className="min-w-0 flex-[1_1_300px]">
          <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-2xl">Чи ще актуальні вакансії</h2>
          <p className="mt-1.5 text-[17px] leading-snug text-[#48655C]">
            {jobs
              ? `${jobsText(jobs)} понад місяць без підтвердження, це ${employersText(employers)}.`
              : 'Усі вакансії свіжі або підтверджені.'}
          </p>
        </div>
        {ready > 0 && (
          <button type="button" onClick={() => setOpen(true)} className={`${mainButton} press max-sm:w-full`}>
            <Send size={19} />
            Нагадати всім
          </button>
        )}
      </div>

      {sentAt && (
        <div className="mt-5">
          <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
            {[
              ['Надіслано', sent],
              ['Прочитали', opened],
              ['Підтверджено вакансій', confirmed],
            ].map(([label, value]) => (
              <div key={label} className="flex min-w-0 items-center justify-between gap-3 rounded-[20px] bg-[#F2FAF7] px-4 py-3 sm:flex-col-reverse sm:items-start sm:justify-end sm:gap-1 sm:px-5 sm:py-3.5">
                <dt className="text-[15px] leading-tight text-[#48655C]">{label}</dt>
                <dd className="text-[26px] font-bold leading-none tracking-[-0.03em] sm:text-[30px]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[15px] text-[#48655C]">
            Останнє нагадування: {dayAndTime(sentAt)}.
            {!ready && jobs > 0 && ` Повторити можна ${dayAndTime(new Date(sentAt).getTime() + WEEK)}.`}
          </p>
        </div>
      )}

      <JobsCheckEmail />

      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        icon={Send}
        title="Нагадати роботодавцям?"
        text={`Сповіщення на сайті ${plural(ready, 'отримає', 'отримають', 'отримають')} ${employersText(ready)}`}
        width="sm:max-w-[480px]"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
              className={`${softButton} !min-h-[54px] !rounded-[18px]`}
            >
              Скасувати
            </button>
            <button type="button" disabled={busy} onClick={send} className={`${mainButton} press !min-h-[54px] !px-3`}>
              {busy ? 'Надсилаємо' : 'Надіслати'}
            </button>
          </div>
        }
      >
        <p className="mb-2.5 text-[15px] font-semibold text-[#48655C]">Так його побачать:</p>
        <JobsCheckCard
          title="Перевірте свої вакансії"
          message="Чи ще шукаєте людей? Натисніть «Ще актуальна» або видаліть зайві."
          jobs={5}
        />
        <p className="mt-4 text-base leading-relaxed text-[#28503F]">
          Кнопка відкриє «Мої вакансії» одразу на тих, які треба підтвердити. Одній людині нагадування приходить не частіше ніж раз на 7 днів.
        </p>
      </Modal>
    </section>
  );
}

export default JobsCheck;
