import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import Modal from './Modal';
import { PHONE, useMediaQuery } from '../utils/useMediaQuery';

const GAP = 12;

function Options({ options, value, onPick, columns, label, listRef, id }) {
  const selected = options.findIndex((option) => value.includes(option.id));

  const move = (event) => {
    const items = [...event.currentTarget.querySelectorAll('[role="option"]')];
    const at = items.indexOf(document.activeElement);
    // Широкий пункт «будь-який» стоїть окремим рядком над сіткою
    const wide = options[0]?.wide ? 1 : 0;
    let next = null;
    if (event.key === 'ArrowRight') next = at + 1;
    else if (event.key === 'ArrowLeft') next = at - 1;
    else if (event.key === 'ArrowDown') next = at < wide ? at + 1 : at + columns;
    else if (event.key === 'ArrowUp') next = at < wide + columns ? wide - 1 : at - columns;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    if (next === null) return;
    event.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, next))]?.focus();
  };

  return (
    <div
      ref={listRef}
      id={id}
      role="listbox"
      aria-label={label}
      aria-multiselectable={value.length > 1 || undefined}
      onKeyDown={move}
      className={`grid gap-1.5 ${columns === 2 ? 'grid-cols-1 min-[420px]:grid-cols-2' : ''}`}
    >
      {options.map((option, index) => {
        const active = value.includes(option.id);
        const Icon = option.icon;
        return (
          <button
            key={option.id}
            type="button"
            role="option"
            aria-selected={active}
            tabIndex={index === Math.max(0, selected) ? 0 : -1}
            onClick={() => onPick(option.id)}
            className={`pick-option ${option.wide && columns === 2 ? 'min-[420px]:col-span-2' : ''}`}
          >
            {Icon && (
              <span className="pick-option__icon">
                <Icon size={20} strokeWidth={1.9} />
              </span>
            )}
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[16px] font-semibold">{option.label}</span>
              {option.hint && (
                <span className="pick-option__hint block truncate text-sm">{option.hint}</span>
              )}
            </span>
            {option.count !== undefined && (
              <span className="pick-option__count">{option.count}</span>
            )}
            <span className="pick-option__check" aria-hidden="true">
              <Check size={14} strokeWidth={3.2} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Popover({ anchorRef, width, align, onClose, closeOnTab = true, gap = GAP, children, ...props }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const [place, setPlace] = useState(null);

  useLayoutEffect(() => {
    const update = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      if (!anchor) return;
      const view = document.documentElement;
      const menuWidth = Math.min(Math.max(width, anchor.width), view.clientWidth - 2 * GAP);
      const height = ref.current?.scrollHeight || 0;
      const below = window.innerHeight - anchor.bottom - gap - GAP;
      const above = anchor.top - gap - GAP;
      const up = below < Math.min(height, 300) && above > below;
      const left = align === 'end' ? anchor.right - menuWidth : anchor.left;
      setPlace({
        up,
        width: menuWidth,
        maxHeight: Math.max(180, up ? above : below),
        left: Math.min(Math.max(GAP, left), view.clientWidth - menuWidth - GAP),
        ...(up
          ? { bottom: window.innerHeight - anchor.top + gap }
          : { top: anchor.bottom + gap }),
      });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [anchorRef, width, align, gap]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (ref.current?.contains(event.target) || anchorRef.current?.contains(event.target)) return;
      onClose(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
      } else if (event.key === 'Tab' && closeOnTab) {
        onClose(true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [anchorRef, onClose, closeOnTab]);

  const { up, ...style } = place || {};
  const hidden = calm ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: up ? 12 : -12 };

  return createPortal(
    <motion.div
      ref={ref}
      {...props}
      initial={hidden}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ ...hidden, transition: { duration: 0.14 } }}
      transition={calm ? { duration: 0.1 } : { type: 'spring', stiffness: 520, damping: 34 }}
      style={{
        ...style,
        visibility: place ? 'visible' : 'hidden',
        transformOrigin: `${align === 'end' ? '88%' : '12%'} ${up ? '100%' : '0%'}`,
      }}
      className="detail-scroll fixed z-[1200] overflow-y-auto overscroll-contain rounded-[28px] bg-white p-3 text-left text-ink shadow-[0_34px_80px_-24px_rgba(2,60,50,0.6),0_0_0_1px_rgba(4,120,87,0.08)]"
    >
      {children}
    </motion.div>,
    document.body,
  );
}

// Меню вибору замість стандартного списку браузера.
// На комп'ютері випадає під кнопкою, на телефоні виїжджає шторкою.
function PickMenu({
  title,
  icon,
  options,
  value,
  onPick,
  columns = 1,
  width = 300,
  align = 'start',
  className = '',
  children,
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const phone = useMediaQuery(PHONE);

  const close = useRef((refocus) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }).current;

  useEffect(() => {
    if (!open || phone) return undefined;
    const frame = setTimeout(() => {
      listRef.current?.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
    }, 30);
    return () => clearTimeout(frame);
  }, [open, phone]);

  const list = (
    <Options
      id={listId}
      listRef={listRef}
      label={title}
      options={options}
      value={value}
      columns={columns}
      onPick={(id) => {
        onPick(id);
        close(true);
      }}
    />
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={className}
      >
        {children(open)}
      </button>
      {phone ? (
        <Modal open={open} onClose={() => close(true)} title={title} icon={icon}>
          {list}
        </Modal>
      ) : (
        <AnimatePresence>
          {open && (
            <Popover anchorRef={triggerRef} width={width} align={align} onClose={close}>
              {list}
            </Popover>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

export default PickMenu;
