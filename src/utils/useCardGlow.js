import { useEffect } from 'react';

// Передає картці під курсором його координати: на них тримається підсвітка в index.css
export default function useCardGlow() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return undefined;

    const onMove = (event) => {
      const card = event.target.closest?.('.lift-card');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - box.left}px`);
      card.style.setProperty('--my', `${event.clientY - box.top}px`);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);
}
