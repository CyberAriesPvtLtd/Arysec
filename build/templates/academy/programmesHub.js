'use strict';

const P = require('../parts');
const C = require('../components');
const { programmeRow } = require('./shared');

const TONES = ['mist', 'white', 'petrol', 'mist'];

/** Programme index, grouped by track. */
module.exports = function programmesHub(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Programmes', href: '/programmes/' },
  ];
  const groups = ctx.config.programmeCategories.map((cat) => ({
    ...cat,
    programmes: ctx.config.programmes.filter((p) => p.category === cat.name),
  }));

  const content =
    P.head({
      trail,
      title: 'Cybersecurity training programmes',
      sub: 'Nine programmes across four tracks. Each one is taught by practitioners and tailored to your organisation.',
      actions: `${P.bookBtn(ctx)} ${P.link('/certification/', 'How certification works')}`,
      panel: P.board({
        title: 'Find your track',
        count: '9 programmes',
        tone: 'orange',
        rows: groups.map((g) => ({ label: g.name, href: `#${g.id}`, note: String(g.programmes.length) })),
      }),
    }) +
    P.stack([
      ...groups.map((g, i) => P.band(TONES[i], g.name, P.rows(g.programmes.map((p) => programmeRow(ctx, p.slug))), { id: g.id, intro: g.blurb })),
      P.band('white', 'Standards the programmes follow', P.items(ctx.config.frameworks), {
        intro: 'We write the programmes against the standards your auditors and customers ask about.',
      }),
      P.talk(ctx, {
        title: 'Not sure which track you need?',
        text: 'Describe the team and what prompted the question. We will recommend the smallest programme that answers it, or tell you if training is not the answer.',
      }),
    ]);

  return {
    path: '/programmes/',
    title: 'Cybersecurity Training Programmes',
    description:
      'Every Arysec Academy programme: security awareness, phishing drills, ISO 27001, DPDP privacy, ' +
      'secure coding, cloud security, incident response and board briefings.',
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Arysec Academy programmes',
        itemListElement: ctx.config.programmes.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: ctx.programmes[p.slug].name,
          url: `${company.domain}/programmes/${p.slug}/`,
        })),
      },
    ],
  };
};
