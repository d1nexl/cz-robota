export const ASK_ROBIK = 'ask-robik';

// Відкриває чат помічника з будь-якої сторінки. Текст відразу йде як запитання
export const askRobik = (text = '') => window.dispatchEvent(new CustomEvent(ASK_ROBIK, { detail: text }));
