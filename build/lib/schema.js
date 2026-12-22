'use strict';

/**
 * Shared schema.org building blocks.
 *
 * Every page describes the organisation once, in full, under a fixed @id. Everything
 * else (services, articles, courses, job adverts) points at that @id instead of
 * repeating a half-filled copy. Search and answer engines can then join the pages into
 * one company record rather than guessing whether two "Arysec" entries are the same.
 *
 * Only state facts here that are also visible on the site. In particular:
 *   - alternateName holds names this company itself uses. Other companies the founders
 *     are involved in are separate legal entities and must never be listed as aliases.
 *   - no parentOrganization or subOrganization: Arysec Consultancy LLP and Arysec
 *     Academy are separate registered companies.
 */

const orgId = (company) => `${company.domain}/#organization`;
const siteId = (company) => `${company.domain}/#website`;

/** Short reference to the organisation, for provider / publisher / author slots. */
function orgRef(company, type) {
  return {
    '@type': type || 'Organization',
    '@id': orgId(company),
    name: company.name,
    url: company.domain + '/',
  };
}

function postalAddress(company) {
  return {
    '@type': 'PostalAddress',
    streetAddress: company.streetAddress,
    addressLocality: company.city,
    addressRegion: company.region,
    postalCode: company.postalCode,
    addressCountry: 'IN',
  };
}

/** The full organisation record, emitted on every page of whichever site is building. */
function organisation(config) {
  const c = config.company;
  const org = config.organisation;
  const block = {
    '@context': 'https://schema.org',
    '@type': org.type,
    '@id': orgId(c),
    name: c.name,
    legalName: c.legalName,
    url: c.domain + '/',
    logo: { '@type': 'ImageObject', url: c.domain + '/assets/logo-512.png', width: 512, height: 512 },
    image: c.domain + '/assets/og-image.png',
    slogan: c.tagline,
    description: org.description,
    email: c.email,
    telephone: c.phoneDisplay,
    address: postalAddress(c),
    founder: { '@type': 'Person', name: c.founder, jobTitle: c.founderRole },
    areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
    knowsAbout: org.knowsAbout,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: c.phoneDisplay,
      email: c.email,
      areaServed: 'IN',
      availableLanguage: ['en', 'hi', 'mr'],
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '18:00',
      },
    },
  };
  if (c.shortName !== c.name) block.alternateName = c.shortName;
  if (c.profiles && c.profiles.length) block.sameAs = c.profiles;
  return block;
}

/** The website record. Home page only: Google reads the site name from there. */
function website(config) {
  const c = config.company;
  const block = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': siteId(c),
    name: c.name,
    url: c.domain + '/',
    inLanguage: 'en-IN',
    publisher: orgRef(c),
  };
  if (c.shortName !== c.name) block.alternateName = c.shortName;
  return block;
}

module.exports = { orgId, siteId, orgRef, postalAddress, organisation, website };
