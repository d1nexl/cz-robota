import { Suspense, lazy, useEffect, useState } from 'react';

const waiting = [];

// Частина сайту окремим файлом. soon: тихо завантажити, щойно сторінка готова,
// щоб перше відкриття було миттєвим
export function lazyPart(load, { soon = false } = {}) {
  if (soon) waiting.push(load);
  return lazy(load);
}

export function useIdle() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const start = () => setIdle(true);
    if (!window.requestIdleCallback) {
      const timer = setTimeout(start, 1500);
      return () => clearTimeout(timer);
    }
    const id = window.requestIdleCallback(start, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }, []);
  return idle;
}

export function usePreload(ready) {
  useEffect(() => {
    if (!ready || navigator.connection?.saveData) return;
    waiting.splice(0).forEach((load) => load().catch(() => {}));
  }, [ready]);
}

// Вікно, код якого потрібен лише після першого відкриття. Далі лишається, щоб плавно закриватись
export function Once({ when, children }) {
  const [used, setUsed] = useState(false);
  if (when && !used) setUsed(true);
  return used || when ? <Suspense fallback={null}>{children}</Suspense> : null;
}

export function PageLoading() {
  return (
    <main
      role="status"
      aria-label="Завантажуємо"
      className="mx-auto min-h-[100vh] w-full max-w-[1232px] px-4 pb-14 pt-12 sm:px-6 sm:pt-14"
    >
      <div className="skeleton h-[180px] rounded-[28px] sm:rounded-[32px]" />
      <div className="skeleton mt-6 h-[320px] rounded-[28px]" />
    </main>
  );
}
