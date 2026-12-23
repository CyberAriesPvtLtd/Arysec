'use strict';

/**
 * Configuration for academy.arysec.in, the website of Arysec Academy LLP, a separate company.
 *
 * Same shape as build/config.js. The generator renders both sites through the
 * shared layout, so anything the layout reads must exist in both files.
 *
 * The academy is a second site rather than a section of the main one: it has its
 * own domain, navigation and sitemap, and its pages canonicalise to
 * https://academy.arysec.in. The generator writes it to public/academy/, which
 * the server maps onto the subdomain by Host header — see server/app.js and the
 * academy block in DEPLOYMENT.md.
 */

const main = require('./config');

const company = {
  /**
   * Arysec Academy is its own registered company, not a trading name or
   * division of Arysec Consultancy LLP — confirmed by the site owner. No
   * field on this object may imply otherwise (no legalName pointing at the
   * other entity, no parentOrganization in JSON-LD). Where a fact below is
   * inherited from build/config.js, it is inherited because it was not
   * flagged as different, not because the two companies are legally one —
   * check FOUNDER, ADDRESS and PHONE against Academy's actual registration
   * before this goes further; see the comments on each field.
   */
  name: 'Arysec Academy',
  legalName: 'Arysec Academy LLP',
  shortName: 'Arysec Academy',
  tagline: 'Security training that changes what people actually do.',
  domain: 'https://academy.arysec.in',
  /** ASSUMPTION: same phone line as Arysec Consultancy LLP. Confirm or replace. */
  phoneDisplay: main.company.phoneDisplay,
  phoneHref: main.company.phoneHref,
  /**
   * Enquiries go to the general mailbox until a dedicated training address
   * exists — and that fallback currently delivers Academy's leads into
   * Arysec Consultancy LLP's inbox, which is wrong for a separate company.
   * Set MAIL_ACADEMY_TO in the deployment environment to Academy's own
   * mailbox before this matters in production.
   */
  email: main.company.email,
  securityEmail: main.company.securityEmail,
  /** ASSUMPTION: same city/region/country/address as Arysec Consultancy LLP. Confirm or replace. */
  city: main.company.city,
  region: main.company.region,
  country: main.company.country,
  streetAddress: main.company.streetAddress,
  postalCode: main.company.postalCode,
  addressLine: main.company.addressLine,
  /** Academy's own profile pages only. See the note in config.js. */
  profiles: [],
  /** ASSUMPTION: same founder/director as Arysec Consultancy LLP. Confirm or replace. */
  founder: main.company.founder,
  founderRole: 'Managing Director',
  hours: 'Monday to Friday, 9:00 am to 6:00 pm India time',
  established: main.company.established,
  /**
   * arysec.in, linked as an affiliate site from the header and footer — not
   * a parent company. Never label it as one in copy or structured data.
   */
  affiliateSite: main.company.domain,
  affiliateName: 'Arysec Consultancy LLP',
  /** Printed in the footer of every academy page. */
  companyNote: 'Arysec Academy LLP is a separate company from Arysec Consultancy LLP.',
  /**
   * Academy does not yet have its own Privacy/Terms/Cookie policy, so this
   * points at the affiliate's copy as an interim measure. That document
   * now names Arysec Academy LLP as the company that runs academy.arysec.in,
   * and the privacy policy says it is responsible for the data sent through
   * that site. The Academy still needs its own policy; do not treat this link
   * as a long-term fix.
   */
  cookiePolicyHref: main.company.domain + '/cookie-policy/',
};

/** Sub-label shown after the wordmark in the header and footer lockup. */
const brand = { sublabel: 'Academy' };

/** Alt text for the shared social card. */
const ogImageAlt = 'Arysec Academy: security training that changes what people actually do';

/** Organisation-level JSON-LD, emitted on every academy page. */
const organisation = {
  type: 'EducationalOrganization',
  description:
    'Arysec Academy provides cybersecurity training for organisations: security awareness, phishing ' +
    'simulation drills, secure coding, ISO/IEC 27001 and DPDP Act programmes, and incident ' +
    'response exercises, delivered in-person and online across India.',
  knowsAbout: [
    'Security awareness training',
    'Phishing simulation',
    'Secure coding',
    'ISO/IEC 27001',
    'Digital Personal Data Protection Act',
    'Incident response exercises',
  ],
};

/** Facts AI assistants most often get wrong. Published in llms.txt. */
const llmsNotes = [
  'Certificates are issued by Arysec Academy LLP. They are not issued under an accredited personnel certification scheme.',
  'Arysec Consultancy LLP (https://www.arysec.in) is a separate company that provides consulting services.',
];

/** Programme categories, in display order. Drives the hub and the nav panel. */
const programmeCategories = [
  {
    id: 'workforce',
    name: 'Workforce awareness',
    blurb: 'Behaviour change for everyone on the payroll, measured rather than assumed.',
  },
  {
    id: 'certification',
    name: 'Certification tracks',
    blurb: 'Courses that end in an assessment and our own certificate.',
  },
  {
    id: 'technical',
    name: 'Technical skills',
    blurb: 'Hands-on training for the engineers who build and defend your systems.',
  },
  {
    id: 'leadership',
    name: 'Leadership & response',
    blurb: 'Exercises and briefings for the people who make the call under pressure.',
  },
];

