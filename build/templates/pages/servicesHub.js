'use strict';

const P = require('../parts');
const C = require('../components');

module.exports = function servicesHubPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services/' },
  ];
  const groups = ctx.config.serviceCategories.map((cat) => ({
    ...cat,
    services: ctx.config.services.filter((s) => s.category === cat.name),
  }));
  const tones = ['mist', 'white', 'petrol', 'mist'];

  const content =
    P.head({
      trail,
      title: 'IT and cybersecurity services',
      sub: `Fifteen services across governance, audit, security and everyday IT, delivered by certified practitioners from our ${company.city} office to clients across India and worldwide.`,
      actions: `${P.bookBtn(ctx)} ${P.link('/solutions/', 'See packaged solutions')}`,
      panel: P.board({
        title: 'Find your service',
        count: '15 services',
        rows: groups.map((g) => ({ label: g.name, href: `#${g.id}`, note: String(g.services.length) })),
      }),
    }) +
    P.stack([
      ...groups.map((g, i) =>
        P.band(
          tones[i],
          g.name,
          P.rows(g.services.map((s) => ({ href: `/services/${s.slug}/`, title: ctx.services[s.slug].name, text: ctx.services[s.slug].cardSummary }))),
          { id: g.id, intro: g.blurb }
        )
      ),
      P.talk(ctx, {
        title: 'Not sure where to start?',
        text: 'A short call is usually enough for us to tell you which of these matter most for your business right now.',
      }),
    ]);

  return {
    path: '/services/',
    title: 'IT & Cybersecurity Services | Arysec Consultancy',
    description:
      'Explore the 15 IT and cybersecurity consulting services delivered by Arysec Consultancy LLP from our Mumbai headquarters.',
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Arysec Consultancy LLP services',
        itemListElement: ctx.config.services.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: ctx.services[s.slug].name,
          url: company.domain + '/services/' + s.slug + '/',
        })),
      },
    ],
  };
};
