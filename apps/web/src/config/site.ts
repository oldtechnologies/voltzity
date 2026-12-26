/** Single source of truth for Voltzity website links, copy, and navigation. */
export const SITE_CONFIG = {
  name: 'Voltzity',
  company: 'Old Technologies',
  companyUrl: 'https://oldtechnologies.com',
  email: 'oldtechnologies@gmail.com',
  version: 'v0.0.1',
  repoUrl: 'https://github.com/oldtechnologies/voltzity',
  releasesUrl: 'https://github.com/oldtechnologies/voltzity/releases',
  latestReleaseUrl: 'https://github.com/oldtechnologies/voltzity/releases/latest',
  issuesUrl: 'https://github.com/oldtechnologies/voltzity/issues',
  contributingUrl: 'https://github.com/oldtechnologies/voltzity/blob/master/CONTRIBUTING.md',
  securityUrl: 'https://github.com/oldtechnologies/voltzity/blob/master/SECURITY.md',
} as const;

export const HEADER_NAV = [
  { label: 'Features', href: '#features', external: false },
  { label: 'Pricing', href: '#pricing', external: false },
  { label: 'Releases', href: SITE_CONFIG.releasesUrl, external: true },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'Home', href: '/', external: false },
      { label: 'Features', href: '#features', external: false },
      { label: 'Pricing', href: '#pricing', external: false },
      { label: 'Releases', href: SITE_CONFIG.releasesUrl, external: true },
    ],
  },
  {
    heading: 'Community',
    links: [
      { label: 'GitHub', href: SITE_CONFIG.repoUrl, external: true },
      { label: 'Bug Reports', href: SITE_CONFIG.issuesUrl, external: true },
      { label: 'Contributing', href: SITE_CONFIG.contributingUrl, external: true },
      { label: 'Security', href: SITE_CONFIG.securityUrl, external: true },
    ],
  },
  {
    heading: 'Legal & Company',
    links: [
      { label: SITE_CONFIG.company, href: SITE_CONFIG.companyUrl, external: true },
      { label: 'Privacy Policy', href: '/privacy.html', external: false },
      { label: 'Terms of Service', href: '/terms.html', external: false },
      { label: 'Delete Account', href: '/delete-account.html', external: false },
    ],
  },
] as const;
