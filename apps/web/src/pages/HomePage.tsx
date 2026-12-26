import React from 'react';
import { Activity, Trash2, Bot, Zap, ShieldCheck, Lock } from 'lucide-react';
import { HeroSection } from '../components/HeroSection';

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

const WHY_VOLTZITY = [
  {
    title: 'Lightweight & Native',
    description:
      'Built for speed with a tiny footprint, so monitoring your device never slows it down or drains your battery.',
    icon: Zap,
  },
  {
    title: 'Safe by Default',
    description:
      'Essential system apps stay protected, cleanup shows a preview first, and removed files go straight to Trash so you can undo anytime.',
    icon: ShieldCheck,
  },
  {
    title: 'Private & Open Source',
    description:
      'All system stats stay on your device with no account required. Review the source openly on GitHub anytime.',
    icon: Lock,
  },
] as const;

export const HomePage: React.FC = () => (
  <>
    <HeroSection />

    <section id="features" className="section">
      <div className="container">
        <h2 className="section-heading">Features</h2>
        <p className="section-lead">
          Same simple controls across Desktop and Mobile - safe by default with strict system whitelists and OS Trash recovery.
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

    <section id="why-voltzity" className="section section--bottom">
      <div className="container">
        <h2 className="section-heading">Why Voltzity</h2>
        <p className="section-lead">
          Simple, trustworthy optimization built for everyday laptops, desktops, and phones.
        </p>

        <div className="card-grid-3">
          {WHY_VOLTZITY.map(({ title, description, icon: Icon }) => (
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
  </>
);
