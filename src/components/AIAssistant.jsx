// src/components/AIAssistant.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { useJobs } from './contexts/JobsContext';
import { motion, AnimatePresence } from 'framer-motion';

const quickQuestions = [
  {
    label: 'Склад у Празі',
    icon: 'ti-building-warehouse',
    query: 'Робота на складі в Празі',
  },
  {
    label: 'З житлом',
    icon: 'ti-home-check',
    query: 'Робота з безкоштовним житлом',
  },
  {
    label: 'Від 200 крон/год',
    icon: 'ti-coins',
    query: 'Робота від 200 крон на годину',
  },
  { label: 'Для пар', icon: 'ti-users', query: 'Робота для пар в Чехії' },
  { label: 'Без досвіду', icon: 'ti-bolt', query: 'Робота без досвіду' },
  { label: 'Вакансії в Брно', icon: 'ti-map-pin', query: 'Вакансії в Брно' },
];

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        '👋 Привіт! Я AI-помічник Robota-CZ AI.\n\nРозкажи, яку роботу шукаєш? Підберу найкращі вакансії для тебе.\n\n✦ «хочу роботу на складі в Празі»\n✦ «потрібна робота для жінок з житлом»\n✦ «висока зарплата, Брно»',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const { getAIRecommendation } = useJobs();
  const [shownJobIds, setShownJobIds] = useState([]);
const [lastSearchQuery, setLastSearchQuery] = useState('');

const [originalBodyStyle, setOriginalBodyStyle] = useState({});

