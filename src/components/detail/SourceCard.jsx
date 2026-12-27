import { ExternalLink, Landmark } from 'lucide-react';
import { SectionTitle, card } from './parts';

// Замість картки роботодавця: вакансію додав не він, а сайт із відкритих даних
function SourceCard({ url }) {
  return (
    <section className={card}>
      <SectionTitle>Звідки вакансія</SectionTitle>
      <div className="flex items-start gap-3.5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#DDF7EC] text-emerald-700">
          <Landmark size={23} />
        </span>
        <p className="min-w-0 text-[16px] leading-snug text-[#28503F]">
          Служба зайнятості Чехії (Úřad práce). Подзвоніть або напишіть роботодавцю напряму, найкраще чеською.
        </p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="press mt-4 flex min-h-12 items-center justify-center gap-2 rounded-[20px] bg-[#D5F6E9] px-4 text-[16px] font-semibold text-emerald-800 transition hover:bg-[#C3F0DF]"
      >
        <ExternalLink size={18} />
        Оригінал чеською
      </a>
    </section>
  );
}

export default SourceCard;
