'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const co = require('../../data/company');

module.exports = function solutionsPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Solutions', href: '/solutions/' },
  ];

  const flagship = ['vciso', 'dpo', 'internal-audit'].map((slug) => ({ slug, ...ctx.services[slug] }));

  const content =
    P.head({
      trail,
      title: 'Security functions, delivered as a service',
      sub: 'Building an in-house security, privacy and audit function takes years and a headcount most organisations cannot justify. We give you that capability sooner, from certified practitioners. If we act as your vCISO or DPO, we do not also carry out the internal audit of that work.',
      actions: `${P.bookBtn(ctx)} ${P.link('/services/', 'Browse all services')}`,
      panel: P.board({
        title: 'On this page',
        rows: [
          ...flagship.map((d) => ({ label: d.name, href: `#${d.slug}` })),
          { label: 'Frameworks we prepare you for', href: '#frameworks' },
          { label: 'Three ways to work with us', href: '#models' },
        ],
      }),
    }) +
    P.stack([
      ...flagship.map((d, i) =>
        P.band(
          i % 2 ? 'white' : 'mist',
          d.name,
          `${P.paras(d.intro.paragraphs.slice(0, 2))}
            <div class="solution-gets ticks-2"><h3>${esc(d.deliverables.heading)}</h3>${P.ticks(d.deliverables.items)}</div>`,
          { id: d.slug, side: true, under: `<p>${P.link(`/services/${d.slug}/`, `More about ${d.shortName}`)}</p>` }
        )
      ),
      P.band('petrol', 'Frameworks we prepare you for', P.items(ctx.config.frameworks) + `<p class="band-end hero-go">${P.link('/services/iso-27001/', 'ISO 27001 in detail')} ${P.link('/services/security-audit-compliance/', 'Audits and compliance in detail')}</p>`, {
        id: 'frameworks',
        intro: 'From the first gap analysis to certification and the audits that follow. An accredited certification body or licensed assessor issues the certificate or report. We prepare you and support you through it.',
      }),
      P.band(
        'white',
        'Three ways to work with us',
        `
        <ul class="pillars pillars-3">
          ${each(co.engagementModels, (m) => `<li><h3>${esc(m.title)}</h3><p class="for-whom">${esc(m.tag)}</p><p>${esc(m.description)}</p>${P.ticks(m.items)}</li>`)}
        </ul>`,
        { id: 'models', intro: 'Pick the one that matches your stage, your size and the rules you work under.' }
      ),
      P.talk(ctx, {
        title: 'Which one fits your business?',
        text: 'Tell us your obligations and your limits. We will recommend the shortest path to where you need to be.',
      }),
    ]);

  return {
    path: '/solutions/',
    title: 'Security & Compliance Solutions',
    description:
      'Packaged solutions from Arysec Consultancy LLP: vCISO, DPO and internal audit as a service, plus readiness for ISO 27001, SOC 2, GDPR, DPDP Act and PCI DSS.',
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail)],
  };
};
