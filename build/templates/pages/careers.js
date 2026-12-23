'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');
const schema = require('../../lib/schema');

/** One role as schema.org JobPosting. Google Jobs wants the full advert, not a teaser. */
function jobPosting(company, role) {
  const items = (list) => `<ul>${list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  const block = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: role.title,
    description:
      `<p>${esc(role.summary)}</p><h3>What you will do</h3>${items(role.responsibilities)}` +
      `<h3>What we are looking for</h3>${items(role.requirements)}`,
    identifier: { '@type': 'PropertyValue', name: company.name, value: role.slug },
    url: `${company.domain}/careers/#${role.slug}`,
    // Fixed date, not build time, so a rebuild does not "repost" every role.
    datePosted: '2026-08-17',
    employmentType: 'FULL_TIME',
    hiringOrganization: { ...schema.orgRef(company), logo: company.domain + '/assets/logo-512.png' },
    jobLocation: { '@type': 'Place', address: schema.postalAddress(company) },
    experienceRequirements: role.experience,
    directApply: true,
  };
  if (/^remote/i.test(role.location)) {
    block.jobLocationType = 'TELECOMMUTE';
    block.applicantLocationRequirements = { '@type': 'Country', name: 'India' };
  }
  return block;
}

module.exports = function careersPage(ctx) {
  const company = ctx.config.company;
  const d = ctx.content.careers;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Careers', href: '/careers/' },
  ];
  const mail = `<a href="mailto:${esc(company.careersEmail)}">${esc(company.careersEmail)}</a>`;

  const role = (r) => `<details class="role" id="${esc(r.slug)}">
            <summary><h3>${esc(r.title)}</h3><span class="role-meta">${esc(r.team)}. ${esc(r.location)}, ${esc(r.type.toLowerCase())}, ${esc(r.experience)}</span></summary>
            <div class="role-body">
              <p>${esc(r.summary)}</p>
              <div class="pair">
                <div><h4>What you will do</h4>${P.ticks(r.responsibilities, true)}</div>
                <div><h4>What we are looking for</h4>${P.ticks(r.requirements)}</div>
              </div>
              <a class="btn btn-main" href="#apply" data-role="${esc(r.title)}">Apply for this role</a>
            </div>
          </details>`;

  const apply = P.form({
    id: 'careersForm',
    endpoint: '/api/careers',
    success: 'Thank you. We have received your application and aim to reply within a week.',
    label: 'Apply for a role',
    submit: 'Send application',
    upload: true,
    fields: [
      P.field('name', 'Your name', { ...P.NAME, id: 'c-name' }),
      P.field('email', 'Email', { ...P.EMAIL, id: 'c-email' }),
      P.field('phone', 'Phone number', { ...P.PHONE, id: 'c-phone' }),
      P.field('role', 'Role', { id: 'c-role', options: d.openRoles.map((r) => r.title).concat('General application') }),
      P.field('link', 'LinkedIn or portfolio address', { id: 'c-link', type: 'url', optional: true, wide: true, attrs: 'maxlength="300"', hint: 'Start with https://' }),
      P.field('cv', 'CV', {
        id: 'c-cv',
        type: 'file',
        optional: true,
        wide: true,
        attrs: 'accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"',
        hint: 'PDF, DOC or DOCX, up to 4 MB.',
      }),
      P.field('message', 'Why does this role interest you?', { id: 'c-message', wide: true, rows: 5, attrs: 'minlength="10" maxlength="4000"' }),
      P.consent(
        'c-consent',
        `I agree that ${esc(company.name)} may use my application details as the <a href="/privacy-policy/">privacy policy</a> explains.`
      ),
    ],
  });

  const content =
    P.head({
      trail,
      title: `Careers at ${company.shortName}`,
      line: d.heroHeadline,
      sub: d.heroSub,
      actions: `${P.btn('#roles', 'See open roles')} ${P.link('#apply', 'Apply now')}`,
      panel: P.board({
        title: 'Open roles',
        count: String(d.openRoles.length),
        rows: d.openRoles.map((r) => ({ label: r.title, href: `#${r.slug}` })),
      }),
    }) +
    P.stack([
      P.band('mist', d.intro.heading, P.paras(d.intro.paragraphs), { side: true }),
      P.band('orange', 'How we treat each other', P.pillars(d.culture)),
      P.band('white', 'What we offer', P.items(d.benefits)),
      P.band('mist', 'Where we are hiring', `<div class="role-list">${each(d.openRoles, role)}</div>`, {
        id: 'roles',
        intro: `No exact match? Send your CV to ${company.careersEmail} anyway. We read every application.`,
      }),
      P.band('petrol', 'How we hire', P.steps(d.process)),
      P.band('mist', 'Send us your application', apply, {
        id: 'apply',
        side: true,
        under: `<p>We read every application and aim to reply within a week. You can also email us at ${mail}.</p>
          <p>Your CV goes to our hiring team by email and is not kept on the website. We delete it once recruitment for the role has finished, unless you ask us to keep it on file. Our <a href="/privacy-policy/">privacy policy</a> has the details.</p>`,
      }),
    ]);

  return {
    path: '/careers/',
    title: d.metaTitle,
    description: d.metaDescription,
    content,
    jsonLd: [
      C.breadcrumbJsonLd(company.domain, trail),
      ...d.openRoles.map((r) => jobPosting(company, r)),
    ],
  };
};
