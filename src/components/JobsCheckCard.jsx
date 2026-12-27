import { ArrowRight } from 'lucide-react';
import Icon3D from './Icon3D';
import { plural } from '../utils/plural';

export const JOBS_CHECK_LINK = '/my-jobs?show=due';

// Помітна картка «Перевірте свої вакансії»: у дзвіночку роботодавця і як зразок в адмін-панелі
function JobsCheckCard({ title, message, jobs, time, onOpen }) {
  const Tag = onOpen ? 'button' : 'div';
  return (
    <Tag
      {...(onOpen && { type: 'button', onClick: onOpen })}
      className={`jobs-check deep-panel group relative block w-full overflow-hidden rounded-[26px] p-4 text-left text-white ${onOpen ? 'press' : ''}`}
    >
      <span className="flex items-start gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-[20px] font-bold leading-tight tracking-[-0.02em]">{title}</span>
          <span className="mt-1.5 block text-[15px] leading-snug text-[#D9F5EC]">{message}</span>
        </span>
        <Icon3D name="clock" className="jobs-check__clock -mr-1 -mt-1 h-[76px] w-[76px] shrink-0" />
      </span>
      <span className="mt-3.5 flex min-h-[50px] items-center justify-center gap-2 rounded-[17px] bg-[#FFD75E] px-4 text-base font-bold text-ink transition-colors group-hover:bg-[#FFE28A]">
        Перевірити вакансії
        <ArrowRight size={19} strokeWidth={2.4} className="shrink-0 transition-transform group-hover:translate-x-1" />
      </span>
      <span className="mt-2.5 flex flex-wrap justify-between gap-x-3 text-sm text-[#C5F3E4]">
        {jobs > 0 && (
          <span>
            {jobs} {plural(jobs, 'вакансія чекає', 'вакансії чекають', 'вакансій чекають')} на вашу відповідь
          </span>
        )}
        {time && <span>{time}</span>}
      </span>
    </Tag>
  );
}

export default JobsCheckCard;
