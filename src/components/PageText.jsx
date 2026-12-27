import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import RichText from './RichText';

const row =
  'flex min-h-[48px] flex-wrap items-center justify-between gap-x-4 rounded-[16px] px-4 py-2.5 text-[17px] leading-snug transition-colors';

function Row({ label, value, to }) {
  const inside = (
    <>
      <span>{label}</span>
      <span className="flex shrink-0 items-center gap-2 text-[15px] text-[#48655C]">
        {value}
        {to && <ArrowRight size={17} aria-hidden="true" className="text-emerald-700" />}
      </span>
    </>
  );
  return (
    <li>
      {to ? (
        <Link to={to} className={`${row} bg-[#F2FAF7] font-semibold text-ink hover:bg-[#DDF7EC]`}>
          {inside}
        </Link>
      ) : (
        <div className={`${row} bg-[#F7FAF9]`}>{inside}</div>
      )}
    </li>
  );
}

function Block({ title, text, rows, points, className = '' }) {
  return (
    <section
      className={`rounded-[28px] bg-white p-5 shadow-[0_24px_50px_-34px_rgba(4,90,72,0.55)] sm:p-7 ${className}`}
    >
      <h2 className="text-[24px] font-bold leading-tight tracking-[-0.02em]">{title}</h2>
      {text && <p className="mt-3 max-w-[70ch] text-[17px] leading-relaxed text-[#1E4A3E]">{text}</p>}
      {points && (
        <ul className="mt-3 grid gap-2 text-[17px] leading-relaxed text-[#1E4A3E]">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
      {rows?.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {rows.map((item) => (
            <Row key={item.label} {...item} />
          ))}
        </ul>
      )}
    </section>
  );
}

// Цифри й відповіді під вакансіями. Текст готує seo/texts.js, такий самий отримує Google
function PageText({ text, className = '' }) {
  if (!text) return null;
  const { blocks, questions } = text;
  const short = blocks.filter(({ rows, points }) => !rows && !points);
  const lists = blocks.filter((block) => !short.includes(block));
  return (
    <div className={`text-ink ${className}`}>
      {short.length > 0 && (
        <div className={`mb-[18px] grid gap-[18px] ${short.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {short.map((block) => (
            <Block key={block.title} {...block} />
          ))}
        </div>
      )}
      {/* Списки різної довжини: колонки замість сітки, щоб не було порожніх місць */}
      <div className={lists.length > 1 ? 'gap-[18px] lg:columns-2' : ''}>
        {lists.map((block) => (
          <Block key={block.title} {...block} className="mb-[18px] break-inside-avoid" />
        ))}
      </div>
      {questions.length > 0 && (
        <section>
          <h2 className="mb-4 mt-6 text-[24px] font-bold leading-tight tracking-[-0.02em]">Часто питають</h2>
          <div className="grid gap-3">
            {questions.map(({ question, answer }) => (
              <details
                key={question}
                className="group rounded-[24px] bg-white shadow-[0_14px_34px_-28px_rgba(4,90,72,0.7)]"
              >
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-4 rounded-[24px] py-4 pl-5 pr-4 text-lg font-semibold leading-snug transition-colors hover:text-emerald-700 sm:pl-6 [&::-webkit-details-marker]:hidden">
                  <h3>{question}</h3>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[#EAF7F1] text-emerald-700 transition duration-300 group-open:rotate-45 group-open:bg-emerald-700 group-open:text-white">
                    <Plus size={20} strokeWidth={2.3} aria-hidden="true" />
                  </span>
                </summary>
                <RichText
                  text={answer}
                  className="max-w-[66ch] px-5 pb-6 text-[17px] leading-relaxed text-[#1E4A3E] sm:px-6"
                />
              </details>
            ))}
          </div>
          <p className="mt-5 text-[17px] text-[#1E4A3E]">
            Більше про договори, податки й документи:{' '}
            <Link to="/faq" className="font-semibold text-emerald-700 underline underline-offset-4">
              питання про роботу
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}

export default PageText;