const normalizeQuery = (text) => {
  const t = text.toLowerCase().trim();
  
  // Патерни "покажи ще / інші варіанти"
  const morePatterns = [
    /^(є|є ще|ще|інші|інші варіанти|покажи ще|покажи інші|давай ще|ще варіанти|наступні|більше)[\s\?!.]*$/,
    /^(show more|next|more options)[\s\?!.]*$/i,
    /(ще (варіанти|вакансії|роботи)|інші (варіанти|вакансії)|наступні (варіанти|вакансії))/,
  ];
  
  if (morePatterns.some(p => p.test(t))) {
    return { type: 'more', query: lastSearchQuery };
  }
  
  // Патерни підтвердження / загального запиту
  const confirmPatterns = [
    /^(є|є варіанти|варіанти є|є щось|є робота)[\s\?!.]*$/,
    /^(так|ок|добре|клас|супер|зрозуміло)[\s\?!.]*$/,
  ];
  
  if (confirmPatterns.some(p => p.test(t))) {
    // Якщо є попередній запит — повторюємо пошук
    if (lastSearchQuery) {
      return { type: 'search', query: lastSearchQuery };
    }
  }
  
  return { type: 'search', query: text };
};


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ✅ ФІКС 1: Блокуємо скрол при відкритій модалці
  useEffect(() => {
    if (isOpen) {
      // Зберігаємо поточний скрол
      const scrollY = window.scrollY;
      
      // Запам'ятовуємо оригінальні стилі
      setOriginalBodyStyle({
        overflow: document.body.style.overflow,
        position: document.body.style.position,
        top: document.body.style.top,
        width: document.body.style.width,
      });
      
      // Блокуємо скрол
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${scrollY}px`;
    }
  }, [isOpen]);

  const restoreScroll = useCallback(() => {
    const scrollY = document.body.style.top;
    const currentTop = scrollY ? parseInt(scrollY, 10) * -1 : 0;
    
    // Відновлюємо оригінальні стилі (або видаляємо)
    document.body.style.overflow = originalBodyStyle.overflow || '';
    document.body.style.position = originalBodyStyle.position || '';
    document.body.style.width = originalBodyStyle.width || '';
    document.body.style.top = originalBodyStyle.top || '';
    
    // Плавно повертаємо скрол на місце
    window.scrollTo({
      top: currentTop,
      behavior: 'instant' // використовуємо instant замість smooth для уникнення перерендеру
    });
  }, [originalBodyStyle]);



  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 100) + 'px';
  };

  const handleSendMessage = async (overrideText) => {
  const text = typeof overrideText === 'string' ? overrideText : inputValue;
  if (!text.trim() || isLoading) return;

  const userMessage = text.trim();
  setInputValue('');
  if (textareaRef.current) textareaRef.current.style.height = 'auto';
  setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
  setIsLoading(true);

  try {
    const normalized = normalizeQuery(userMessage);
    const queryToUse = normalized.query || userMessage;
    
    // Зберігаємо поточний запит для "ще" наступного разу
    if (normalized.type === 'search') {
      setLastSearchQuery(queryToUse);
    }
    
    // Якщо "ще" — передаємо вже показані ID
    const idsToExclude = normalized.type === 'more' ? shownJobIds : [];
    
    // Якщо "ще" але немає попереднього запиту
    if (normalized.type === 'more' && !lastSearchQuery) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '🤔 Уточни, будь ласка, яку саме роботу шукаєш? Наприклад: "робота на складі в Празі"',
      }]);
      setIsLoading(false);
      return;
    }

    const recommendation = await getAIRecommendation(queryToUse, null, idsToExclude);
    
    // Витягуємо ID показаних вакансій з відповіді (з посилань)
    const urlRegex = /\/job\/([a-f0-9-]{36})\//g;
    const newIds = [];
    let match;
    while ((match = urlRegex.exec(recommendation)) !== null) {
      if (!shownJobIds.includes(match[1])) {
        newIds.push(match[1]);
      }
    }
    
    if (newIds.length > 0) {
      setShownJobIds(prev => [...prev, ...newIds]);
    }

    setMessages(prev => [...prev, { role: 'assistant', content: recommendation }]);
  } catch {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: '😔 Виникла помилка. Спробуй ще раз.',
    }]);
  } finally {
    setIsLoading(false);
  }
};

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const renderMessage = (content) => {
    return content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  };

  const handleQuickQuestion = (query) => {
    handleSendMessage(query);
  };

  // ✅ ФІКС 2: Правильне закриття без перезавантаження
  const handleClose = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    restoreScroll();
    setIsOpen(false);
  }, [restoreScroll]);

   useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose(e);
      }
    };
    
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleClose]);

  return (
    <>
      <style>{`
        /* ── FAB ─────────────────────────────────── */
        .ai-fab {
          position: fixed;
          bottom: 96px;
          right: 24px;
          z-index: 9998;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 20px rgba(79,70,229,0.38);
          transition: box-shadow 0.2s, transform 0.15s;
        }
        .ai-fab:hover {
          box-shadow: 0 6px 28px rgba(79,70,229,0.55);
          transform: scale(1.06);
        }
        .ai-fab svg {
          width: 26px;
          height: 26px;
          color: #fff;
        }
        .ai-fab-ping {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(79,70,229,0.45);
          animation: aiFabPing 2s cubic-bezier(0, 0, 0.2, 1) infinite;
          pointer-events: none;
        }
        @keyframes aiFabPing {
          0% {
            transform: scale(1);
            opacity: 0.6;
          }
          100% {
            transform: scale(1.8);
            opacity: 0;
          }
        }

        /* ── WINDOW (mobile first) ───────────────── */
        .ai-window {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          z-index: 9999;
          width: 100%;
          background: #fff;
          border-radius: 24px 24px 0 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 -4px 32px rgba(0, 0, 0, 0.14);
          max-height: 88vh;
        }
        @media (prefers-color-scheme: dark) {
          .ai-window {
            background: #1a1a2e;
            box-shadow: 0 -4px 32px rgba(0, 0, 0, 0.5);
          }
        }

        /* ── WINDOW (desktop ≥ 640px) ────────────── */
        @media (min-width: 640px) {
          .ai-fab {
            bottom: 120px;
            right: 28px;
          }
          .ai-window {
            bottom: 96px;
            right: 28px;
            left: auto;
            width: 440px;
            border-radius: 24px;
            box-shadow:
              0 0 0 0.5px rgba(0, 0, 0, 0.07),
              0 12px 48px rgba(0, 0, 0, 0.13),
              0 2px 10px rgba(79, 70, 229, 0.09);
            max-height: calc(100vh - 120px);
          }
        }

        /* ── DRAG HANDLE (mobile only) ───────────── */
        .ai-handle {
          display: flex;
          justify-content: center;
          padding: 10px 0 4px;
          flex-shrink: 0;
          background: #fff;
        }
        @media (prefers-color-scheme: dark) {
          .ai-handle {
            background: #1a1a2e;
          }
        }
        .ai-handle-bar {
          width: 36px;
          height: 4px;
          background: rgba(0, 0, 0, 0.12);
          border-radius: 2px;
        }
        @media (prefers-color-scheme: dark) {
          .ai-handle-bar {
            background: rgba(255, 255, 255, 0.15);
          }
        }
        @media (min-width: 640px) {
          .ai-handle {
            display: none;
          }
        }

        /* ── HEADER ──────────────────────────────── */
        .ai-header {
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          padding: 13px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }
        .ai-header-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .ai-avatar {
          width: 38px;
          height: 38px;
          background: rgba(255, 255, 255, 0.18);
          border-radius: 50%;
          border: 1.5px solid rgba(255, 255, 255, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          flex-shrink: 0;
        }
        .ai-avatar svg {
          width: 18px;
          height: 18px;
          color: #fff;
        }
        .ai-status-dot {
          width: 10px;
          height: 10px;
          background: #34d399;
          border-radius: 50%;
          position: absolute;
          bottom: -1px;
          right: -1px;
          border: 2px solid #5b4ae8;
        }
        .ai-title {
          font-size: 14px;
          font-weight: 600;
          color: #fff;
        }
        .ai-subtitle {
          font-size: 11px;
          color: rgba(255, 255, 255, 0.7);
          margin-top: 1px;
        }
        .ai-close {
          width: 30px;
          height: 30px;
          background: rgba(255, 255, 255, 0.15);
          border: none;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s;
          flex-shrink: 0;
        }
        .ai-close:hover {
          background: rgba(255, 255, 255, 0.28);
        }
        .ai-close svg {
          width: 16px;
          height: 16px;
          color: #fff;
          pointer-events: none;
        }

        /* ── MESSAGES ────────────────────────────── */
        .ai-messages {
          flex: 1;
          overflow-y: auto;
          padding: 14px 14px;
          background: #f5f5f7;
          display: flex;
          flex-direction: column;
          gap: 10px;
          scrollbar-width: thin;
          scrollbar-color: rgba(0, 0, 0, 0.1) transparent;
          min-height: 180px;
        }
        @media (prefers-color-scheme: dark) {
          .ai-messages {
            background: #12122a;
          }
        }
        .ai-messages::-webkit-scrollbar {
          width: 4px;
        }
        .ai-messages::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 2px;
        }

        .ai-row {
          display: flex;
          align-items: flex-end;
          gap: 8px;
        }
        .ai-row.user {
          flex-direction: row-reverse;
        }
        .ai-msg-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
        }
        .ai-msg-avatar.bot {
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          color: #fff;
        }
        .ai-msg-avatar.user {
          background: #eef2ff;
          color: #4f46e5;
        }
        .ai-msg-avatar.bot svg {
          width: 14px;
          height: 14px;
        }

        .ai-bubble {
          max-width: 76%;
          padding: 10px 14px;
          font-size: 13.5px;
          line-height: 1.6;
          border-radius: 18px;
        }
        .ai-bubble.bot {
          background: #fff;
          color: #1a1a2e;
          border: 0.5px solid rgba(0, 0, 0, 0.07);
          border-radius: 18px 18px 18px 4px;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
        }
        @media (prefers-color-scheme: dark) {
          .ai-bubble.bot {
            background: #1e1e38;
            color: #e8e8f0;
            border-color: rgba(255, 255, 255, 0.08);
          }
        }
        .ai-bubble.user {
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          color: #fff;
          border-radius: 18px 18px 4px 18px;
        }
        .ai-bubble a {
          color: #4f46e5;
          text-decoration: underline;
          word-break: break-all;
          font-weight: 500;
        }
        .ai-bubble a:hover {
          opacity: 0.8;
        }
        .ai-bubble.user a {
          color: #c7d2fe;
        }
        .ai-bubble strong {
          font-weight: 600;
        }
        .ai-time {
          font-size: 10px;
          color: rgba(0, 0, 0, 0.3);
          margin-top: 3px;
        }
        .ai-time.right {
          text-align: right;
        }
        @media (prefers-color-scheme: dark) {
          .ai-time {
            color: rgba(255, 255, 255, 0.25);
          }
        }

        /* ── TYPING ──────────────────────────────── */
        .ai-typing {
          display: flex;
          align-items: flex-end;
          gap: 8px;
        }
        .ai-typing-bubble {
          background: #fff;
          border: 0.5px solid rgba(0, 0, 0, 0.07);
          border-radius: 18px 18px 18px 4px;
          padding: 12px 14px;
          display: flex;
          gap: 4px;
          align-items: center;
        }
        @media (prefers-color-scheme: dark) {
          .ai-typing-bubble {
            background: #1e1e38;
            border-color: rgba(255, 255, 255, 0.08);
          }
        }
        .ai-typing-dot {
          width: 6px;
          height: 6px;
          background: #9ca3af;
          border-radius: 50%;
          animation: aiTyping 1.2s infinite;
        }
        .ai-typing-dot:nth-child(2) {
          animation-delay: 0.2s;
        }
        .ai-typing-dot:nth-child(3) {
          animation-delay: 0.4s;
        }
        @keyframes aiTyping {
          0%,
          80%,
          100% {
            transform: translateY(0);
            opacity: 0.5;
          }
          40% {
            transform: translateY(-5px);
            opacity: 1;
          }
        }

        /* ── CHIPS — mobile: horizontal scroll ───── */
        .ai-chips {
          padding: 8px 14px 10px;
          background: #fff;
          border-top: 0.5px solid rgba(0, 0, 0, 0.06);
          display: flex;
          gap: 6px;
          overflow-x: auto;
          flex-shrink: 0;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
        }
        .ai-chips::-webkit-scrollbar {
          display: none;
        }
        @media (prefers-color-scheme: dark) {
          .ai-chips {
            background: #1a1a2e;
            border-color: rgba(255, 255, 255, 0.07);
          }
        }

        /* ── CHIPS — desktop: wrap grid ──────────── */
        @media (min-width: 640px) {
          .ai-chips {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            overflow-x: visible;
            gap: 6px;
            padding: 10px 14px 12px;
          }
        }

        .ai-chip {
          padding: 6px 12px;
          background: #f3f4f6;
          border: 0.5px solid rgba(0, 0, 0, 0.07);
          border-radius: 20px;
          font-size: 12px;
          color: #374151;
          white-space: nowrap;
          cursor: pointer;
          transition:
            background 0.15s,
            color 0.15s,
            border-color 0.15s;
          flex-shrink: 0;
          font-family: inherit;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        @media (min-width: 640px) {
          .ai-chip {
            white-space: normal;
            justify-content: flex-start;
            border-radius: 12px;
            padding: 7px 12px;
          }
        }
        .ai-chip:hover {
          background: #eef2ff;
          color: #4f46e5;
          border-color: rgba(79, 70, 229, 0.25);
        }
        @media (prefers-color-scheme: dark) {
          .ai-chip {
            background: rgba(255, 255, 255, 0.07);
            color: #a0a0c0;
            border-color: rgba(255, 255, 255, 0.1);
          }
          .ai-chip:hover {
            background: rgba(79, 70, 229, 0.2);
            color: #a5b4fc;
          }
        }
        .ai-chip .ti {
          font-size: 14px;
          flex-shrink: 0;
        }

        /* ── INPUT ───────────────────────────────── */
        .ai-input-area {
          padding: 12px 14px 14px;
          background: #fff;
          border-top: 0.5px solid rgba(0, 0, 0, 0.06);
          display: flex;
          align-items: flex-end;
          gap: 8px;
          flex-shrink: 0;
        }
        @media (prefers-color-scheme: dark) {
          .ai-input-area {
            background: #1a1a2e;
            border-color: rgba(255, 255, 255, 0.07);
          }
        }
        .ai-input-inner {
          flex: 1;
          background: #f3f4f6;
          border: 0.5px solid rgba(0, 0, 0, 0.1);
          border-radius: 16px;
          display: flex;
          align-items: flex-end;
          gap: 6px;
          padding: 4px 8px 4px 14px;
          transition:
            border-color 0.15s,
            background 0.15s;
        }
        .ai-input-inner:focus-within {
          border-color: rgba(79, 70, 229, 0.4);
          background: #fff;
        }
        @media (prefers-color-scheme: dark) {
          .ai-input-inner {
            background: rgba(255, 255, 255, 0.07);
            border-color: rgba(255, 255, 255, 0.1);
          }
          .ai-input-inner:focus-within {
            background: rgba(255, 255, 255, 0.1);
            border-color: rgba(99, 102, 241, 0.4);
          }
        }
        .ai-textarea {
          flex: 1;
          border: none;
          background: transparent;
          resize: none;
          font-size: 13.5px;
          line-height: 1.5;
          color: #1a1a2e;
          padding: 7px 0;
          min-height: 36px;
          max-height: 100px;
          font-family: inherit;
          outline: none;
        }
        @media (prefers-color-scheme: dark) {
          .ai-textarea {
            color: #e8e8f0;
          }
          .ai-textarea::placeholder {
            color: rgba(255, 255, 255, 0.3);
          }
        }
        .ai-textarea::placeholder {
          color: #9ca3af;
        }

        /* ✅ ФІКС 3: Запобігаємо зуму на iPhone */
        @media (max-width: 768px) {
          .ai-textarea,
          .ai-chip,
          .ai-send,
          .ai-fab {
            font-size: 16px !important;
          }
          .ai-textarea:focus {
            font-size: 16px !important;
          }
        }

        .ai-send {
          width: 34px;
          height: 34px;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          border: none;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition:
            opacity 0.15s,
            transform 0.15s;
          flex-shrink: 0;
          margin-bottom: 1px;
        }
        .ai-send:hover:not(:disabled) {
          transform: scale(1.08);
        }
        .ai-send:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .ai-send svg {
          width: 16px;
          height: 16px;
          color: #fff;
        }
      `}</style>

      {/* FAB */}
      <AnimatePresence mode="wait">
        {!isOpen && (
          <motion.button
            key="fab"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="ai-fab"
            onClick={() => setIsOpen(true)}
            aria-label="Відкрити AI помічника"
          >
            <div className="ai-fab-ping" />
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
              />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat window */}
       <AnimatePresence mode="wait">
        {isOpen && (
          <motion.div
            key="window"
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="ai-window"
          >
            {/* drag handle — mobile only */}
            <div className="ai-handle">
              <div className="ai-handle-bar" />
            </div>

            {/* Header */}
            <div className="ai-header">
              <div className="ai-header-left">
                <div className="ai-avatar">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                  <div className="ai-status-dot" />
                </div>
                <div>
                  <div className="ai-title">AI Помічник</div>
                  <div className="ai-subtitle">Robota-CZ AI · Онлайн</div>
                </div>
              </div>
              <button
                className="ai-close"
                onClick={handleClose}
                aria-label="Закрити"
                type="button"
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Messages */}
            <div className="ai-messages">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i < 2 ? 0 : 0.05 }}
                  className={`ai-row${msg.role === 'user' ? ' user' : ''}`}
                >
                  <div
                    className={`ai-msg-avatar ${msg.role === 'user' ? 'user' : 'bot'}`}
                  >
                    {msg.role === 'user' ? (
                      'В'
                    ) : (
                      <svg
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                        />
                      </svg>
                    )}
                  </div>
                  <div>
                    <div
                      className={`ai-bubble ${msg.role === 'user' ? 'user' : 'bot'}`}
                      style={{ whiteSpace: 'pre-wrap' }}
                      dangerouslySetInnerHTML={{
                        __html:
                          msg.role === 'assistant'
                            ? renderMessage(msg.content)
                            : msg.content,
                      }}
                    />
                    <div
                      className={`ai-time${msg.role === 'user' ? ' right' : ''}`}
                    >
                      {new Date().toLocaleTimeString('uk-UA', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {msg.role === 'user' && ' · ✓✓'}
                    </div>
                  </div>
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="ai-typing"
                >
                  <div className="ai-msg-avatar bot">
                    <svg
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      style={{ width: 14, height: 14 }}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                      />
                    </svg>
                  </div>
                  <div className="ai-typing-bubble">
                    <div className="ai-typing-dot" />
                    <div className="ai-typing-dot" />
                    <div className="ai-typing-dot" />
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Кнопка "показати ще" після відповіді */}
{messages.length > 1 && lastSearchQuery && !isLoading && (
  <div style={{ padding: '4px 14px 8px', background: '#fff' }}>
    <button
      className="ai-chip"
      onClick={() => handleSendMessage('ще')}
      type="button"
      style={{ width: '100%', justifyContent: 'center' }}
    >
      <i className="ti ti-refresh" aria-hidden="true" />
      Показати ще варіанти
    </button>
  </div>
)}

            {/* Quick chips */}
            <div className="ai-chips">
              {quickQuestions.map((q, i) => (
                <button
                  key={i}
                  className="ai-chip"
                  onClick={() => handleQuickQuestion(q.query)}
                  type="button"
                >
                  <i className={`ti ${q.icon}`} aria-hidden="true" />
                  {q.label}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="ai-input-area">
              <div className="ai-input-inner">
                <textarea
                  ref={textareaRef}
                  className="ai-textarea"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    autoResize();
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Напишіть, що шукаєте..."
                  rows={1}
                />
              </div>
              <button
                className="ai-send"
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                aria-label="Надіслати"
                type="button"
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIAssistant;
