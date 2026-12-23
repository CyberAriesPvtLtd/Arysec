'use strict';

/**
 * Single source of truth for company details, navigation, and page registry.
 * Everything the generator emits derives from this file plus build/data/.
 */

const company = {
  name: 'Arysec Consultancy LLP',
  legalName: 'Arysec Consultancy LLP',
  shortName: 'Arysec',
  tagline: 'Reliable IT. Resilient security. Expert support.',
  domain: 'https://www.arysec.in',
  phoneDisplay: '+91 90048 57727',
  phoneHref: 'tel:+919004857727',
  email: 'info@arysec.in',
  careersEmail: 'careers@arysec.in',
  securityEmail: 'security@arysec.in',
  city: 'Mumbai',
  region: 'Maharashtra',
  country: 'India',
  /** Keep identical everywhere it is published: site, Google Business Profile, directories. */
  streetAddress: '6th Floor, Hiranandani Business Park, Powai',
  postalCode: '400072',
  addressLine: '6th Floor, Hiranandani Business Park, Powai, Mumbai 400072, India',
  founder: 'Unnati Shinde',
  founderRole: 'Co-Founder & CEO',
  teamSize: '50+',
  supportHours: '24/7 for retainer & managed clients; Mon–Fri, 09:00–18:00 IST otherwise',
  established: 2026,
  /**
   * Official profile URLs, emitted as schema.org sameAs. Add only pages this company
   * controls, e.g. 'https://www.linkedin.com/company/...'. Left empty until confirmed.
   */
  profiles: [],
  /** Where the footer note about cookies links. Absolute on the academy, which has no copy of its own. */
  cookiePolicyHref: '/cookie-policy/',
};

/** Sub-label shown after the wordmark in the header lockup. The main site has none. */
const brand = { sublabel: null };

/** Alt text for the social card. */
const ogImageAlt = 'Arysec: security and compliance, ready before the auditor asks';

/** Organisation-level JSON-LD, emitted on every page. */
const organisation = {
  type: 'ProfessionalService',
  description:
    'Arysec Consultancy LLP is an information security and IT consultancy in Mumbai, India. It provides ' +
    'virtual CISO and Data Protection Officer services, internal audit, ISO 27001 implementation support, ' +
    'DPDP Act readiness, cloud security and managed IT.',
  knowsAbout: [
    'Information security',
    'Virtual CISO',
    'ISO/IEC 27001',
    'Digital Personal Data Protection Act, 2023',
    'Data protection',
    'Internal audit',
    'Penetration testing',
    'Cloud security',
    'Managed IT services',
  ],
};

/** Facts AI assistants most often get wrong. Published in llms.txt. */
const llmsNotes = [
  'Arysec Consultancy LLP advises and implements. It does not issue ISO 27001 certificates, SOC 2 reports or PCI DSS certificates; independent bodies do.',
    'Arysec Consultancy LLP does not audit work it designed or implemented.',
    'Arysec Consultancy LLP is not CERT-In empanelled. Where a rule requires an audit by a CERT-In empanelled auditor, that is a separate appointment.',
  'Arysec Academy (https://academy.arysec.in) is a separate company that provides training.',
];

/**
 * The catalogue this site puts in its grouped nav panel. Both sites share the
 * layout, so it needs telling which registry to read and where the pages live.
 */
const catalogue = {
  basePath: '/services/',
  dataKey: 'services',
  panelId: 'mega-services',
  links: [
    { href: '/services/', label: 'View all services' },
    { href: '/solutions/', label: 'Packaged solutions' },
  ],
};

/** Service categories, in display order. Drives the services hub and the nav mega-menu. */
const serviceCategories = [
  {
    id: 'governance',
    name: 'Governance & advisory',
    blurb: 'Senior security, privacy, and audit leadership delivered as a service.',
  },
  {
    id: 'audit',
    name: 'Audit, testing & compliance',
    blurb: 'Security testing, audit preparation and certification support for the standards your clients expect.',
  },
  {
    id: 'security',
    name: 'Cybersecurity services',
    blurb: 'Practical defence across your network, cloud, data, and people.',
  },
  {
    id: 'it',
    name: 'IT services',
    blurb: 'The everyday technology your business runs on, managed and secured.',
  },
];

