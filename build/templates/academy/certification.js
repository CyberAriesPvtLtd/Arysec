'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const { programmeRow } = require('./shared');

/** Certification and assessment page. */
module.exports = function certificationPage(ctx) {
  const company = ctx.config.company;
  const d = ctx.content.certification;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Certification', href: '/certification/' },
  ];

  const tracks = ctx.config.programmes.filter((p) => p.category === 'Certification tracks');

  const content =
    P.head({
      trail,
      title: 'Certificates and assessment',
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.btn('/programmes/#certification', 'See certification tracks')} ${P.link('/contact/', 'Ask about assessment')}`,
      panel: P.board({ title: d.included.heading, rows: d.included.items, note: d.included.intro, tone: 'orange' }),
    }) +
    P.stack([
      P.band('petrol', d.intro.heading, P.paras(d.intro.paragraphs), {
        side: true,
        after: P.pillars(d.highlights.map((h) => ({ title: h.value, text: h.label }))),
      }),
      P.band('mist', 'From course to certificate', P.steps(d.process), { intro: 'Four steps, with published timings so nobody is left waiting.' }),
      P.band('white', 'Programmes that end in an assessment', P.rows(tracks.map((p) => programmeRow(ctx, p.slug))), {
        intro: 'These three end in a written paper and an applied submission. Our two technical courses give a certificate for completing an assessed lab. Awareness and leadership sessions produce attendance records.',
      }),
      P.band('orange', d.honesty.heading, P.paras(d.honesty.paragraphs), { side: true }),
      P.band('mist', 'Common questions about certification', P.faqs(d.faqs), { side: true }),
      P.talk(ctx, {
        title: 'Need assessed proof of skill?',
        text: 'Tell us who needs training and why: an audit, a customer questionnaire or a skills gap. The answer is different for each.',
      }),
    ]);

  return {
    path: '/certification/',
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail), C.faqJsonLd(d.faqs)],
  };
};
