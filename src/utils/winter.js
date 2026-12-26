import { useSyncExternalStore } from 'react';

const KEY = 'snow';
const CHANGED = 'snow-changed';

// Зимове оформлення саме вмикається 1 грудня і зникає після 31 січня
export const isWinter = [11, 0].includes(new Date().getMonth());

function readSnow() {
  if (!isWinter) return false;
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Приватний режим: працюємо без збереження
  }
  if (saved) return saved === 'on';
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let snowing = typeof window === 'undefined' ? false : readSnow();

const subscribe = (notify) => {
  window.addEventListener(CHANGED, notify);
  return () => window.removeEventListener(CHANGED, notify);
};

export function setSnow(on) {
  snowing = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Вибір діятиме до перезавантаження
  }
  window.dispatchEvent(new Event(CHANGED));
}

export const useSnow = () => useSyncExternalStore(subscribe, () => snowing, () => false);
