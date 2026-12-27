import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary, ThemeProvider, setRuntimeEnv } from '@voltzity/ui';
import App from './App';
import '@voltzity/ui/styles.css';
import './index.css';

setRuntimeEnv(import.meta.env);

if (typeof document !== 'undefined') {
  document.documentElement.classList.add('voltz-desktop-shell');
  document.body.classList.add('voltz-desktop-shell');
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary scope="MobileRoot">
      <ThemeProvider defaultTheme="system">
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
