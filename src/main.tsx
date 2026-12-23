import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';
import { initInstallPromptListener } from './pwa/installPrompt.js';
import { registerServiceWorker } from './pwa/registerSW.js';

initInstallPromptListener();
registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
