import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import '@fontsource-variable/wix-madefor-display';
import './index.css';
import 'flag-icons/css/flag-icons.css';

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
