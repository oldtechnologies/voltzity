import React from 'react';
import { SITE_CONFIG } from '../config/site';

export const PrivacyPage: React.FC = () => (
  <section className="doc-page">
    <div className="container">
      <div className="doc-page__header">
        <h1>Privacy Policy</h1>
        <p className="doc-page__meta">
          Effective date: December 26, 2026 · Operator: {SITE_CONFIG.company} (voltzity.com)
        </p>
      </div>

      <article className="doc-surface">
        <h2>1. Data We Process</h2>
        <ul>
          <li><strong>Local system telemetry:</strong> CPU, memory, battery, network, and storage metrics stay on your device unless you enable LAN Sync with your own mobile device over local Wi-Fi.</li>
          <li><strong>Account data (optional):</strong> If you sign in via email, Google, or Facebook, our Cloudflare Workers API and D1 database store your UID, name, username, email, email verification status, and synced preferences (device metadata, Auto-Pilot rules, optimization logs).</li>
          <li><strong>Browser extension:</strong> Requests only minimal Manifest V3 permissions (<code>tabs</code>, <code>storage</code>, <code>alarms</code>, <code>nativeMessaging</code>) to discard idle tabs locally. No browsing history is sent to our servers.</li>
        </ul>

        <h2>2. Third-Party Services</h2>
        <p>
          We use Cloudflare Workers and D1 for optional sign-in, cloud sync, and serving <code>voltzity.com</code>, Brevo to send one-time email verification codes for custom email sign-ups, and Google/Facebook OAuth only if you choose social sign-in. We do not sell your personal data.
        </p>

        <h2>3. Your Choices &amp; Deletion</h2>
        <p>
          You can use Voltzity locally without an account. To request account or data deletion, email{' '}
          <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a> or visit our <a href="/delete-account">Account Deletion page</a>.
        </p>

        <h2>4. Contact</h2>
        <p>Questions: <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></p>
      </article>
    </div>
  </section>
);

export const TermsPage: React.FC = () => (
  <section className="doc-page">
    <div className="container">
      <div className="doc-page__header">
        <h1>Terms of Service</h1>
        <p className="doc-page__meta">
          Effective date: December 26, 2026 · Operator: {SITE_CONFIG.company} (voltzity.com)
        </p>
      </div>

      <article className="doc-surface">
        <h2>1. License</h2>
        <p>
          Voltzity&apos;s open-source Free core is licensed under the{' '}
          <a href={SITE_CONFIG.licenseUrl} target="_blank" rel="noopener noreferrer">
            GNU General Public License v3.0
          </a>
          . Commercial, Pro, and App Store builds are distributed separately by {SITE_CONFIG.company}.
        </p>

        <h2>2. Safe Use</h2>
        <p>
          Voltzity includes process whitelists and OS Trash protections, but you remain responsible for reviewing cleanup targets and maintaining backups before removing files or suspending processes.
        </p>

        <h2>3. Disclaimer &amp; Liability</h2>
        <p>
          The software is provided &quot;as is&quot; without warranty of any kind. To the maximum extent permitted by law, {SITE_CONFIG.company} is not liable for indirect or consequential damages arising from use of the software.
        </p>

        <h2>4. Contact</h2>
        <p>Questions: <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></p>
      </article>
    </div>
  </section>
);

export const DeleteAccountPage: React.FC = () => (
  <section className="doc-page">
    <div className="container">
      <div className="doc-page__header">
        <h1>Delete Your Voltzity Account &amp; Data</h1>
        <p className="doc-page__meta">
          Operator: {SITE_CONFIG.company} (voltzity.com)
        </p>
      </div>

      <article className="doc-surface">
        <h2>How to Request Deletion</h2>
        <p>
          Send an email from your registered email address to{' '}
          <a href={`mailto:${SITE_CONFIG.email}?subject=Voltzity%20Account%20Deletion%20Request`}>
            {SITE_CONFIG.email}
          </a>{' '}
          with the subject <strong>&quot;Voltzity Account Deletion Request&quot;</strong>.
        </p>

        <h2>What Gets Deleted</h2>
        <ul>
          <li>Your Voltzity account (email, UID, linked Google/Facebook providers, session tokens).</li>
          <li>Your profile, registered devices, Auto-Pilot rules, and optimization logs stored in Cloudflare D1.</li>
        </ul>

        <h2>Retention &amp; Timeline</h2>
        <p>
          Deletion requests are processed within <strong>7 business days</strong>. Local data stored on your device is removed immediately when you uninstall the app. Certain billing or legal records, if applicable, may be retained as required by law.
        </p>
      </article>
    </div>
  </section>
);
