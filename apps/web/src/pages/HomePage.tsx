import React from 'react';
import { Activity, Trash2, Bot } from 'lucide-react';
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

const COMPARISON_ROWS = [
  {
    feature: 'App footprint & memory usage',
    voltzity: 'Tiny native binary',
    cleaners: 'Heavy background agents',
    monitors: 'High RAM (Electron-based)',
  },
  {
    feature: 'Core vitals & safe cleanup price',
    voltzity: 'Free forever (open core)',
    cleaners: 'Paid subscription required',
    monitors: 'Freemium or one-time fee',
  },
  {
    feature: 'File deletion safety',
    voltzity: 'Preview + OS Trash recovery',
    cleaners: 'Often deletes permanently',
    monitors: 'No built-in cleanup',
  },
  {
    feature: 'Pause apps without losing work',
    voltzity: 'Yes (protected whitelists)',
    cleaners: 'Force-quits open apps',
    monitors: 'View only',
  },
  {
    feature: 'Account required',
    voltzity: 'No (100% local by default)',
    cleaners: 'Often required',
    monitors: 'Varies',
  },
  {
    feature: 'Open source transparency',
    voltzity: 'Yes (GPLv3 core)',
    cleaners: 'Closed source',
    monitors: 'Usually closed source',
  },
] as const;

export const HomePage: React.FC = () => (
  <>
    <HeroSection />

    <section id="preview" className="section">
      <div className="container">
        <div className="demo-grid">
          <div className="demo-frame demo-frame--desktop">
            <video
              src="/videos/desktop-demo.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-label="Voltzity Desktop live demo"
            />
          </div>
          <div className="demo-frame demo-frame--mobile">
            <video
              src="/videos/mobile-demo.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-label="Voltzity Mobile live demo"
            />
          </div>
        </div>
      </div>
    </section>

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
          See how Voltzity compares to typical paid cleaners and heavy desktop monitors.
        </p>

        <div className="table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Voltzity</th>
                <th>Typical Cleaners</th>
                <th>Heavy Monitors</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td className="compare-highlight">{row.voltzity}</td>
                  <td>{row.cleaners}</td>
                  <td>{row.monitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </>
);
