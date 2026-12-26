import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Icon3D from '../Icon3D';
import { PageError } from '../page/parts';

export const white = 'rounded-[28px] bg-white shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)]';

export const iconButton =
  'press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F2FAF7] text-[#28503F] transition hover:bg-[#DDF7EC] hover:text-emerald-800 disabled:opacity-50';

// { user, ask, log, cache, refreshCounts, say }
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

// Дані вкладки. Під час повернення на вкладку одразу показуємо попередні й тихо оновлюємо
export function useTabData(key, fetcher) {
  const { cache } = useAdmin();
  const [data, setState] = useState(() => cache.current[key] ?? null);
  const [failed, setFailed] = useState(false);

  const setData = useCallback(
    (next) =>
      setState((old) => {
        const value = typeof next === 'function' ? next(old) : next;
        cache.current[key] = value;
        return value;
      }),
    [cache, key],
  );

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetcher());
    } catch (error) {
      console.error(`Admin ${key} error:`, error);
      if (!cache.current[key]) setFailed(true);
    }
  }, [cache, fetcher, key, setData]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, failed, load };
}

export function TabState({ data, failed, onRetry, children }) {
  if (failed) return <PageError onRetry={onRetry} />;
  if (!data) {
    return (
      <div role="status" aria-label="Завантажуємо" className="mt-5 grid gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton h-[84px] rounded-[24px]" />
        ))}
      </div>
    );
  }
  return children;
}

export function Nothing({ icon = 'ok', children }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-14 text-center">
      <Icon3D name={icon} className="h-24 w-24" />
      <p className="text-lg font-semibold">{children}</p>
    </div>
  );
}

const STEP = 30;

// Довгий список частинами, щоб сторінка не гальмувала
export function LongList({ items, render, className = '' }) {
  const [shown, setShown] = useState(STEP);
  return (
    <>
      <ul className={`mt-4 grid gap-3 ${className}`}>{items.slice(0, shown).map(render)}</ul>
      {items.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + STEP)}
          className="press mx-auto mt-5 flex min-h-[52px] items-center gap-2 rounded-full bg-white px-6 text-base font-semibold shadow-[0_10px_30px_-18px_rgba(4,90,72,0.6)] transition hover:bg-[#DDF7EC]"
        >
          Показати ще {Math.min(STEP, items.length - shown)}
          <ChevronDown size={19} />
        </button>
      )}
    </>
  );
}

export function Chip({ icon, tone = 'bg-[#EAF7F1] text-emerald-900', children }) {
  return (
    <span className={`inline-flex min-h-8 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[14px] font-bold ${icon ? '!pl-1' : ''} ${tone}`}>
      {icon && <Icon3D name={icon} className="h-6 w-6" />}
      {children}
    </span>
  );
}

// Порожня відповідь без помилки означає, що база не дозволила зміну
export function mustChange({ data, error }) {
  if (error) throw error;
  if (!data?.length) throw new Error('Nothing changed');
  return data;
}

export const matches = (query, values) => {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const text = values.filter(Boolean).join(' ').toLowerCase();
  return words.every((word) => text.includes(word));
};

export const dayAndTime = (value) =>
  value
    ? new Date(value).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '';
