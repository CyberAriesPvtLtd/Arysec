'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');

/** Corporate delivery, tailoring, reporting and commercial detail. */
module.exports = function forOrganisationsPage(ctx) {
  const company = ctx.config.company;
  const d = ctx.content['for-organisations'];
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'For organisations', href: '/for-organisations/' },
  ];

  const content =
    P.head({
      trail,
      title: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.btn('/contact/', 'Plan a programme')} ${P.link('/programmes/', 'Browse programmes')}`,
      panel: P.board({ title: d.tailoring.heading, rows: d.tailoring.items, note: d.tailoring.intro, tone: 'orange' }),
    }) +
    P.stack([
      P.band('petrol', d.intro.heading, `${P.paras(d.intro.paragraphs)}\n            ${P.link('/certification/', 'How certification and assessment work')}`, {
        side: true,
        after: P.pillars(d.highlights.map((h) => ({ title: h.value, text: h.label }))),
      }),
      P.band('mist', d.formats.heading, P.items(d.formats.items), { intro: 'You can mix two or three of these in one annual programme.' }),
      P.band('white', d.reporting.heading, P.items(d.reporting.items), { intro: 'You get all of this as standard, not as a paid extra.' }),
      P.band('orange', d.commercials.heading, `<p>${esc(d.commercials.intro)}</p>
            <div class="panel-list band-end">${P.ticks(d.commercials.items)}</div>
            <p class="band-end">${P.btn('/contact/', 'Ask for a quote', 'ink')}</p>`, { side: true }),
      P.band('mist', 'Common questions about delivery', P.faqs(d.faqs), { side: true }),
      P.talk(ctx, {
        title: 'Start with one group',
        text: 'You can start with one session and decide on an annual programme later. Tell us who needs training and we will suggest the smallest useful step.',
      }),
    ]);

  return {
    path: '/for-organisations/',
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail), C.faqJsonLd(d.faqs)],
  };
};
