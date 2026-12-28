/** Single source of truth for Voltzity website links, copy, and navigation. */
export const SITE_CONFIG = {
  name: 'Voltzity',
  company: 'Old Technologies',
  companyUrl: 'https://www.oldtecky.com',
  email: 'support@voltzity.com',
  social: {
    github: 'https://github.com/oldtecky',
    x: 'https://x.com/oldtecky',
    facebook: 'https://www.facebook.com/oldtecky',
    instagram: 'https://www.instagram.com/oldtecky',
    threads: 'https://www.threads.net/@oldtecky',
  },
  repoUrl: 'https://github.com/oldtecky/voltzity',
  releasesUrl: 'https://github.com/oldtecky/voltzity/releases',
  latestReleaseUrl: 'https://github.com/oldtecky/voltzity/releases/latest',
  issuesUrl: 'https://github.com/oldtecky/voltzity/issues',
  contributingUrl: 'https://github.com/oldtecky/voltzity/blob/master/CONTRIBUTING.md',
  securityUrl: 'https://github.com/oldtecky/voltzity/blob/master/SECURITY.md',
  licenseUrl: 'https://github.com/oldtecky/voltzity/blob/master/LICENSE',
} as const;

export const HEADER_NAV = [
  { label: 'Docs', href: '/docs', external: false },
  { label: 'Support', href: '/support', external: false },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'Home', href: '/', external: false },
      { label: 'Docs', href: '/docs', external: false },
      { label: 'Releases', href: SITE_CONFIG.releasesUrl, external: true },
    ],
  },
  {
    heading: 'Community',
    links: [
      { label: 'Support', href: '/support', external: false },
      { label: 'GitHub', href: SITE_CONFIG.repoUrl, external: true },
      { label: 'Bug Reports', href: SITE_CONFIG.issuesUrl, external: true },
      { label: 'Contributing', href: SITE_CONFIG.contributingUrl, external: true },
    ],
  },
  {
    heading: 'Legal & Company',
    links: [
      { label: SITE_CONFIG.company, href: SITE_CONFIG.companyUrl, external: true },
      { label: 'Privacy Policy', href: '/privacy', external: false },
      { label: 'Terms of Service', href: '/terms', external: false },
      { label: 'Delete Account', href: '/delete-account', external: false },
    ],
  },
] as const;
