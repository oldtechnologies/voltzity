import React from 'react';
import { Star, GitPullRequest } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { OsDownloadButton } from './OsDownloadButton';

/**
 * Clean single-column hero: Star + Contribute row above Download + dropdown row.
 */
export const HeroSection: React.FC = () => {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-content">
          <h1>Stop slowdowns before they start.</h1>

          <p>
            Reclaim gigabytes of RAM and storage in one click, pause battery-draining background apps without losing your work, and keep your devices cool all day. Available for macOS, Windows, Linux, and Android - iOS coming soon.
          </p>

          <div className="hero-cta-stack">
            <div className="hero-cta-row">
              <a
                href={SITE_CONFIG.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="primary-btn primary-btn--contained"
              >
                <Star size={16} />
                <span>Star</span>
              </a>
              <a
                href={SITE_CONFIG.contributingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="primary-btn primary-btn--outlined"
              >
                <GitPullRequest size={16} />
                <span>Contribute</span>
              </a>
            </div>

            <OsDownloadButton />
          </div>
        </div>
      </div>
    </section>
  );
};
