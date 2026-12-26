import React from 'react';
import { SITE_CONFIG } from '../config/site';

export const SupportPage: React.FC = () => (
  <section className="doc-page">
    <div className="container">
      <div className="doc-page__header">
        <h1>Support</h1>
        <p className="doc-page__meta">
          Need help with Voltzity? Reach out through any of the channels below.
        </p>
      </div>

      <div className="support-grid">
        <div className="support-card">
          <h2>Bug Reports</h2>
          <p>
            Found a crash or unexpected behavior? Open an issue on GitHub with your OS version and steps to reproduce.
          </p>
          <a
            href={SITE_CONFIG.issuesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-btn primary-btn--contained full-width"
          >
            Report
          </a>
        </div>

        <div className="support-card">
          <h2>Email Support</h2>
          <p>
            For billing, account deletion, or general inquiries, email our team directly and we will respond within 72 hours.
          </p>
          <a
            href={`mailto:${SITE_CONFIG.email}?subject=Voltzity%20Support`}
            className="primary-btn primary-btn--outlined full-width"
          >
            Email Us
          </a>
        </div>

        <div className="support-card">
          <h2>Security Reports</h2>
          <p>
            Please do not open public issues for security vulnerabilities. Review our private disclosure policy before reporting.
          </p>
          <a
            href={SITE_CONFIG.securityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-btn primary-btn--outlined full-width"
          >
            Security
          </a>
        </div>
      </div>
    </div>
  </section>
);
