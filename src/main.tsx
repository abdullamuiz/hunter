import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/play/400.css';
import '@fontsource/play/700.css';
import '@fontsource-variable/manrope';
import '@fontsource/share-tech-mono';
import './styles/tokens.css';
import './styles/globals.css';
import './styles/coach.css';
import { App } from './App';
import { applyTheme, watchSystemTheme } from './lib/theme';

applyTheme();
watchSystemTheme();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
