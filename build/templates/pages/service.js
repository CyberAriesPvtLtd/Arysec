'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');

/** Links to the articles that cover this service, when there are any. */
function furtherReading(ctx, slug) {
  const slugs = ctx.config.articles.filter((a) => ctx.config.articleServices[a].includes(slug));
  if (!slugs.length) return '';
  const links = slugs.map((a) => `<a href="/insights/${esc(a)}/">${esc(ctx.content[`article-${a}`].title)}</a>`);
  return `<p>Read more in our guides: ${links.join('; ')}.</p>`;
}

/**
 * Render one service detail page from build/data/services/<slug>.json.
 *
 * @param {object} ctx   build context
 * @param {object} svc   registry entry from config.services
 */
module.exports = function servicePage(ctx, svc) {
  const d = ctx.services[svc.slug];
  const company = ctx.config.company;
  const path = `/services/${svc.slug}/`;

  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services/' },
    { label: d.shortName, href: path },
  ];

  const content =
    P.head({
      trail,
      title: d.name,
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.bookBtn(ctx)} ${P.link(company.phoneHref, `Call ${company.phoneDisplay}`)}`,
      panel: P.board({ title: d.deliverables.heading, rows: d.deliverables.items, note: d.deliverables.intro }),
    }) +
    P.stack([
      P.band('orange', d.definition.question, `<p class="answer">${esc(d.definition.answer)}</p>`, {
        side: true,
        after: P.pillars(d.highlights.map((h) => ({ title: h.value, text: h.label }))),
      }),
      P.band('white', d.intro.heading, `${P.paras(d.intro.paragraphs)}\n            ${P.link('/contact/', `Ask us about ${d.shortName}`)}`, { side: true }),
      P.band('petrol', d.capabilities.heading, P.items(d.capabilities.items)),
      P.band('mist', 'How the work runs', P.steps(d.process)),
      P.band(
        'white',
        'What you get out of it',
        P.items(d.benefits) + P.callout('Who this is for', P.ticks(d.whoItsFor), P.link('/contact/', 'Check if this fits your business'))
      ),
      P.band('mist', 'Common questions', P.faqs(d.faqs), { side: true, under: furtherReading(ctx, svc.slug) }),
      P.band(
        'white',
        'Services that work alongside this one',
        P.rows(d.related.map((slug) => ({ href: `/services/${slug}/`, title: ctx.services[slug].name, text: ctx.services[slug].cardSummary })))
      ),
      P.talk(ctx, {
        title: `Talk to us about ${d.shortName}`,
        text: 'The first call is free. Tell us where you are today, and we will tell you what the work would involve.',
      }),
    ]);

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': company.domain + path + '#service',
    name: d.name,
    serviceType: d.shortName,
    category: d.category,
    description: d.definition.answer,
    url: company.domain + path,
    provider: schema.orgRef(company),
    areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
  };

  return {
    path,
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    ogType: 'website',
    jsonLd: [serviceJsonLd, C.breadcrumbJsonLd(company.domain, trail), C.faqJsonLd([d.definition].concat(d.faqs))],
  };
};
