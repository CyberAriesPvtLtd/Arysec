'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');

/** Academy enquiry page. Posts to /api/academy-enquiry. */
module.exports = function academyContactPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Contact', href: '/contact/' },
  ];
  const privacy = company.cookiePolicyHref.replace('/cookie-policy/', '/privacy-policy/');

  const enquiry = P.form({
    id: 'academyForm',
    endpoint: '/api/academy-enquiry',
    success: 'Thank you. We have received your enquiry and aim to reply within one business day.',
    label: 'Training enquiry',
    submit: 'Send enquiry',
    fields: [
      P.field('name', 'Your name', P.NAME),
      P.field('email', 'Work email', P.EMAIL),
      P.field('company', 'Organisation', P.COMPANY),
      P.field('phone', 'Phone number', P.PHONE),
      P.field('programme', 'Which programme?', {
        optional: true,
        options: ctx.config.programmes.map((p) => ctx.programmes[p.slug].name).concat('Not sure yet / recommend something'),
      }),
      P.field('delegates', 'About how many people?', { optional: true, attrs: 'maxlength="40"' }),
      P.field('message', 'What prompted this?', {
        wide: true,
        rows: 6,
        attrs: 'minlength="10" maxlength="4000"',
        hint: 'Who needs training, by when, and what started it: an audit, a near miss, a customer questionnaire.',
      }),
      P.consent('consent', `${esc(company.legalName)} may store and use these details to reply to my enquiry, as the <a href="${esc(privacy)}">privacy policy</a> explains.`),
    ],
  });

  const content =
    P.head({
      trail,
      title: 'Contact Arysec Academy',
      sub: 'Tell us who needs training, roughly how many people, and what prompted the question. We aim to reply within one business day.',
      actions: `${P.btn('#enquiry', 'Send an enquiry')} ${P.link('/programmes/', 'Browse programmes')}`,
      panel: P.board({
        title: 'Reach us directly',
        tone: 'orange',
        facts: [
          ['Phone', `<a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>`],
          ['Email', `<a href="mailto:${esc(company.email)}">${esc(company.email)}</a>`],
          ['Office', `${esc(company.legalName)}, ${esc(company.streetAddress)}, ${esc(company.city)} ${esc(company.postalCode)}`],
          ['Hours', 'Monday to Friday, 9:00 am to 6:00 pm India time'],
        ],
      }),
    }) +
    P.stack([
      P.band('mist', 'Send a training enquiry', enquiry, {
        id: 'enquiry',
        side: true,
        under: `<p>We teach on site across India and live online worldwide. Self-paced modules cover anyone who misses a session.</p>`,
      }),
      P.talk(ctx, {
        title: 'Not sure training is the answer?',
        text: `If the problem is a missing control and not a gap in knowledge, we will say so. ${company.affiliateName}, a separate company, offers consulting for that.`,
        actions: P.btn(`${company.affiliateSite}/contact/`, `Contact ${company.affiliateName}`),
      }),
    ]);

  return {
    path: '/contact/',
    title: 'Contact the Academy',
    description:
      'Ask Arysec Academy about cybersecurity training for your organisation. Tell us who it is for, ' +
      'how many people and when, and we will suggest a plan.',
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        url: company.domain + '/contact/',
        mainEntity: schema.orgRef(company, ctx.config.organisation.type),
      },
    ],
  };
};
