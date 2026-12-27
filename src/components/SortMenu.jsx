import { ArrowDownWideNarrow, ChevronDown, Clock3, MapPin, TrendingUp } from 'lucide-react';
import PickMenu from './PickMenu';

// Порядок у списках вакансій, фушок і резюме
function SortMenu({ value, onChange, salaryLabel, near = false }) {
  const options = [
    ...(near ? [{ id: 'near', label: 'найближчі', hint: 'Від вашого міста далі', icon: MapPin }] : []),
    { id: 'newest', label: 'нові', hint: 'Свіжі оголошення вгорі', icon: Clock3 },
    { id: 'salary', label: salaryLabel, hint: 'Від більшої суми до меншої', icon: TrendingUp },
  ];
  const current = options.find((option) => option.id === value) || options[0];

  return (
    <PickMenu
      title="Що показати спочатку"
      icon={ArrowDownWideNarrow}
      options={options}
      value={[current.id]}
      onPick={onChange}
      width={320}
      align="end"
      className="press group inline-flex min-h-11 items-center gap-2 rounded-full bg-white pl-4 pr-3 text-[15px] text-[#48655C] shadow-[0_10px_26px_-18px_rgba(4,90,72,0.6)] transition hover:bg-[#E3F8EF] aria-expanded:bg-[#D5F6E9]"
    >
      {(open) => (
        <>
          <ArrowDownWideNarrow size={18} aria-hidden="true" className="text-emerald-700 sm:hidden" />
          <span className="max-sm:sr-only">Спочатку</span>
          <span className="font-semibold text-emerald-700">{current.label}</span>
          <ChevronDown
            size={18}
            className={`text-emerald-700 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          />
        </>
      )}
    </PickMenu>
  );
}

export default SortMenu;
