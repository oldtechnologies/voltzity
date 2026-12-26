import React from 'react';
import { PricingTable } from '../components/PricingTable';

interface PricingPageProps {
  onNavigate?: (path: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onNavigate }) => (
  <section className="doc-page">
    <div className="container">
      <div className="doc-page__header">
        <h1>Pricing</h1>
        <p className="doc-page__meta">
          Every core tool for monitoring, pausing background apps, and safely clearing storage stays free forever. Upgrade to Pro only if you want hands-free automation and Wi-Fi Mobile Sync across your devices.
        </p>
      </div>
      <PricingTable onNavigate={onNavigate} />
    </div>
  </section>
);
