import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Toast from './Toast';

const ToastContext = createContext(null);
const MAX = 3;
// Тип повідомлення вже видно з іконки, тож смайлик на початку тексту зайвий
const LEADING_EMOJI = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', duration = 4000) => {
    const text = typeof message === 'string' ? message.replace(LEADING_EMOJI, '') : message;
    const toast = { id: `${Date.now()}-${Math.random()}`, message: text, type, duration };
    // Однакові повідомлення не накопичуються, на екрані щонайбільше три
    setToasts((list) => [toast, ...list.filter((item) => item.message !== text)].slice(0, MAX));
  }, []);

  const value = useMemo(() => ({ showToast, removeToast }), [showToast, removeToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 top-[84px] z-[999999] mx-auto flex max-w-[1200px] flex-col items-end gap-2.5 sm:top-[96px]">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
