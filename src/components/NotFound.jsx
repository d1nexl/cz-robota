// src/components/NotFound.jsx
import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import SEO from './SEO';

function NotFound({
  title = 'Сторінку не знайдено',
  text = 'Можливо, її було видалено або адреса введена з помилкою.',
}) {
  return (
    <>
      <SEO title={`${title} | Robota-CZ`} description={text} noindex />
      <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-slate-50 px-4 pt-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
          <SearchX size={34} />
        </div>
        <h1 className="text-2xl font-black text-slate-950">{title}</h1>
        <p className="max-w-md text-sm leading-6 text-slate-500">{text}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white"
          >
            Усі вакансії
          </Link>
          <Link
            to="/city/praha"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700"
          >
            Робота в Празі
          </Link>
        </div>
      </main>
    </>
  );
}

export default NotFound;
