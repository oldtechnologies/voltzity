import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider } from '@voltzity/ui';
import App from './App';
import '@voltzity/ui/styles.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="dark">
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
