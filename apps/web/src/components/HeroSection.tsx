import React from 'react';
import { VoltLogo } from '@voltzity/ui';
import { SITE_CONFIG } from '../config/site';
import { OsDownloadButton } from './OsDownloadButton';

/**
 * Two-column hero matching the OldTech / Sifony / Locution layout spec.
 */
export const HeroSection: React.FC = () => {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="badge">{SITE_CONFIG.version} · Open-Core GPLv3</span>

          <h1>Stop slowdowns before they start.</h1>

          <p>
            Reclaim gigabytes of RAM and storage in one click, pause battery-draining background apps without losing your work, and keep your devices cool all day.
          </p>

          <div className="hero-actions">
            <OsDownloadButton />
            <a
              href={SITE_CONFIG.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="primary-btn primary-btn--outlined"
            >
              View on GitHub
            </a>
          </div>

          <p className="hero-note">
            macOS, Windows, Linux &amp; Android available now · iOS coming soon
          </p>
        </div>

        <div className="hero-media">
          <div className="hero-emblem-card">
            <VoltLogo size={180} />
          </div>
        </div>
      </div>
    </section>
  );
};
