import { ArrowUpRight, Sparkles } from 'lucide-react';
import workNovaLogo from '../img/worknova-logo.png';

function Partners() {
  return (
    <section className="bg-white px-4 py-7 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-center gap-1.5">
          <Sparkles size={14} className="text-emerald-600" />
          <h2 className="text-[10.5px] font-black uppercase tracking-[0.16em] text-emerald-700">
            Наш партнер
          </h2>
        </div>

        <a
          href="https://worknova.cz"
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex flex-col items-start gap-3.5 overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.10)] sm:flex-row sm:items-center sm:gap-4 sm:p-4"
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-200/25 blur-2xl" />

          <div className="relative flex min-w-0 flex-1 items-center gap-3">
            <img
              src={workNovaLogo}
              alt="WorkNova"
              className="h-11 w-11 shrink-0 rounded-xl shadow-sm"
            />
            <div className="min-w-0">
              <h3 className="text-[15px] font-black tracking-tight text-slate-950">
                WorkNova
              </h3>
              <p className="mt-0.5 truncate text-[12.5px] font-semibold leading-snug text-slate-500 sm:whitespace-normal">
                Персональний підбір роботи в Чехії
                <span className="hidden sm:inline"> з повним супроводом</span>
              </p>
            </div>
          </div>

          <span className="relative inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-[12.5px] font-black text-white shadow-[0_10px_22px_rgba(16,185,129,0.28)] transition group-hover:-translate-y-0.5 sm:w-auto">
            worknova.cz
            <ArrowUpRight size={13} />
          </span>
        </a>
      </div>
    </section>
  );
}

export default Partners;
