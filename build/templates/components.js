'use strict';

/** Structured data and date helpers shared by the page templates. */

/** JSON-LD for a breadcrumb trail. */
function breadcrumbJsonLd(domain, trail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.label,
      item: domain + t.href,
    })),
  };
}

/** Structured data for a list of questions and answers. */
function faqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

/** '2026-08-25' -> '25 August 2026' */
function longDate(iso) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

module.exports = { breadcrumbJsonLd, faqJsonLd, longDate };
