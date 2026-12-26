import cityAvif from '../../img/hero/prague-1600.avif';
import cityWebp from '../../img/hero/prague-1600.webp';

// Обкладинка оголошення: небо й Прага з головної, знизу біла картка з оплатою
function DetailCover({
  badge,
  title,
  byline,
  chips = [],
  actions,
  payPrefix,
  pay,
  payNote,
  meta,
  vip = false,
}) {
  return (
    <section
      className={`detail-cover relative isolate overflow-hidden rounded-[28px] shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:rounded-[32px] ${
        vip ? 'detail-cover--vip' : ''
      }`}
    >
      <div className="p-5 pb-0 sm:p-7 sm:pb-0">
        <div className="flex items-start justify-between gap-4">
          {badge}
          <div className="flex shrink-0 gap-2">{actions}</div>
        </div>

        <h1 className="mt-5 max-w-[24ch] break-words text-[clamp(27px,4vw,42px)] font-bold leading-[1.1] tracking-[-0.03em] text-ink [word-spacing:0.06em]">
          {title}
        </h1>
        {byline && <div className="mt-2.5 text-[17px] text-[#1E4A3E]">{byline}</div>}

        {chips.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {chips.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 text-[15px] font-medium leading-tight text-ink"
              >
                <Icon size={16} className="shrink-0 text-emerald-700" />
                <span className="min-w-0 break-words">{text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div aria-hidden="true" className="detail-cover__city">
        <picture>
          <source type="image/avif" srcSet={cityAvif} />
          <img src={cityWebp} alt="" />
        </picture>
      </div>

      <div className="detail-cover__water relative px-2.5 pb-2.5 sm:px-3 sm:pb-3">
        <div className="relative -mt-3 rounded-[20px] bg-white p-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2.5">
                {payPrefix && <span className="text-lg text-[#48655C]">{payPrefix}</span>}
                <span className="break-words text-[clamp(30px,4.4vw,44px)] font-bold leading-tight tracking-[-0.02em] text-emerald-700 [word-spacing:0.08em]">
                  {pay.amount || 'За домовленістю'}
                </span>
                <span className="text-lg text-[#48655C]">{pay.period}</span>
              </p>
              {payNote && <p className="text-[15px] text-[#48655C]">{payNote}</p>}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-[#48655C]">{meta}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default DetailCover;
