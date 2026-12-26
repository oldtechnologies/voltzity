import React from 'react';
import { Activity, Trash2, Bot } from 'lucide-react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PricingTable } from './components/PricingTable';
import { Footer } from './components/Footer';

const PRODUCT_PILLARS = [
  {
    title: 'Vitals (Free)',
    description:
      'Track Battery health, CPU load, Memory pressure, and Network speed. Pause or resume power-hungry apps in one click.',
    icon: Activity,
  },
  {
    title: 'Cleanup (Free)',
    description:
      'Hibernate idle background apps, inspect disk usage visually, and move safe-to-remove caches to Trash without breaking apps.',
    icon: Trash2,
  },
  {
    title: 'Auto Pilot & Sync (Pro)',
    description:
      'Set automatic battery, memory, and Global App Sleep rules, and monitor or control your computer from your phone over Wi-Fi.',
    icon: Bot,
  },
] as const;

/**
 * Root Voltzity web landing page aligned with the OldTech / Sifony / Locution spec.
 */
export const App: React.FC = () => {
  return (
    <div className="site-shell">
      <Header />

      <main className="site-main">
        <HeroSection />

        <section id="features" className="section">
          <div className="container">
            <h2 className="section-heading">Features</h2>
            <p className="section-lead">
              Same simple controls across Desktop and Mobile — safe by default with strict system whitelists and OS Trash recovery.
            </p>

            <div className="card-grid-3">
              {PRODUCT_PILLARS.map(({ title, description, icon: Icon }) => (
                <div key={title} className="card">
                  <div className="card-icon-box">
                    <Icon size={18} />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <PricingTable />
      </main>

      <Footer />
    </div>
  );
};

export default App;
