'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');

module.exports = function contactPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Contact', href: '/contact/' },
  ];

  const enquiry = P.form({
    id: 'contactForm',
    endpoint: '/api/contact',
    success: 'Thank you. We have received your enquiry and aim to reply within one business day.',
    label: 'Send an enquiry',
    submit: 'Send enquiry',
    fields: [
      P.field('name', 'Your name', P.NAME),
      P.field('email', 'Work email', P.EMAIL),
      P.field('company', 'Organisation', P.COMPANY),
      P.field('phone', 'Phone number', P.PHONE),
      P.field('service', 'What is it about?', {
        optional: true,
        wide: true,
        options: ctx.config.services.map((s) => ctx.services[s.slug].name).concat('Other / Not sure yet'),
      }),
      P.field('message', 'How can we help?', {
        wide: true,
        rows: 6,
        attrs: 'minlength="10" maxlength="4000"',
        hint: 'What you need, what you have in place, and any deadline. Please leave out passwords and other confidential details.',
      }),
      P.consent(
        'consent',
        `${esc(company.name)} may store and use these details to reply to my enquiry, as the <a href="/privacy-policy/">privacy policy</a> explains.`
      ),
    ],
  });

  const content =
    P.head({
      trail,
      title: `Contact ${company.name}`,
      sub: 'Tell us about your systems and what you are trying to achieve. We aim to reply within one business day.',
      actions: `${P.bookBtn(ctx)} ${P.link('#enquiry', 'Send an enquiry')}`,
      panel: P.board({
        title: 'Reach us directly',
        facts: [
          ['Phone', `<a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>`],
          ['Email', `<a href="mailto:${esc(company.email)}">${esc(company.email)}</a>`],
          ['Office', `${esc(company.streetAddress)}, ${esc(company.city)} ${esc(company.postalCode)}`],
          ['Hours', 'Monday to Friday, 9:00 am to 6:00 pm India time'],
        ],
        note: 'Retainer and managed clients can reach us at any hour.',
      }),
    }) +
    P.stack([
      P.band('mist', 'Send an enquiry', enquiry, {
        id: 'enquiry',
        side: true,
        under: `<p>Would you rather talk? ${P.link('/book/', 'Pick a time for a call')}</p>
          <p>Found a weakness in our systems? Read our <a href="/responsible-disclosure/">responsible disclosure policy</a>.</p>
          <p>We work with clients across India and abroad, on site and remotely.</p>`,
      }),
      P.talk(ctx, {
        title: 'Dealing with a live incident?',
        text: 'If you are under attack right now, call us instead of using the form.',
        actions: P.btn(company.phoneHref, `Call ${company.phoneDisplay}`),
      }),
    ]);

  return {
    path: '/contact/',
    title: 'Contact Arysec Consultancy LLP, Mumbai',
    description:
      'Contact Arysec Consultancy LLP: call +91 90048 57727, email info@arysec.in or send an enquiry. Our office is in Powai, Mumbai. We work across India and abroad.',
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
