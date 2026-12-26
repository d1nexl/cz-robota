import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import '@fontsource-variable/onest';
import '@fontsource-variable/unbounded';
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

ReactDOM.createRoot(document.getElementById('root')).render(
  // <React.StrictMode>
  <App />,
  // </React.StrictMode>
);
