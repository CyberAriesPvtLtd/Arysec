'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');
const { programmeRow } = require('./shared');

/**
 * Render one programme page from build/data/academy/programmes/<slug>.json.
 *
 * @param {object} ctx   build context
 * @param {object} entry registry entry from config.programmes
 */
module.exports = function programmePage(ctx, entry) {
  const d = ctx.programmes[entry.slug];
  const company = ctx.config.company;
  const path = `/programmes/${entry.slug}/`;

  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Programmes', href: '/programmes/' },
    { label: d.shortName, href: path },
  ];

  const facts = P.pillars([
    { title: 'How long', text: d.duration },
    { title: 'How it is taught', text: d.format },
    { title: 'Who it is for', text: d.level },
  ]);
  const ownCertificate =
    entry.category === 'Certification tracks'
      ? `<p class="band-end">The certificate for this course is issued by ${esc(company.legalName)}. It is our own certificate. It is not an accredited personnel certification, and it is not issued by or for a scheme such as IRCA, PECB or Exemplar Global.</p>`
      : '';

  const content =
    P.head({
      trail,
      title: d.name,
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.btn('/contact/', 'Ask about this programme')} ${P.link('/for-organisations/', 'How delivery works')}`,
      panel: P.board({ title: d.outcomes.heading, rows: d.outcomes.items, note: d.outcomes.intro, tone: 'orange' }),
    }) +
    P.stack([
      P.band('petrol', d.definition.question, `<p class="answer">${esc(d.definition.answer)}</p>`, { side: true, after: facts + ownCertificate }),
      P.band('white', d.intro.heading, `${P.paras(d.intro.paragraphs)}\n            ${P.link('/contact/', `Ask us about ${d.shortName}`)}`, { side: true }),
      P.band('orange', d.modules.heading, P.items(d.modules.items)),
      P.band('mist', 'From first call to delivery', P.steps(d.delivery)),
      P.band(
        'white',
        'What changes afterwards',
        P.items(d.benefits) + P.callout('Who this is for', P.ticks(d.whoItsFor), P.link('/contact/', 'Check if this fits your team'))
      ),
      P.band('mist', 'Common questions', P.faqs(d.faqs), { side: true }),
      d.related && d.related.length ? P.band('white', 'Often run alongside this', P.rows(d.related.filter((s) => ctx.programmes[s]).map((s) => programmeRow(ctx, s)))) : null,
      P.talk(ctx, {
        title: 'Plan this programme for your team',
        text: 'Tell us who it is for, when you need it and what prompted the question. We will come back with a plan, or an honest reason not to run one.',
      }),
    ]);

  return {
    path,
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: d.name,
        description: d.definition.answer,
        url: company.domain + path,
        provider: schema.orgRef(company),
        inLanguage: 'en',
        educationalLevel: d.level,
        teaches: d.modules.items.map((m) => m.title),
        hasCourseInstance: [
          {
            '@type': 'CourseInstance',
            courseMode: ['onsite', 'online'],
            courseWorkload: d.duration,
          },
        ],
      },
      C.faqJsonLd([d.definition].concat(d.faqs)),
    ],
  };
};
