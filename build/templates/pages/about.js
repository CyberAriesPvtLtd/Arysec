'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');
const co = require('../../data/company');
const { leaders } = require('../../data/leaders');

module.exports = function aboutPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'About us', href: '/about/' },
  ];
  const industries = ctx.content.industries.industries;

  const content =
    P.head({
      trail,
      title: `About ${company.name}`,
      line: 'Practical security and IT, from Mumbai',
      sub: `We are an IT and information security firm in ${company.city}. We help organisations in India and abroad manage risk, meet regulations and keep their technology running.`,
      actions: `${P.bookBtn(ctx)} ${P.link('/careers/', 'Work with us')}`,
      panel: P.board({
        title: 'Arysec at a glance',
        facts: [
          ['Company', esc(company.legalName)],
          ['Office', `${esc(company.streetAddress)}, ${esc(company.city)} ${esc(company.postalCode)}`],
          ['Team', '50+ certified professionals'],
          ['Work', `${ctx.config.services.length} services, ${industries.length} industries`],
          ['Phone', `<a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>`],
        ],
      }),
    }) +
    P.stack([
      P.band(
        'mist',
        'Built to make security practical',
        `<p>Too many organisations are told what is wrong with their security and left to work out what to do about it. Arysec was formed to close that gap. We assess, and we have the engineers to help fix what we find. When the fixed work needs an audit, someone else should do it.</p>
            <p>We work alongside our clients’ teams. That can mean setting up a compliance function, presenting to the board, or, for retainer clients, taking the call at 2 am when something goes wrong.</p>
            <p>Today we deliver governance, security and IT services from ${esc(company.city)} to clients across India and international markets, in regulated sectors where the standard of evidence is high and there is little room for disruption.</p>`,
        { side: true }
      ),
      P.band('orange', 'What we hold ourselves to', P.pillars(co.values)),
      P.band(
        'white',
        'Who leads Arysec',
        `
        <ul class="leaders">
          ${each(
            leaders,
            (l) => `<li>
            <div><h3>${esc(l.name)}</h3><p class="people-role">${esc(l.role)}</p></div>
            <div>${P.paras(l.paragraphs)}<blockquote>${esc(l.quote)}</blockquote></div>
          </li>`
          )}
        </ul>`,
        { id: 'leadership' }
      ),
      P.band(
        'petrol',
        'More than 50 certified professionals',
        `${P.pillars(co.teamGroups)}
        <h3 class="list-title">Certifications held across our team</h3>
        <ul class="tags">${each(co.certifications, (c) => `<li>${esc(c)}</li>`, '')}</ul>`,
        { id: 'team', intro: 'We tell you who will work on your project, and what they hold, before it starts.' }
      ),
      P.band('mist', 'How we are different', P.items(co.differentiators)),
      P.band(
        'white',
        'Based in Mumbai, working worldwide',
        `${P.pillars(co.reach)}
        <h3 class="list-title">Industries we serve</h3>
        <ul class="tags">${each(industries, (i) => `<li><a href="/industries/#${esc(i.slug)}">${esc(i.name)}</a></li>`, '')}</ul>`
      ),
      P.band('mist', 'How we work', P.steps(co.process)),
      P.talk(ctx, {
        title: 'Tell us what you are protecting',
        text: 'Tell us where you are today, and we will tell you honestly what it takes.',
      }),
    ]);

  return {
    path: '/about/',
    title: 'About Us | Arysec Consultancy LLP',
    description:
      'Who runs Arysec Consultancy LLP, how we work and what we do: a Mumbai information security and IT consultancy covering governance, audit, privacy and managed IT.',
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About ' + company.name,
        url: company.domain + '/about/',
        mainEntity: schema.orgRef(company, ctx.config.organisation.type),
      },
    ],
  };
};
