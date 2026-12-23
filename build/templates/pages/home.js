'use strict';

const { esc, each } = require('../../lib/html');
const U = require('../shell');
const C = require('../components');
const schema = require('../../lib/schema');
const co = require('../../data/company');
const H = require('../../data/home');

/** Sample register: starts complete in the HTML, and site.js plays it from "Open". */
function registerBoard() {
  const r = H.register;
  const done = r.states[r.states.length - 1];
  return `
        <figure class="board" data-register data-states="${esc(r.states.join('|'))}">
          <div class="board-top">
            <p class="board-title">${esc(r.title)}</p>
            <p class="board-count"><span data-ready>${r.rows.length}</span> of ${r.rows.length} ready</p>
          </div>
          <div class="board-bar"><span data-bar></span></div>
          <ul class="board-rows">
            ${each(r.rows, (row) => `<li data-state="2">${U.marker()}<span class="board-what">${esc(row)}</span><span class="board-state" data-label>${esc(done)}</span></li>`)}
          </ul>
          <figcaption>${esc(r.note)}</figcaption>
        </figure>`;
}

function situation(ctx, s) {
  const c = ctx.config.company;
  return `<details class="ask" name="ask">
            <summary>${esc(s.ask)}</summary>
            <div class="ask-body">
              <h3>${esc(s.title)}</h3>
              <p>${esc(s.text)}</p>
              ${s.gets.length ? `<p class="ask-label">What you get</p>\n              <ul class="ticks">${each(s.gets, (g) => `<li>${U.marker('is-done')}${esc(g)}</li>`, '')}</ul>` : ''}
              <p class="ask-go">${s.call ? U.btn(c.phoneHref, `Call ${c.phoneDisplay}`) + ' ' : ''}<a class="link" href="/services/${esc(s.service)}/">${esc(s.link)}</a></p>
            </div>
          </details>`;
}

/** The logo, one side further along at each step. */
function stepMark(n) {
  return `<svg class="step-mark" data-step="${n}" viewBox="${U.MARK.viewBox}" width="96" height="85" aria-hidden="true" focusable="false">
              <path class="step-track" d="${U.MARK.ring}"/><path class="step-line" d="${U.MARK.ring}" pathLength="3"/><path class="step-core" d="${U.MARK.inner}"/>
            </svg>`;
}

/** "banks and lenders, insurers, ... and professional firms", each one linked. */
function industrySentence() {
  return H.industries
    .map(([slug, label], i, all) => {
      const link = `<a href="/industries/#${esc(slug)}">${esc(label)}</a>`;
      if (i === all.length - 1) return `and ${link}.`;
      return i === all.length - 2 ? `${link} ` : `${link}, `;
    })
    .join('');
}