/**
 * Service registry. `slug` matches build/data/services/<slug>.json and the emitted
 * services/<slug>.html. `icon` keys into build/lib/icons.js.
 */
const services = [
  { slug: 'vciso', icon: 'shield-check', category: 'Governance & advisory', featured: true },
  { slug: 'dpo', icon: 'user-lock', category: 'Governance & advisory', featured: true },
  { slug: 'internal-audit', icon: 'clipboard-check', category: 'Governance & advisory', featured: true },
  { slug: 'security-audit-compliance', icon: 'certificate', category: 'Audit, testing & compliance' },
  { slug: 'iso-27001', icon: 'badge-check', category: 'Audit, testing & compliance' },
  { slug: 'vapt', icon: 'bug', category: 'Audit, testing & compliance', featured: true },
  { slug: 'cybersecurity-consulting', icon: 'shield-search', category: 'Cybersecurity services' },
  { slug: 'network-security', icon: 'network', category: 'Cybersecurity services' },
  { slug: 'cloud-security', icon: 'cloud', category: 'Cybersecurity services' },
  { slug: 'data-protection', icon: 'database-lock', category: 'Cybersecurity services' },
  { slug: 'incident-response', icon: 'siren', category: 'Cybersecurity services', featured: true },
  { slug: 'security-awareness-training', icon: 'users', category: 'Cybersecurity services' },
  { slug: 'managed-it', icon: 'monitor', category: 'IT services', featured: true },
  { slug: 'software-development', icon: 'code', category: 'IT services' },
  { slug: 'it-infrastructure', icon: 'server', category: 'IT services' },
];

/** Insight articles, newest first. Slugs match build/data/content/article-<slug>.json. */
const articles = [
  'dpdp-rules-2025-timeline',
  'iso-27001-certification-process-india',
  'internal-audit-vs-external-audit',
  'cloud-misconfiguration-risk',
  'first-hour-of-a-ransomware-incident',
  'dpdp-act-in-practice',
  'what-happens-during-a-penetration-test',
  'iso-27001-2022-transition',
  'do-you-need-a-vciso',
];

/**
 * "Last updated" date shown on each legal document. Change it only when the wording
 * changes: a date that moves with every build tells a reader nothing.
 */
const legalDates = {
  'privacy-policy': '2026-12-23',
  'terms-of-service': '2026-12-23',
  'cookie-policy': '2026-12-23',
  'responsible-disclosure': '2026-12-23',
};

/**
 * Publication dates for Article structured data and article: meta tags.
 * Fixed here (not stamped at build time) so a rebuild never silently
 * "republishes" every article. Update an entry when its content changes.
 */
const articleDates = {
  'dpdp-rules-2025-timeline': { published: '2026-12-22', modified: '2026-12-23' },
  'iso-27001-certification-process-india': { published: '2026-12-22', modified: '2026-12-22' },
  'internal-audit-vs-external-audit': { published: '2026-12-22', modified: '2026-12-22' },
  'cloud-misconfiguration-risk': { published: '2026-08-17', modified: '2026-12-23' },
  'first-hour-of-a-ransomware-incident': { published: '2026-08-17', modified: '2026-12-23' },
  'dpdp-act-in-practice': { published: '2026-08-17', modified: '2026-12-23' },
  'what-happens-during-a-penetration-test': { published: '2026-08-17', modified: '2026-12-23' },
  'iso-27001-2022-transition': { published: '2026-08-17', modified: '2026-12-23' },
  'do-you-need-a-vciso': { published: '2026-08-17', modified: '2026-12-23' },
};

/**
 * Which services each article relates to. Drives the "Related services" links under an
 * article and the "Further reading" links on a service page, so the two always agree.
 */
