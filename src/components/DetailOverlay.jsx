import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

const BACK_LABEL = {
  '/': 'Назад до списку',
  '/saved': 'Назад до обраного',
};

// Панель з вакансією поверх списку. Список лишається на місці під нею,
// тому після закриття людина бачить ту саму картку.
function DetailOverlay({ location, onBack, onClose, children }) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef(null);
  const depth = location.state?.depth || 1;
  const backLabel =
    depth > 1
      ? 'Попередня'
      : BACK_LABEL[location.state?.backgroundLocation?.pathname] || 'Назад';

  useEffect(() => {
    const root = document.documentElement;
    const previousFocus = document.activeElement;
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      root.style.overflow = '';
      document.body.style.paddingRight = '';
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // Поверх панелі може бути відкрите вікно входу, скарги чи відгуку
      const top = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      const modal = top?.closest('.fixed');
      if (modal && !modal.hasAttribute('data-detail-panel')) return;
      onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <>
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[1000] bg-[#04332A]/55 backdrop-blur-[6px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28 }}
      />
      <motion.div
        data-detail-panel=""
        role="dialog"
        aria-modal="true"
        aria-label="Оголошення"
        className="fixed inset-x-0 bottom-0 top-0 z-[1000] mx-auto w-full max-w-[1240px] overflow-hidden bg-[#F2FAF7] shadow-[0_-30px_90px_-20px_rgba(2,44,36,0.6)] sm:top-5 sm:rounded-t-[36px] lg:w-[calc(100%-48px)]"
        initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
        animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={
          reduceMotion
            ? { opacity: 0 }
            : { y: '100%', transition: { duration: 0.3, ease: [0.5, 0, 0.75, 0] } }
        }
        transition={{ duration: reduceMotion ? 0.15 : 0.5, ease: EASE }}
      >
        <div
          ref={panelRef}
          tabIndex={-1}
          className="detail-scroll h-full overflow-y-auto overflow-x-hidden overscroll-contain outline-none"
        >
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#D6F7EA]/90 px-3 py-2.5 backdrop-blur-md sm:px-6">
            <button
              type="button"
              onClick={onBack}
              className="back-btn inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-ink shadow-[0_6px_18px_-10px_rgba(4,90,72,0.5)] transition hover:text-emerald-700"
            >
              <ArrowLeft size={18} />
              {backLabel}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="close-btn grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-[0_6px_18px_-10px_rgba(4,90,72,0.5)]"
            >
              <X size={20} />
            </button>
          </div>
          {children}
        </div>
      </motion.div>
    </>
  );
}

export default DetailOverlay;
