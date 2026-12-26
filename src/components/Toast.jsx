import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import Icon3D from './Icon3D';

// Іконка, м'який відтінок фону і колір кільця, що показує, скільки лишилось
const LOOK = {
  success: { icon: 'ok', tint: '#DDF7EC', ring: '#10A97C' },
  error: { icon: 'alert', tint: '#FFE3E9', ring: '#E93F62' },
  warning: { icon: 'warn', tint: '#FFF0C2', ring: '#E59A00' },
  info: { icon: 'info', tint: '#DDF0FE', ring: '#2F8FEA' },
  heart: { icon: 'heart', tint: '#FFE3EC', ring: '#E93F7A' },
  mail: { icon: 'letter', tint: '#E3E7FD', ring: '#5B6CF0' },
};

function Toast({ toast, onClose }) {
  const calm = useReducedMotion();
  const [held, setHeld] = useState(false);
  const look = LOOK[toast.type] || LOOK.success;

  return (
    <motion.div
      layout={!calm}
      role={toast.type === 'error' ? 'alert' : 'status'}
      initial={calm ? { opacity: 0 } : { opacity: 0, y: -34, scale: 0.86 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={calm ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -14, transition: { duration: 0.18 } }}
      transition={calm ? { duration: 0.15 } : { type: 'spring', stiffness: 420, damping: 27 }}
      drag={calm ? false : 'x'}
      dragSnapToOrigin
      dragElastic={0.7}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 600) onClose();
      }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="toast pointer-events-auto flex w-full items-center gap-3 rounded-[26px] py-2 pl-2.5 pr-2 text-ink sm:w-auto sm:max-w-[430px]"
      style={{ '--tint': look.tint, '--ring': look.ring }}
    >
      <motion.span
        className="grid h-[52px] w-[52px] shrink-0 place-items-center"
        initial={calm ? false : { rotate: -28, scale: 0.4 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 340, damping: 11, delay: 0.08 }}
      >
        <Icon3D name={look.icon} className="h-[50px] w-[50px]" />
      </motion.span>
      <p className="min-w-0 flex-1 py-1 text-[16px] font-semibold leading-snug [overflow-wrap:anywhere]">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрити повідомлення"
        className="close-btn relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-white"
      >
        <svg viewBox="0 0 44 44" aria-hidden="true" className="absolute inset-0 -rotate-90">
          <circle cx="22" cy="22" r="16" fill="none" stroke="rgba(6,40,31,0.09)" strokeWidth="3" />
          <circle
            cx="22"
            cy="22"
            r="16"
            pathLength="1"
            className="toast__time"
            style={{
              animationDuration: `${toast.duration}ms`,
              animationPlayState: held ? 'paused' : 'running',
            }}
            onAnimationEnd={onClose}
          />
        </svg>
        <X size={16} strokeWidth={2.4} />
      </button>
    </motion.div>
  );
}

export default Toast;
