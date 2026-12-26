import { Plus } from 'lucide-react';

// Шапка списку фушок і резюме: кількість, порядок, кнопка додати
function ListHeader({ title, sort, onSortChange, salaryLabel, addLabel, onAdd }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h2
        aria-live="polite"
        className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[30px]"
      >
        {title}
      </h2>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <label className="flex min-h-11 items-center gap-2 text-[15px] text-[#48655C]">
          Спочатку
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="min-h-11 cursor-pointer bg-transparent font-semibold [field-sizing:content] text-emerald-700 outline-none"
          >
            <option value="newest">нові</option>
            <option value="salary">{salaryLabel}</option>
          </select>
        </label>
        <button
          type="button"
          onClick={onAdd}
          className="press group inline-flex min-h-11 items-center gap-2 rounded-full bg-[#D5F6E9] pl-4 pr-5 text-[15px] font-semibold text-emerald-800 transition hover:bg-[#BDF0DB]"
        >
          <Plus
            size={19}
            strokeWidth={2.3}
            className="transition-transform duration-300 group-hover:rotate-90"
          />
          {addLabel}
        </button>
      </div>
    </div>
  );
}

export default ListHeader;
