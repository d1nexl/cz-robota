export const ASK_ROBIK = 'ask-robik';

// Помічник вантажиться трохи згодом за сторінку. Запитання, поставлене раніше, чекає на нього
let ready = false;
let early = null;

export function takeEarlyQuestion() {
  const question = early;
  ready = true;
  early = null;
  return question;
}

// Відкриває чат помічника з будь-якої сторінки. Текст відразу йде як запитання
export function askRobik(text = '') {
  if (!ready) early = text;
  else window.dispatchEvent(new CustomEvent(ASK_ROBIK, { detail: text }));
}
