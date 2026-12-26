import { Send } from 'lucide-react';

const bubble = 'max-w-[320px] px-[18px] py-3.5 text-[15px] leading-normal text-ink';

function TelegramBanner() {
  return (
    <section className="deep-panel mx-auto my-14 flex w-full max-w-[1184px] flex-wrap items-center gap-x-14 gap-y-8 rounded-[36px] px-6 py-10 text-white sm:p-12">
      <div className="min-w-0 flex-[1_1_340px]">
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[34px]">
          Нові вакансії самі прийдуть у Telegram
        </h2>
        <p className="mb-7 mt-4 max-w-[440px] text-lg leading-normal text-[#D5F5EA]">
          Оберіть місто, зарплату й житло. Бот напише, щойно з&apos;явиться така
          робота.
        </p>
        <a
          href="https://t.me/robotaczcz_bot"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-14 items-center gap-2.5 rounded-full bg-[#FFD75E] px-7 text-[17px] font-semibold text-ink transition hover:bg-[#FFE08A]"
        >
          <Send size={21} />
          Відкрити бот
        </a>
      </div>

      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5" aria-hidden="true">
        <div className={`${bubble} self-end rounded-[22px] rounded-br-md bg-[#FFE08A]`}>
          Склад, Olomouc, з житлом
        </div>
        <div className={`${bubble} self-start rounded-[22px] rounded-bl-md bg-white`}>
          <strong className="font-semibold">Складський працівник</strong>
          <br />
          Olomouc, для пар, житло 6 000 Kč
          <br />
          <span className="font-semibold text-emerald-700">170 Kč за годину</span>
        </div>
      </div>
    </section>
  );
}

export default TelegramBanner;
