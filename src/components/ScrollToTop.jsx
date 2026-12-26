import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

const ROUND = 2 * Math.PI * 25;

// Кружечок над Робіком: з'являється, коли сторінку прогорнули далеко. Кільце показує, скільки вже пройдено.
// На телефоні вгору повертає кнопка «Вакансії» в нижньому меню
function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  const ring = useRef(null);
  const calm = useReducedMotion();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const length = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(window.scrollY > 900);
      if (ring.current) {
        ring.current.style.strokeDashoffset = ROUND * (1 - Math.min(1, length > 0 ? window.scrollY / length : 0));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Вгору"
      data-visible={visible || undefined}
      onClick={() => window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })}
      className="up-btn"
    >
      <span className="up-btn__label" aria-hidden="true">
        Вгору
      </span>
      <svg viewBox="0 0 56 56" className="up-btn__ring" aria-hidden="true">
        <circle cx="28" cy="28" r="25" stroke="#D6F0E6" />
        <circle ref={ring} cx="28" cy="28" r="25" stroke="#0B9A76" strokeDasharray={ROUND} strokeDashoffset={ROUND} />
      </svg>
      <span className="up-btn__arrows" aria-hidden="true">
        <ArrowUp size={22} strokeWidth={2.3} />
        <ArrowUp size={22} strokeWidth={2.3} />
      </span>
    </button>
  );
}

export default ScrollToTop;
