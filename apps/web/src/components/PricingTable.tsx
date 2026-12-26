import React, { useState } from 'react';
import { Check } from 'lucide-react';

const FREE_FEATURES = [
  'Full Vitals dashboard (Battery, CPU, Memory, Network)',
  '1-click Memory relief and inactive cache cleanup',
  'Pause, Resume, and Hibernate running apps',
  'Safe Storage & App leftover cleaner (moves to Trash)',
  'Visual Sunburst storage breakdown',
  'Light, Dark, and System themes on Desktop & Mobile',
] as const;

const PRO_FEATURES = [
  'Everything included in Free',
  'Auto Pilot rules for Battery, Memory, Apps, and Storage',
  'Global App Sleep Policy (Smart 15m / Aggressive / Never)',
  'Scheduled background cleanup & memory protection',
  'Mobile Sync: monitor and optimize over local Wi-Fi',
  'Cancel anytime directly in app Settings',
] as const;

interface PricingTableProps {
  onNavigate?: (path: string) => void;
}

/**
 * Subscription pricing section matching the OldTech / Sifony / Locution card & button spec.
 */
export const PricingTable: React.FC<PricingTableProps> = ({ onNavigate }) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const goHome = () => {
    if (onNavigate) {
      onNavigate('/');
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div id="pricing">
      <div className="pricing-toolbar">
        <div className="billing-toggle" role="tablist" aria-label="Billing cycle">
          <button
            type="button"
            role="tab"
            aria-selected={billingCycle === 'monthly'}
            onClick={() => setBillingCycle('monthly')}
            className={`billing-toggle__btn ${
              billingCycle === 'monthly' ? 'billing-toggle__btn--active' : ''
            }`}
          >
            Monthly ($0.99)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={billingCycle === 'yearly'}
            onClick={() => setBillingCycle('yearly')}
            className={`billing-toggle__btn ${
              billingCycle === 'yearly' ? 'billing-toggle__btn--active' : ''
            }`}
          >
            Yearly ($9.99 · -16%)
          </button>
        </div>
      </div>

      <div className="card-grid-2">
        <div className="card pricing-card">
          <div>
            <div className="pricing-card__top">
              <h3>Free</h3>
            </div>
            <div className="pricing-card__price">
              $0 <span>/ forever</span>
            </div>
            <p>
              Full manual control over Battery, CPU, Memory, Network, Apps, and Storage cleanup.
            </p>
            <ul className="feature-list">
              {FREE_FEATURES.map((feat) => (
                <li key={feat}>
                  <Check size={16} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={goHome}
            className="primary-btn primary-btn--outlined full-width"
          >
            Download Free
          </button>
        </div>

        <div className="card card--highlight pricing-card">
          <div>
            <div className="pricing-card__top">
              <h3>Pro</h3>
            </div>
            <div className="pricing-card__price">
              {billingCycle === 'monthly' ? '$0.99' : '$9.99'}{' '}
              <span>{billingCycle === 'monthly' ? '/ month' : '/ year (save 16%)'}</span>
            </div>
            <p>
              Hands-free Auto Pilot rules, Global App Sleep Policy, and Mobile Sync remote control.
            </p>
            <ul className="feature-list feature-list--pro">
              {PRO_FEATURES.map((feat) => (
                <li key={feat}>
                  <Check size={16} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={goHome}
            className="primary-btn primary-btn--contained full-width"
          >
            {billingCycle === 'monthly' ? 'Start Pro ($0.99/mo)' : 'Start Pro ($9.99/yr)'}
          </button>
        </div>
      </div>
    </div>
  );
};
