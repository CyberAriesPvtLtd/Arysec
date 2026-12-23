'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const co = require('../../data/company');

module.exports = function resourcesPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Resources', href: '/resources/' },
  ];

  const request = P.form({
    id: 'resourceForm',
    endpoint: '/api/resource-request',
    success: 'Thank you. We have your request and will email you.',
    label: 'Ask for a guide',
    submit: 'Send me the guide',
    fields: [
      P.field('resource', 'Which one?', { wide: true, options: co.resources.map((r) => r.title) }),
      P.field('name', 'Your name', { ...P.NAME, id: 'r-name' }),
      P.field('email', 'Work email', { ...P.EMAIL, id: 'r-email' }),
      P.field('company', 'Organisation', { ...P.COMPANY, id: 'r-company', wide: true }),
      P.consent(
        'r-consent',
        `I agree that ${esc(company.name)} may use these details to send me this guide, as the <a href="/privacy-policy/">privacy policy</a> explains.`
      ),
    ],
  });

  const newsletter = P.form({
    id: 'newsletterForm',
    endpoint: '/api/newsletter',
    success: 'You are subscribed. Thank you.',
    label: 'Get updates by email',
    submit: 'Subscribe',
    kind: 'ink',
    fields: [P.field('email', 'Email address', { ...P.EMAIL, id: 'n-email', wide: true })],
  });

  const content =
    P.head({
      trail,
      title: 'Guides, checklists and FAQs',
      sub: 'Practical guides and checklists from our consultants, and answers to the questions we are asked most about security, compliance and IT.',
      actions: `${P.btn('#request', 'Ask for a guide')} ${P.link('/insights/', 'Read our articles')}`,
      panel: P.board({
        title: 'Guides you can ask for',
        rows: co.resources.map((r) => ({ label: r.title, href: '#request', data: `data-resource="${esc(r.title)}"` })),
      }),
    }) +
    P.stack([
      P.band('mist', 'What each guide covers', P.items(co.resources.map((r) => ({ title: r.title, description: r.description })))),
      P.band('white', 'Ask us to send it', request, {
        id: 'request',
        side: true,
        under: `<p>We will email it to you. If it is not ready yet, we will tell you when to expect it.</p>
          <p>We will not add you to a mailing list, sell your details, or share them for anyone else’s marketing.</p>
          <p>Would you rather talk about the problem behind it? ${P.link('/book/', 'Pick a time for a call')}</p>`,
      }),
      P.band('mist', 'Frequently asked questions', P.faqs(co.generalFaqs), { id: 'faq', side: true }),
      P.band('orange', 'Occasional updates, not spam', newsletter, {
        id: 'updates',
        cls: 'one-field',
        side: true,
        under: `<p>A short email when we publish something substantial, or when a change in the rules affects organisations like yours. No more than once a month. To stop, reply to any issue and we will remove you. See our <a href="/privacy-policy/">privacy policy</a>.</p>`,
      }),
      P.talk(ctx, {
        title: 'Have a question we have not answered?',
        text: 'Our consultants are happy to talk through your situation, whether or not it leads to any work.',
      }),
    ]);

  return {
    path: '/resources/',
    title: 'Resources, Guides & FAQs',
    description:
      'Guides, checklists and frequently asked questions on cybersecurity, vCISO, DPO services, ISO 27001 and the DPDP Act from Arysec Consultancy LLP.',
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail), C.faqJsonLd(co.generalFaqs)],
  };
};
