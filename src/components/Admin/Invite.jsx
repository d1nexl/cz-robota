import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import Icon3D from '../Icon3D';
import { mainButton, softButton } from '../profile/ProfileText';
import { ADD_JOB_PATH } from '../../data/addJob';
import ReadyJob from './ReadyJob';
import { useAdmin, white } from './shared';

const TEXT = `Доброго дня! Бачу, що ви шукаєте працівників. На сайті Robota-CZ можна безкоштовно дати вакансію, її побачать українці, які шукають роботу в Чехії.

1. Відкрийте https://robota-cz.cz${ADD_JOB_PATH}
2. Вставте туди текст свого оголошення, форма заповниться сама
3. Натисніть «Опублікувати» й увійдіть

Вакансія буде у вашому акаунті, там ви побачите, хто відгукнувся.`;

// Повідомлення роботодавцю: далі він реєструється й публікує сам
function InviteText() {
  const { say } = useAdmin();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(TEXT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      console.error('Copy error:', error);
      say('Не вдалося скопіювати. Виділіть текст і скопіюйте вручну', 'error');
    }
  };
  return (
    <section className={`${white} grid min-w-0 gap-5 p-5 sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1`}>
      <div className="flex items-center gap-4">
        <Icon3D name="letter" className="h-14 w-14 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-2xl">Запросіть роботодавця</h2>
          <p className="mt-1 text-[17px] leading-snug text-[#48655C]">Це перше повідомлення тому, хто шукає працівників</p>
        </div>
      </div>
      <p className="select-text whitespace-pre-line rounded-[20px] bg-[#F2FAF7] px-4 py-3.5 text-[17px] leading-relaxed text-[#1E4A3E] [overflow-wrap:anywhere]">
        {TEXT}
      </p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={copy} className={`${mainButton} max-sm:w-full`}>
          {copied ? <Check size={19} /> : <Copy size={19} />}
          <span aria-live="polite">{copied ? 'Скопійовано' : 'Скопіювати'}</span>
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(TEXT)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${softButton} max-sm:w-full`}
        >
          <FaWhatsapp size={20} aria-hidden="true" />
          Відкрити WhatsApp
        </a>
      </div>
    </section>
  );
}

// Перше повідомлення і готова вакансія для тих, хто прислав текст у чат
function Invite() {
  return (
    <div className="mt-5 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <ReadyJob />
      <InviteText />
    </div>
  );
}

export default Invite;
