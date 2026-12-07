import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { LanguageProvider } from './i18n.jsx';
import './styles/base.css';
import './styles/events.css';
import './styles/ticket.css';
import './styles/sports.css';
import './styles/app.css';
import './styles/theme.css';
import './styles/info-pages.css';
import './styles/light-mode.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider><App /></LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
