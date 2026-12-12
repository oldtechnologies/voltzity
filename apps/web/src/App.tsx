import React from 'react';
import { HeroSection } from './components/HeroSection';
import { InteractiveDemoHud } from './components/InteractiveDemoHud';
import { PricingTable } from './components/PricingTable';
import { GitHubReleaseStats } from './components/GitHubReleaseStats';
import { useTheme, VoltLogo } from '@voltzity/ui';
import { Sun, Moon, Github } from 'lucide-react';

/**
 * Root Voltzity web landing page component.
 *
 * @returns Full-page landing layout with hero, interactive demo, pricing, and release stats.
 */
export const App: React.FC = () => {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#06080a] text-slate-100 flex flex-col font-sans selection:bg-volt-400 selection:text-black">
      {/* Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-50 px-6 py-4 bg-black/40 backdrop-blur-xl border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <VoltLogo size={32} withGlow />
          <span className="font-extrabold text-base tracking-wider text-white">VOLTZITY</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-400">
          <a href="#demo" className="hover:text-white transition-colors">Live Demo</a>
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a href="https://github.com/voltzity/voltzity" target="_blank" rel="noreferrer" className="hover:text-white transition-colors flex items-center gap-1">
            <Github className="w-4 h-4" />
            GitHub
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-xl glass-pill text-slate-400 hover:text-white transition-colors"
            title="Toggle Theme"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-volt-400" /> : <Moon className="w-4 h-4 text-emerald-500" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <HeroSection />

        <div id="demo" className="py-16 px-4">
          <InteractiveDemoHud />
        </div>

        <PricingTable />

        <GitHubReleaseStats />
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-white/10 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>© 2026 Voltzity (voltzity.com). Built with Rust & Tauri v2. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <a href="https://github.com/voltzity/voltzity" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub</a>
            <a href="https://github.com/voltzity/voltzity/releases" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Releases</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pro License</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
