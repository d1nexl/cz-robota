import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { lockScroll, restoreFocus } from '../utils/scrollLock';
import { PHONE, useMediaQuery } from '../utils/useMediaQuery';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

function Dialog({
  onClose,
  title,
  text,
  icon: Icon,
  tone,
  width,
  above,
  bodyRef,
  footer,
  image,
  cover,
  aside,
  children,
}) {
  const titleId = useId();
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const calm = useReducedMotion();
  const phone = useMediaQuery(PHONE);
  const drag = useDragControls();

  useEffect(() => {
    const root = document.documentElement;
    const previousFocus = document.activeElement;
    const unlock = lockScroll();
    root.dataset.modal = 'open';
    ref.current?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      // Коли поверх відкрите ще одне вікно, клавіші належать йому
      if ([...document.querySelectorAll('[aria-modal="true"]')].at(-1) !== ref.current) return;
      if (event.key === 'Escape') {
        // Щоб разом з вікном не закрилась і панель вакансії під ним
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...(ref.current?.querySelectorAll(FOCUSABLE) || [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === ref.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      unlock();
      delete root.dataset.modal;
      restoreFocus(previousFocus);
    };
  }, []);

  const hidden = calm ? { opacity: 0 } : phone ? { y: '100%' } : { opacity: 0, y: 26, scale: 0.95 };

  return (
    <div className="fixed inset-0 z-[2100] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#04332A]/55 backdrop-blur-[6px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[32px] bg-white text-ink shadow-[0_40px_90px_-30px_rgba(2,44,36,0.7)] outline-none transition-[max-width] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] sm:max-h-[88dvh] sm:rounded-[32px] ${aside ? 'lg:flex-row' : ''} ${width}`}
        initial={hidden}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ ...hidden, transition: { duration: 0.2, ease: 'easeIn' } }}
        transition={calm ? { duration: 0.15 } : { type: 'spring', stiffness: 380, damping: 34 }}
        drag={phone && !calm ? 'y' : false}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.9 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 600) onClose();
        }}
      >
        {aside}
        <div className={aside ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'contents'}>
          <header
            onPointerDown={(event) => {
              if (phone && !event.target.closest('button')) drag.start(event);
            }}
            className={`relative flex shrink-0 touch-none items-center gap-3.5 px-5 pb-4 pt-7 sm:px-7 sm:pt-6 ${cover ? 'account-head mb-4 !pb-5' : ''}`}
          >
            <span
              aria-hidden="true"
              className={`absolute left-1/2 top-2.5 h-[5px] w-11 -translate-x-1/2 rounded-full sm:hidden ${cover ? 'bg-white/80' : 'bg-[#CFE5DD]'}`}
            />
            {image}
            {Icon && (
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}>
                <Icon size={23} strokeWidth={1.9} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-[23px]"
              >
                {title}
              </h2>
              {text && <p className="mt-1 text-[15px] leading-snug text-[#48655C]">{text}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="close-btn grid h-11 w-11 shrink-0 place-items-center self-start rounded-full bg-[#EEF6F3] transition-colors hover:bg-[#D5F6E9]"
            >
              <X size={20} />
            </button>
          </header>
          {above && <div className="shrink-0 px-5 pb-4 sm:px-7">{above}</div>}
          <div
            ref={bodyRef}
            className="detail-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-6 pt-1 sm:px-7"
          >
            {children}
          </div>
          {footer && (
            <footer className="shrink-0 border-t border-[#E1F0EA] px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 sm:px-7 sm:pb-5">
              {footer}
            </footer>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// Вікно по центру, на телефоні шторка знизу, яку можна потягнути вниз.
// image: своя картинка замість іконки; cover: кольорова шапка; aside: панель ліворуч на комп'ютері
function Modal({ open, tone = 'bg-[#DDF7EC] text-emerald-700', width = 'sm:max-w-[520px]', ...props }) {
  return createPortal(
    <AnimatePresence>{open && <Dialog key="dialog" tone={tone} width={width} {...props} />}</AnimatePresence>,
    document.body,
  );
}

export default Modal;
