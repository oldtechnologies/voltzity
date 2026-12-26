import React, { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { DocsPage } from './pages/DocsPage';
import { SupportPage } from './pages/SupportPage';
import { DeleteAccountPage, PrivacyPage, TermsPage } from './pages/LegalPages';

function normalizePath(raw: string): string {
  const cleaned = raw.replace(/\.html$/i, '').replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

/**
 * Root Voltzity web shell with lightweight client-side routing (zero extra deps).
 */
export const App: React.FC = () => {
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRaw: string) => {
    const next = normalizePath(nextRaw);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    setPath(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  let content: React.ReactNode;
  switch (path) {
    case '/docs':
      content = <DocsPage />;
      break;
    case '/support':
      content = <SupportPage />;
      break;
    case '/privacy':
      content = <PrivacyPage />;
      break;
    case '/terms':
      content = <TermsPage />;
      break;
    case '/delete-account':
      content = <DeleteAccountPage />;
      break;
    default:
      content = <HomePage />;
      break;
  }

  return (
    <div className="site-shell">
      <Header currentPath={path} onNavigate={navigate} />
      <main className="site-main">{content}</main>
      <Footer onNavigate={navigate} />
    </div>
  );
};

export default App;