module.exports = function homePage(ctx) {
  const company = ctx.config.company;
  const book = ctx.config.bookingHref || '/contact/';
  const latest = ctx.config.articles.slice(0, 3).map((slug) => ({ slug, ...ctx.content[`article-${slug}`] }));

  const content = `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-text">
          <h1>Security and compliance, ready before the auditor asks</h1>
          <p class="lead">Arysec is a cybersecurity consultancy in Mumbai. We find the gaps in your security, privacy and IT, help you close them, and leave you with the evidence to prove it.</p>
          <p class="hero-go">${U.btn(book, 'Book a free consultation')} <a class="link" href="#services">See what we do</a></p>
        </div>
${registerBoard()}
      </div>
    </section>

    <section class="proof" aria-labelledby="proof-h">
      <div class="wrap">
        <h2 id="proof-h">Check us before you call us</h2>
        <div class="proof-grid">
          <div>
            <h3>The people are qualified</h3>
            <p>Between them, our team holds ${esc(co.certifications.slice(0, -1).join(', '))} and ${esc(co.certifications[co.certifications.length - 1])} certifications. Ask who will work on your project and what they hold.</p>
          </div>
          <div>
            <h3>You know where to find us</h3>
            <p>${esc(company.streetAddress)}, ${esc(company.city)} ${esc(company.postalCode)}. Call <a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>.</p>
          </div>
          <div>
            <h3>The limits are clear</h3>
            <p>We help you prepare. We do not issue certificates, promise an audit result, or audit work we set up ourselves.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="asks" aria-labelledby="asks-h">
      <div class="wrap">
        <h2 id="asks-h">What is on your desk?</h2>
        <div class="ask-list" data-asks>
          ${each(H.situations, (s) => situation(ctx, s), '\n          ')}
        </div>
      </div>
    </section>

    <section class="services on-dark" id="services" aria-labelledby="services-h">
      <div class="wrap">
        <div class="head-row">
          <h2 id="services-h">Fifteen services, one team</h2>
          <p data-note-slot>Take one on its own, or put several under one contract and one point of contact.</p>
        </div>
        <div class="svc-grid">
          ${each(
            ctx.config.serviceCategories,
            (g) => `<div class="svc-group">
            <h3>${esc(g.name)}</h3>
            <ul>${each(
              ctx.config.services.filter((s) => s.category === g.name),
              (s) => `<li><a href="/services/${esc(s.slug)}/" data-note="${esc(ctx.services[s.slug].cardSummary)}">${esc(ctx.services[s.slug].shortName)}</a></li>`,
              ''
            )}</ul>
          </div>`
          )}
        </div>
      </div>
    </section>

    <section class="steps" aria-labelledby="steps-h">
      <div class="wrap">
        <h2 id="steps-h">How a project runs</h2>
        <ol class="step-list">
          ${each(
            H.steps,
            (s, i) => `<li class="step" data-draw>
            ${stepMark(i + 1)}
            <div>
              <h3>${esc(s.title)}</h3>
              <p>${esc(s.text)}</p>
              <p class="step-get"><strong>You get:</strong> ${esc(s.get)}</p>
            </div>
          </li>`
          )}
        </ol>
      </div>
    </section>

    <section class="trades" aria-labelledby="trades-h">
      <div class="wrap trades-grid">
        <h2 id="trades-h">Industries</h2>
        <p class="big-text">We advise ${industrySentence()}</p>
      </div>
    </section>

    <section class="cases on-dark" aria-labelledby="cases-h">
      <div class="wrap">
        <div class="head-row">
          <h2 id="cases-h">What the work looks like</h2>
          <p>These are representative examples of typical projects, not reports on a named client. We keep client names confidential.</p>
        </div>
        <ul class="case-list">
          ${each(
            H.cases,
            (c) => `<li>
            <h3><a href="/case-studies/#${esc(c.slug)}">${esc(c.who)}</a></h3>
            <p><strong>${U.marker()}Before</strong> ${esc(c.before)}</p>
            <p><strong>${U.marker('is-done')}After</strong> ${esc(c.after)}</p>
          </li>`
          )}
        </ul>
        <p><a class="link" href="/case-studies/">Read all the examples</a></p>
      </div>
    </section>

    <section class="people" aria-labelledby="people-h">
      <div class="wrap">
        <h2 id="people-h">Who leads Arysec</h2>
        <ul class="people-list">
          ${each(
            H.leaders,
            (p) => `<li>
            <h3>${esc(p.name)}</h3>
            <p class="people-role">${esc(p.role)}</p>
            <p>${esc(p.text)}</p>
          </li>`
          )}
        </ul>
        <p><a class="link" href="/about/">More about our team</a></p>
      </div>
    </section>

    <section class="academy" aria-labelledby="academy-h">
      <div class="wrap academy-grid">
        <div>
          <h2 id="academy-h">Training your people? Meet Arysec Academy</h2>
          <p>Arysec Academy is a separate company. It runs security training for organisations, in person and online.</p>
          <p>${U.btn(ctx.config.academyUrl, 'Visit Arysec Academy', 'ink')}</p>
        </div>
        <ul class="course-list">
          ${each(H.academyCourses, ([slug, label]) => `<li><a href="${esc(ctx.config.academyUrl)}programmes/${esc(slug)}/">${esc(label)}</a></li>`, '')}
        </ul>
      </div>
    </section>

    <section class="reads" aria-labelledby="reads-h">
      <div class="wrap">
        <h2 id="reads-h">Guides worth your time</h2>
        <ul class="read-list">
          ${each(
            latest,
            (a) => `<li>
            <h3><a href="/insights/${esc(a.slug)}/">${esc(a.title)}</a></h3>
            <p>${esc(a.category)}, ${esc(a.readingTime)}</p>
          </li>`
          )}
        </ul>
        <p><a class="link" href="/insights/">All guides</a></p>
      </div>
    </section>

    <section class="faqs" aria-labelledby="faqs-h">
      <div class="wrap faqs-grid">
        <h2 id="faqs-h">Common questions</h2>
        <div class="faq-list2">
          ${each(H.faqs, (f) => `<details class="faq" name="faq"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`)}
        </div>
      </div>
    </section>

    <section class="talk on-dark" aria-labelledby="talk-h">
      <div class="wrap talk-grid">
        <div>
          <h2 id="talk-h">Tell us what you are facing</h2>
          <p class="lead">The first call is free. We ask about your setup, your obligations and your deadline. Then we tell you what we would do first.</p>
          <p>${U.btn(book, 'Book a free consultation')}</p>
        </div>
        <dl class="talk-facts">
          <div><dt>Phone</dt><dd><a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a></dd></div>
          <div><dt>Email</dt><dd><a href="mailto:${esc(company.email)}">${esc(company.email)}</a></dd></div>
          <div><dt>Hours</dt><dd>Monday to Friday, 9:00 am to 6:00 pm India time</dd></div>
        </dl>
      </div>
    </section>`;

  return {
    path: '/',
    design: 'site',
    title: 'Arysec Consultancy LLP | Cybersecurity Consultancy in Mumbai',
    description:
      'Arysec Consultancy LLP is a cybersecurity and IT consultancy in Mumbai: virtual CISO, DPO as a Service, internal audit, ISO 27001, DPDP readiness and managed IT.',
    content,
    jsonLd: [schema.website(ctx.config), C.faqJsonLd(H.faqs)],
  };
};