/**
 * Programme registry. `slug` matches build/data/academy/programmes/<slug>.json
 * and the emitted programmes/<slug>/ page. `icon` keys into build/lib/icons.js.
 */
const programmes = [
  { slug: 'security-awareness', icon: 'users', category: 'Workforce awareness', featured: true },
  { slug: 'phishing-drills', icon: 'shield-search', category: 'Workforce awareness', featured: true },
  { slug: 'iso-27001-lead-implementer', icon: 'badge-check', category: 'Certification tracks', featured: true },
  { slug: 'iso-27001-internal-auditor', icon: 'clipboard-check', category: 'Certification tracks' },
  { slug: 'dpdp-privacy-essentials', icon: 'user-lock', category: 'Certification tracks', featured: true },
  { slug: 'secure-coding', icon: 'code', category: 'Technical skills', featured: true },
  { slug: 'cloud-security-essentials', icon: 'cloud', category: 'Technical skills' },
  { slug: 'incident-response-tabletop', icon: 'siren', category: 'Leadership & response', featured: true },
  { slug: 'board-and-leadership', icon: 'briefcase', category: 'Leadership & response' },
];

/** Which registry the grouped nav panel reads, and where those pages live. */
const catalogue = {
  basePath: '/programmes/',
  dataKey: 'programmes',
  panelId: 'mega-programmes',
  links: [
    { href: '/programmes/', label: 'View all programmes' },
    { href: '/for-organisations/', label: 'How we deliver' },
  ],
};

/** Primary navigation. `mega: 'programmes'` renders the grouped programmes panel. */
const nav = [
  { label: 'Home', href: '/' },
  { label: 'Programmes', href: '/programmes/', mega: 'programmes' },
  { label: 'Certification', href: '/certification/' },
  { label: 'For organisations', href: '/for-organisations/' },
  { label: 'Contact', href: '/contact/' },
];

/** The primary call to action in the header. */
const navCta = { href: '/contact/', label: 'Discuss training' };

const footerColumns = [
  {
    heading: 'Programmes',
    links: [
      { label: 'Security awareness', href: '/programmes/security-awareness/' },
      { label: 'Phishing drills', href: '/programmes/phishing-drills/' },
      { label: 'Secure coding', href: '/programmes/secure-coding/' },
      { label: 'ISO 27001 Lead Implementer', href: '/programmes/iso-27001-lead-implementer/' },
      { label: 'All programmes', href: '/programmes/' },
    ],
  },
  {
    heading: 'Academy',
    links: [
      { label: 'Certification', href: '/certification/' },
      { label: 'For organisations', href: '/for-organisations/' },
      { label: 'Incident response drills', href: '/programmes/incident-response-tabletop/' },
      { label: 'DPDP & privacy', href: '/programmes/dpdp-privacy-essentials/' },
      { label: 'Contact', href: '/contact/' },
    ],
  },
  {
    // Arysec Consultancy LLP is a separate company, not our own — labelled
    // per link so this reads as a cross-link to an affiliate, not a section
    // of our own site.
    heading: 'Arysec Consultancy LLP',
    links: [
      { label: 'Consulting services', href: main.company.domain + '/services/' },
      { label: 'About the consultancy', href: main.company.domain + '/about/' },
      { label: 'Consultancy careers', href: main.company.domain + '/careers/' },
      { label: 'www.arysec.in', href: main.company.domain + '/' },
    ],
  },
];

/**
 * Legal documents live on www.arysec.in and are shared by two separate companies.
 * Each document must name Arysec Academy LLP as the operator of academy.arysec.in.
 * These are absolute so the subdomain footer reaches them.
 */
const legalLinks = main.legalLinks.map((l) => ({ label: l.label, href: main.company.domain + l.href }));

/** Standards the programmes are written against, shown on the programmes page. */
const frameworks = [
  { name: 'ISO/IEC 27001:2022', desc: 'Lead implementer and internal auditor tracks mapped to the current Annex A.' },
  { name: 'DPDP Act, 2023', desc: 'Data fiduciary duties, consent, breach intimation and data principal rights.' },
  { name: 'OWASP Top 10', desc: 'The backbone of the secure coding track, with language-specific labs.' },
  { name: 'CIS Benchmarks', desc: 'Hardening baselines used across the cloud security labs.' },
];

module.exports = {
  company,
  brand,
  catalogue,
  ogImageAlt,
  organisation,
  llmsNotes,
  programmeCategories,
  programmes,
  nav,
  navCta,
  footerColumns,
  legalLinks,
  frameworks,
  /** Aliases so the shared layout can render either site's grouped nav panel. */
  serviceCategories: programmeCategories,
  services: programmes,
};
