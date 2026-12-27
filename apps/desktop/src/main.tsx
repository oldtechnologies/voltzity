import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider, Logger, setRuntimeEnv } from '@voltzity/ui';
import App from './App';
import '@voltzity/ui/styles.css';
import './index.css';

setRuntimeEnv(import.meta.env);

if (typeof document !== 'undefined') {
  document.documentElement.classList.add('voltz-desktop-shell');
  document.body.classList.add('voltz-desktop-shell');
}

// Stream frontend diagnostic logs to native rolling log file
Logger.setSink((level, module, message) => {
  import('@tauri-apps/api/core')
    .then(({ invoke }) => {
      invoke('write_frontend_log', { level, module, message }).catch(() => {});
    })
    .catch(() => {});
});

// Global error handlers to capture crash diagnostics
window.addEventListener('error', (event) => {
  Logger.error(
    'WindowError',
    `${event.message} at ${event.filename}:${event.lineno}:${event.colno}\nStack: ${event.error?.stack || 'none'}`
  );
});

window.addEventListener('unhandledrejection', (event) => {
  Logger.error('UnhandledRejection', `${event.reason?.stack || event.reason}`);
});

Logger.info('Bootstrap', 'Voltzity Desktop frontend initialized');

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    Logger.error('ReactBoundary', `Fatal UI Render Error: ${error.message}\nComponent Stack: ${info.componentStack}\nError Stack: ${error.stack}`);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: '#f87171', backgroundColor: '#0f172a', height: '100vh', fontFamily: 'monospace' }}>
          <h1 style={{ fontSize: 24, fontWeight: 'bold' }}>UI Render Error Encountered</h1>
          <pre style={{ marginTop: 20, whiteSpace: 'pre-wrap', fontSize: 13 }}>{this.state.error?.stack || this.state.error?.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
