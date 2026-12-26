import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import '@fontsource-variable/wix-madefor-display';
import './index.css';

import { registerSW } from 'virtual:pwa-register';

registerSW({
  immediate: true,
  onNeedRefresh() {
    if (confirm('Доступна нова версія Robota-CZ. Оновити?')) {
      window.location.reload();
    }
  },
  onOfflineReady() {
    console.log('Robota-CZ готовий працювати офлайн');
  },
});

// Після нової версії сайту старі файли зникають із сервера.
// Якщо відкрита вкладка їх просить, перезавантажуємо її, але не частіше разу на хвилину
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('reloaded_at'));
  if (Date.now() - last < 60000) return;
  event.preventDefault();
  sessionStorage.setItem('reloaded_at', String(Date.now()));
  window.location.reload();
});

// Після оновлення сторінки списку під панеллю вже немає,
// тож оголошення відкриваємо звичайною сторінкою
if (window.history.state?.usr?.backgroundLocation) {
  window.history.replaceState({ ...window.history.state, usr: null }, '');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  // <React.StrictMode>
  <App />,
  // </React.StrictMode>
);
