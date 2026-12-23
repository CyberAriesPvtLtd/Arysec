'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');

const row = (a) => ({ href: `/insights/${a.slug}/`, title: a.title, text: a.excerpt, meta: `${a.category}, ${a.readingTime}` });

/** Insights index page. */
function insightsIndex(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Insights', href: '/insights/' },
  ];
  const articles = ctx.config.articles.map((slug) => ctx.content[`article-${slug}`]);

  const content =
    P.docHead({
      trail,
      title: 'Cybersecurity and compliance guides',
      sub: 'Practical writing on the standards, threats and decisions our clients are working through. Free to read, with no form to fill in.',
    }) +
    P.stack(
      [
        P.band('white', null, P.rows(articles.map(row), 'h2')),
        P.talk(ctx, {
          title: 'Have a question these do not answer?',
          text: 'Our consultants are happy to talk through your situation, whether or not it leads to any work.',
        }),
      ],
      'mist'
    );

  return {
    path: '/insights/',
    title: 'Cybersecurity & Compliance Insights',
    description:
      'Articles from the Arysec Consultancy LLP team on ISO 27001, the DPDP Act, penetration testing, ransomware response, cloud misconfiguration, and security leadership.',
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Arysec Insights',
        url: company.domain + '/insights/',
        publisher: schema.orgRef(company),
      },
    ],
  };
}

/** A single article page. */
function articlePage(ctx, slug) {
  const company = ctx.config.company;
  const a = ctx.content[`article-${slug}`];
  const path = `/insights/${slug}/`;
  const dates = ctx.config.articleDates[slug];
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Insights', href: '/insights/' },
    { label: a.title, href: path },
  ];

  // The next three in the list, wrapping round, so every article is linked from others.
  const all = ctx.config.articles;
  const at = all.indexOf(slug);
  const others = [1, 2, 3].map((n) => all[(at + n) % all.length]).map((s) => ctx.content[`article-${s}`]);

  const services = ctx.config.articleServices[slug]
    .map((s) => `<a href="/services/${esc(s)}/">${esc(ctx.services[s].name)}</a>`)
    .join(', ');

  const content =
    P.docHead({
      trail,
      title: a.title,
      sub: a.excerpt,
      meta: `${esc(a.category)}, ${esc(a.readingTime)}. Updated <time datetime="${esc(dates.modified)}">${esc(C.longDate(dates.modified))}</time>`,
    }) +
    P.stack(
      [
        P.band(
          'white',
          null,
          `<div class="reading">
          ${P.contents(a.sections)}
          <article>
            <aside class="takeaways on-dark" aria-labelledby="take-h"><h2 id="take-h">The short version</h2>${P.ticks(a.keyTakeaways)}</aside>
            ${P.documentBody(a.sections)}
            <div class="doc-end">
              <p>Written by the ${esc(company.name)} team.</p>
              <p>Services that cover this: ${services}.</p>
            </div>
          </article>
        </div>`
        ),
        P.band('mist', 'Read next', P.rows(others.map(row))),
        P.talk(ctx, {
          title: 'Need help applying this?',
          text: 'Tell us how it affects your organisation, and we will tell you what we would do first.',
        }),
      ],
      'mist'
    );

  return {
    path,
    title: a.metaTitle,
    description: a.metaDescription,
    content,
    ogType: 'article',
    article: {
      published: dates.published,
      modified: dates.modified,
      section: a.category,
    },
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.title,
        description: a.metaDescription,
        articleSection: a.category,
        url: company.domain + path,
        datePublished: dates.published,
        dateModified: dates.modified,
        image: company.domain + '/assets/og-image.png',
        author: schema.orgRef(company),
        inLanguage: 'en-IN',
        publisher: schema.orgRef(company),
        mainEntityOfPage: { '@type': 'WebPage', '@id': company.domain + path },
      },
    ],
  };
}

module.exports = { insightsIndex, articlePage };
