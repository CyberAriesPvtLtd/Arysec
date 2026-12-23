'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');

/** Backgrounds in turn, so eight long sections stay easy to tell apart. */
const TONES = ['mist', 'white', 'petrol'];

module.exports = function industriesPage(ctx) {
  const company = ctx.config.company;
  const d = ctx.content.industries;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Industries', href: '/industries/' },
  ];

  const content =
    P.head({
      trail,
      title: 'Cybersecurity by industry',
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.bookBtn(ctx)} ${P.link('/services/', 'Browse services')}`,
      panel: P.board({ title: 'Find your industry', rows: d.industries.map((i) => ({ label: i.name, href: `#${i.slug}` })) }),
    }) +
    P.stack([
      ...d.industries.map((ind, i) =>
        P.band(
          TONES[i % 3],
          ind.name,
          `
        <div class="pair pair-rules">
          <div><h3>What we see</h3>${P.ticks(ind.challenges, true)}</div>
          <div><h3>How we help</h3><ul class="ticks">${each(ind.howWeHelp, (h) => `<li>${P.marker('is-done')}<span><strong>${esc(h.title)}</strong>${esc(h.description)}</span></li>`, '')}</ul></div>
          <div class="pair-low">
            <h3>Rules and standards that often apply</h3>
            <ul class="tags">${each(ind.regulations, (r) => `<li>${esc(r)}</li>`, '')}</ul>
          </div>
        </div>`,
          { id: ind.slug, intro: ind.summary }
        )
      ),
      P.talk(ctx, {
        title: 'Tell us what you do and who regulates you',
        text: 'We will bring what we know of your sector to the first conversation.',
        tone: 'petrol',
      }),
    ]);

  return {
    path: '/industries/',
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail)],
  };
};
