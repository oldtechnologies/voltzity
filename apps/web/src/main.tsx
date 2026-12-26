import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary, ThemeProvider } from '@voltzity/ui';
import App from './App';
import '@voltzity/ui/styles.css';
import './styles/site.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary scope="WebRoot">
      <ThemeProvider defaultTheme="system" storageKey="voltzity-web-theme">
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
