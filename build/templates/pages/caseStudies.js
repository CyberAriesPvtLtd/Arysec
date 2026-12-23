'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');

const TONES = ['mist', 'white'];

module.exports = function caseStudiesPage(ctx) {
  const company = ctx.config.company;
  const d = ctx.content['case-studies'];
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Case studies', href: '/case-studies/' },
  ];

  const content =
    P.head({
      trail,
      title: 'Cybersecurity case studies',
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: P.bookBtn(ctx),
      panel: P.board({
        title: 'Six examples',
        rows: d.caseStudies.map((c) => ({ label: c.sector, href: `#${c.slug}` })),
        note: d.disclaimer,
      }),
    }) +
    P.stack([
      ...d.caseStudies.map((cs, i) =>
        P.band(
          TONES[i % 2],
          cs.title,
          `
        <div class="pair pair-3">
          <div><h3>The problem</h3><p>${esc(cs.challenge)}</p></div>
          <div><h3>What we would do</h3>${P.ticks(cs.approach)}</div>
          <div><h3>What good looks like</h3><p>${esc(cs.outcome)}</p></div>
        </div>
        <h3 class="list-title">Services involved</h3>
        <ul class="tags">${each(cs.services, (slug) => `<li><a href="/services/${esc(slug)}/">${esc(ctx.services[slug].name)}</a></li>`, '')}</ul>`,
          { id: cs.slug, intro: cs.profile }
        )
      ),
      P.talk(ctx, {
        title: 'Does one of these sound like you?',
        text: 'Tell us what you are facing. We will tell you whether we can help and what it would involve.',
      }),
    ]);

  return {
    path: '/case-studies/',
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail)],
  };
};
