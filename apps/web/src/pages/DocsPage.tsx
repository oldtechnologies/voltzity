import React from 'react';
import { DocsSidebar, type DocsNavItem } from '../components/DocsSidebar';
import { SITE_CONFIG } from '../config/site';

const DOCS_NAV: readonly DocsNavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'platforms', label: 'Devices & Platforms' },
  { id: 'experience', label: 'Experience' },
  { id: 'install-macos', label: 'Install on macOS' },
  { id: 'install-windows', label: 'Install on Windows' },
  { id: 'install-linux', label: 'Install on Linux' },
  { id: 'install-mobile', label: 'Install on Mobile' },
  { id: 'vitals', label: 'Live Vitals' },
  { id: 'hibernation', label: 'App Hibernation' },
  { id: 'cleanup', label: 'Storage Cleanup' },
  { id: 'autopilot', label: 'Auto-Pilot & Pro' },
  { id: 'lan-sync', label: 'Mobile Sync' },
  { id: 'extension', label: 'Browser Extension' },
  { id: 'privacy', label: 'Privacy & Account' },
  { id: 'support', label: 'Troubleshooting & Support' },
];

const PLATFORM_MATRIX = [
  {
    platform: 'macOS (Apple Silicon)',
    devices: 'Macs with M1, M2, M3, or M4 chips',
    status: 'Available',
    features: 'Vitals, menu bar monitor, app pause/resume, battery health, safe cleanup',
  },
  {
    platform: 'macOS (Intel)',
    devices: 'Intel-based Macs',
    status: 'Available',
    features: 'Vitals, menu bar monitor, app pause/resume, battery health, safe cleanup',
  },
  {
    platform: 'Windows',
    devices: '64-bit Windows PCs & laptops',
    status: 'Available',
    features: 'Vitals, storage cleaner, system tray; app pause coming soon',
  },
  {
    platform: 'Linux',
    devices: '64-bit desktop distributions',
    status: 'Available',
    features: 'Vitals, app pause/resume, storage cleaner',
  },
  {
    platform: 'Android Companion',
    devices: 'Phones & tablets',
    status: 'Available',
    features: 'Device vitals, cache cleanup, Wi-Fi remote control for Desktop',
  },
  {
    platform: 'iOS Companion',
    devices: 'iPhone & iPad',
    status: 'Coming soon',
    features: 'Planned for a future release',
  },
  {
    platform: 'Browser Extension',
    devices: 'Chrome, Brave, Edge, Arc, Firefox',
    status: 'Available',
    features: 'Puts idle browser tabs to sleep while protecting audio and pinned tabs',
  },
] as const;