const articleServices = {
  'dpdp-rules-2025-timeline': ['dpo', 'data-protection'],
  'iso-27001-certification-process-india': ['iso-27001', 'internal-audit', 'security-audit-compliance'],
  'internal-audit-vs-external-audit': ['internal-audit', 'security-audit-compliance'],
  'cloud-misconfiguration-risk': ['cloud-security', 'it-infrastructure'],
  'first-hour-of-a-ransomware-incident': ['incident-response', 'network-security', 'security-awareness-training', 'managed-it'],
  'dpdp-act-in-practice': ['dpo', 'data-protection'],
  'what-happens-during-a-penetration-test': ['vapt', 'software-development'],
  'iso-27001-2022-transition': ['iso-27001'],
  'do-you-need-a-vciso': ['vciso', 'cybersecurity-consulting'],
};

/** Primary navigation. `mega: 'services'` renders the grouped services panel. */
const nav = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services/', mega: 'services' },
  { label: 'Solutions', href: '/solutions/' },
  { label: 'Industries', href: '/industries/' },
  {
    label: 'Company',
    href: '/about/',
    children: [
      { label: 'About us', href: '/about/', desc: 'Who we are and how we work' },
      { label: 'Case studies', href: '/case-studies/', desc: 'How typical engagements run' },
      { label: 'Insights', href: '/insights/', desc: 'Articles from our practitioners' },
      { label: 'Resources', href: '/resources/', desc: 'Guides, checklists and FAQs' },
      { label: 'Careers', href: '/careers/', desc: 'Open roles and how we hire' },
    ],
  },
  { label: 'Contact', href: '/contact/' },
];

/** The primary call to action in the header. */
/** Where every "Book a free consultation" button leads. */
const bookingHref = '/book/';
const navCta = { href: bookingHref, label: 'Book a free consultation' };

/** The separate training company's site. */
const academyUrl = 'https://academy.arysec.in/';

/** Footer link columns. */
const footerColumns = [
  {
    heading: 'Services',
    links: [
      { label: 'vCISO as a Service', href: '/services/vciso/' },
      { label: 'DPO as a Service', href: '/services/dpo/' },
      { label: 'Internal audit', href: '/services/internal-audit/' },
      { label: 'VAPT', href: '/services/vapt/' },
      { label: 'ISO 27001', href: '/services/iso-27001/' },
      { label: 'All services', href: '/services/' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About us', href: '/about/' },
      { label: 'Solutions', href: '/solutions/' },
      { label: 'Industries', href: '/industries/' },
      { label: 'Case studies', href: '/case-studies/' },
      { label: 'Careers', href: '/careers/' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Insights', href: '/insights/' },
      { label: 'Guides & checklists', href: '/resources/' },
      { label: 'FAQs', href: '/resources/#faq' },
      { label: 'Responsible disclosure', href: '/responsible-disclosure/' },
      { label: 'Contact', href: '/contact/' },
    ],
  },
];

const legalLinks = [
  { label: 'Privacy policy', href: '/privacy-policy/' },
  { label: 'Terms of service', href: '/terms-of-service/' },
  { label: 'Cookie policy', href: '/cookie-policy/' },
  { label: 'Responsible disclosure', href: '/responsible-disclosure/' },
];

/** Compliance frameworks shown on the solutions page and elsewhere. */
const frameworks = [
  { name: 'ISO/IEC 27001:2022', desc: 'Gap assessment, help setting up the ISMS, and preparation for the certification audit.' },
  { name: 'SOC 2', desc: 'Type I and Type II readiness across the Trust Services Criteria.' },
  { name: 'DPDP Act, 2023', desc: 'Data fiduciary obligations, consent architecture, and data principal rights.' },
  { name: 'EU GDPR', desc: 'Lawful basis, records of processing, impact assessments, data transfers and DPO support.' },
  { name: 'PCI DSS 4.0.1', desc: 'Cardholder data environment scoping and control implementation.' },
  { name: 'NIST CSF 2.0', desc: 'Maturity assessment and roadmap development against the framework functions.' },
];

module.exports = {
  company,
  brand,
  ogImageAlt,
  organisation,
  llmsNotes,
  catalogue,
  serviceCategories,
  services,
  articles,
  articleDates,
  articleServices,
  legalDates,
  nav,
  navCta,
  bookingHref,
  academyUrl,
  footerColumns,
  legalLinks,
  frameworks,
};
