let locks = 0;

// Зупиняє прокрутку сторінки під вікном. Вікна можуть накладатись і закриватись
// у будь-якому порядку, тому прокрутка вертається лише після останнього
export function lockScroll() {
  const root = document.documentElement;
  if (locks === 0) {
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
  }
  locks += 1;

  return () => {
    locks -= 1;
    if (locks > 0) return;
    root.style.overflow = '';
    document.body.style.paddingRight = '';
  };
}

// Повертає фокус туди, де він був, якщо його ще не забрало інше вікно
export function restoreFocus(element) {
  const current = document.activeElement;
  if (!current || current === document.body) element?.focus?.({ preventScroll: true });
}