export const DocsPage: React.FC = () => (
  <div className="container docs-layout">
    <DocsSidebar items={DOCS_NAV} />

    <div className="docs-content">
      <div id="overview" style={{ scrollMarginTop: 88 }}>
        <h1>Documentation</h1>
        <p className="docs-lead">
          A straightforward guide to installing and using Voltzity across your computer, phone, and browser so your devices stay fast, cool, and clutter-free.
        </p>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-card__label">Devices</div>
            <div className="stat-card__value">Desktop &amp; Mobile</div>
            <p className="stat-card__sub">macOS, Windows, Linux, Android, and iOS soon</p>
          </div>
          <div className="stat-card">
            <div className="stat-card__label">Privacy</div>
            <div className="stat-card__value">Local-First</div>
            <p className="stat-card__sub">System stats stay on your device by default</p>
          </div>
          <div className="stat-card">
            <div className="stat-card__label">Safety</div>
            <div className="stat-card__value">Trash First</div>
            <p className="stat-card__sub">Preview before cleanup; recover files anytime</p>
          </div>
        </div>
      </div>

      <section id="platforms" className="docs-section">
        <h2>Devices &amp; Platform Support</h2>
        <p>
          Voltzity works across everyday laptops, desktops, phones, and browsers with one consistent layout. Every supported device is listed below along with what is available today.
        </p>
        <div className="table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Platform</th>
                <th>Supported Devices</th>
                <th>Status</th>
                <th>What You Can Do</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_MATRIX.map((row) => (
                <tr key={row.platform}>
                  <td>{row.platform}</td>
                  <td>{row.devices}</td>
                  <td>{row.status}</td>
                  <td>{row.features}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="experience" className="docs-section">
        <h2>Experience</h2>
        <p>
          Voltzity is designed to stay quiet in the background and give you clear answers in seconds without technical clutter:
        </p>
        <ul>
          <li><strong>Lightweight feel:</strong> Starts quickly and uses minimal battery and memory while monitoring your device.</li>
          <li><strong>Light, Dark &amp; System themes:</strong> Automatically follows your device appearance or lets you switch manually anytime.</li>
          <li><strong>Menu bar access (macOS):</strong> Closing the window keeps Voltzity tucked in your menu bar for instant battery and memory glances.</li>
          <li><strong>Quick search:</strong> Jump straight to any section or setting with the built-in command palette.</li>
          <li><strong>Same controls everywhere:</strong> Desktop and Mobile share the same clean Vitals, Cleanup, Auto-Pilot, and Settings layout.</li>
        </ul>
      </section>

      <section id="install-macos" className="docs-section">
        <h2>Install on macOS</h2>
        <p>
          Download the Apple Silicon installer for M1-M4 Macs or the Intel installer for older Macs from{' '}
          <a href={SITE_CONFIG.latestReleaseUrl} target="_blank" rel="noopener noreferrer">GitHub Releases</a>. Open the downloaded installer and drag Voltzity into your Applications folder, then launch it from Applications or Spotlight. If macOS asks for confirmation on first open, right-click Voltzity, choose Open, and confirm once.
        </p>
      </section>

      <section id="install-windows" className="docs-section">
        <h2>Install on Windows</h2>
        <p>
          Download either the standard setup installer or the MSI package for Windows (64-bit) from{' '}
          <a href={SITE_CONFIG.latestReleaseUrl} target="_blank" rel="noopener noreferrer">GitHub Releases</a>. Double-click the file, follow the short setup wizard, and launch Voltzity from the Start menu or system tray.
        </p>
      </section>

      <section id="install-linux" className="docs-section">
        <h2>Install on Linux</h2>
        <p>
          Choose the package that matches your distribution from{' '}
          <a href={SITE_CONFIG.latestReleaseUrl} target="_blank" rel="noopener noreferrer">GitHub Releases</a>. Use the Debian package for Ubuntu/Debian, the RPM package for Fedora/RHEL, or the portable AppImage to run Voltzity on any 64-bit desktop without installing system-wide.
        </p>
      </section>

      <section id="install-mobile" className="docs-section">
        <h2>Install on Android &amp; iOS</h2>
        <p>
          On Android, download the latest installer file from{' '}
          <a href={SITE_CONFIG.latestReleaseUrl} target="_blank" rel="noopener noreferrer">GitHub Releases</a> and open it to install - Google Play Store availability is coming soon. On iOS, Voltzity Companion is currently coming soon.
        </p>
      </section>

      <section id="vitals" className="docs-section">
        <h2>Live Vitals</h2>
        <p>
          Open the Vitals tab to check how hard your device is working at any moment:
        </p>
        <ul>
          <li><strong>Battery &amp; Power:</strong> View charge level, charging status, battery health, cycle count, temperature, and live power draw.</li>
          <li><strong>Memory:</strong> See how much memory is in use and reclaim unused cache space in one click.</li>
          <li><strong>CPU:</strong> Track overall processor load and see which apps are using the most power.</li>
          <li><strong>Network:</strong> Monitor live upload and download speeds along with total data transferred.</li>
        </ul>
      </section>

      <section id="hibernation" className="docs-section">
        <h2>App Hibernation</h2>
        <p>
          Pause heavy apps you are not currently using so they stop draining battery and slowing down your computer - without closing windows or losing your open work. Click Resume whenever you want to pick up right where you left off.
        </p>
        <div className="callout">
          <p><strong>Always safe:</strong> Essential system apps, video calls, and your own pinned favorites in Settings are automatically protected and cannot be paused.</p>
        </div>
      </section>

      <section id="cleanup" className="docs-section">
        <h2>Storage Cleanup</h2>
        <p>
          Find what is filling up your drive and clear space safely without risking important personal files:
        </p>
        <ul>
          <li><strong>Safe cache &amp; junk cleanup:</strong> Clears temporary browser files, leftover logs, and outdated build caches.</li>
          <li><strong>Duplicate finder:</strong> Spots exact duplicate files so you can keep one copy and remove the extras.</li>
          <li><strong>Visual disk map:</strong> Shows your largest folders at a glance so you can spot big files quickly.</li>
          <li><strong>Dry-run preview &amp; Trash safety:</strong> Preview how much space you will free first - removed items go straight to your Trash so you can always undo.</li>
        </ul>
      </section>

      <section id="autopilot" className="docs-section">
        <h2>Auto-Pilot &amp; Pro</h2>
        <p>
          Every manual tool in Voltzity is free forever. Upgrading to Pro adds hands-free Auto-Pilot rules for battery, memory, idle apps, and storage, plus a Global App Sleep Policy and local cleanup history so your device stays fast automatically. You can cancel anytime inside Settings.
        </p>
      </section>

      <section id="lan-sync" className="docs-section">
        <h2>Mobile Sync</h2>
        <p>
          Connect your phone and computer over the same Wi-Fi network to check vitals and trigger quick cleanups from across the room. Open the Sync tab on both devices, enter the temporary 6-digit pairing PIN (or sign in with the same account), and disconnect anytime with one tap.
        </p>
      </section>

      <section id="extension" className="docs-section">
        <h2>Browser Extension</h2>
        <p>
          The Voltzity browser extension works with Chrome, Brave, Edge, Arc, and Firefox. It quietly puts inactive browser tabs to sleep to free memory while always keeping pinned tabs and tabs playing audio active.
        </p>
      </section>

      <section id="privacy" className="docs-section">
        <h2>Privacy &amp; Optional Account</h2>
        <p>
          You can use Voltzity without creating an account - all system checks and cleanups happen directly on your device. If you choose to sign in with email, Google, or Facebook to sync your preferences, your data is kept private and protected. Read our <a href="/privacy">Privacy Policy</a>, <a href="/terms">Terms of Service</a>, or <a href="/delete-account">Account Deletion</a> guide for details.
        </p>
      </section>

      <section id="support" className="docs-section">
        <h2>Troubleshooting &amp; Support</h2>
        <p>
          If an app stays paused, click Resume inside Voltzity (or close and reopen that app). For macOS first-launch warnings, right-click Voltzity in Applications and choose Open. Need a hand? Visit the <a href="/support">Support page</a> or email <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>.
        </p>
      </section>
    </div>
  </div>
);
