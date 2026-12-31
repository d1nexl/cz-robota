const KEY = 'visitor_id';
let memory = null;

// Випадковий номер браузера для лічильника переглядів. Сховище буває закрите, тоді тримаємо його в пам'яті
export function getVisitorId() {
  try {
    memory = localStorage.getItem(KEY) || memory;
  } catch {
    // Сховище закрите налаштуваннями браузера
  }
  if (!memory) {
    memory = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      localStorage.setItem(KEY, memory);
    } catch {
      // Немає місця або доступу
    }
  }
  return memory;
}
