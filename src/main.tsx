import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/michroma';
import '@fontsource-variable/manrope';
import '@fontsource/share-tech-mono';
import './styles/tokens.css';
import './styles/globals.css';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
