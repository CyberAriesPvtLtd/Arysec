'use strict';

const { esc, each } = require('../../lib/html');
const U = require('../shell');
const C = require('../components');
const topics = require('../../../server/lib/booking-topics');

/** One labelled field with its own error line. */
function field(id, label, control, hint) {
  return `
              <div class="field" data-field="${id}">
                <label for="${id}">${label}</label>
                ${control}${hint ? `\n                <p class="field-hint" id="${id}-hint">${hint}</p>` : ''}
                <p class="field-error" id="${id}-error" hidden></p>
              </div>`;
}

/**
 * The booking page. js/book.js asks the server for free times, sends the booking and shows
 * the confirmation. It only shows "booked" when the server says the calendar event exists.
 */
module.exports = function bookPage(ctx) {
  const company = ctx.config.company;
  const trail = [
    { label: 'Home', href: '/' },
    { label: 'Book a consultation', href: '/book/' },
  ];

  const summary = [
    ['type', 'How'],
    ['date', 'Day'],
    ['time', 'Time'],
    ['name', 'Name'],
  ];

  const content = `
    <section class="book" aria-labelledby="book-h" data-book>
      <div class="wrap">
        <h1 id="book-h">Book a free consultation</h1>
        <p class="lead book-lead">Pick a time and tell us what you are facing. The first call is free.</p>

        <noscript><p class="book-note">Choosing a time needs JavaScript, which is switched off in your browser. Please call <a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>, email <a href="mailto:${esc(company.email)}">${esc(company.email)}</a> or <a href="/contact/">send an enquiry</a>.</p></noscript>

        <div class="book-note" data-closed hidden>
          <h2>We cannot show free times just now</h2>
          <p>Please contact us directly and we will find a time with you.</p>
          <ul class="ways" data-ways></ul>
        </div>

        <form class="book-form" id="bookForm" method="post" action="/api/booking" novalidate>
          <fieldset class="pick" data-field="type">
            <legend>How should we talk?</legend>
            <p class="field-error" id="type-error" hidden></p>
            <div class="picks picks-two">
              <label class="opt"><input type="radio" name="type" value="video" required aria-describedby="type-error"><span><b>Video call</b> <small>We send you a Google Meet link</small></span></label>
              <label class="opt"><input type="radio" name="type" value="phone" aria-describedby="type-error"><span><b>Phone call</b> <small>We call your number</small></span></label>
            </div>
          </fieldset>

          <fieldset class="pick" data-field="date">
            <legend>Pick a day</legend>
            <p class="field-error" id="date-error" hidden></p>
            <p class="book-wait" data-wait role="status">Looking up free times.</p>
            <div class="days" data-days></div>
          </fieldset>

          <fieldset class="pick" data-field="time">
            <legend>Pick a time <span class="legend-note">All times are India time</span></legend>
            <p class="field-error" id="time-error" hidden></p>
            <p class="pick-hint" data-time-hint>Choose a day first.</p>
            <div data-times></div>
          </fieldset>

          <aside class="slip on-dark" aria-labelledby="slip-h">
            <h2 id="slip-h">Your call</h2>
            <dl>
              ${each(summary, ([key, label]) => `<div data-slip="${key}">${U.marker()}<dt>${label}</dt><dd>${key === 'name' ? 'Not filled in yet' : 'Not chosen yet'}</dd></div>`)}
            </dl>
            <p class="slip-note">Would you rather talk now? Call <a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>, Monday to Friday, 9:00 am to 6:00 pm India time.</p>
          </aside>

          <fieldset class="pick details">
            <legend>Your details</legend>
            <div class="fields">${field('name', 'Your name', '<input id="name" name="name" type="text" maxlength="60" autocomplete="name" required aria-describedby="name-error">')}${field(
              'email',
              'Work email',
              '<input id="email" name="email" type="email" maxlength="254" autocomplete="email" required aria-describedby="email-hint email-error">',
              'Your calendar invitation goes here.'
            )}${field(
              'phone',
              'Phone number <span data-phone-need>(optional)</span>',
              '<input id="phone" name="phone" type="tel" maxlength="32" autocomplete="tel" aria-describedby="phone-hint phone-error">',
              '<span data-phone-hint>In case the video call drops. Outside India, start with + and the country code.</span>'
            )}${field('company', 'Organisation <span>(optional)</span>', '<input id="company" name="company" type="text" maxlength="120" autocomplete="organization" aria-describedby="company-error">')}${field(
              'topic',
              'What is it about? <span>(optional)</span>',
              `<select id="topic" name="topic" aria-describedby="topic-error"><option value="">Choose one</option>${each(topics, (t) => `<option>${esc(t)}</option>`, '')}</select>`
            )}${field(
              'note',
              'Anything we should know first? <span>(optional)</span>',
              '<textarea id="note" name="note" rows="4" maxlength="1000" aria-describedby="note-hint note-error"></textarea>',
              'Please do not include passwords or other confidential details.'
            )}
            </div>
            <div class="field consent" data-field="consent">
              <label><input id="consent" name="consent" type="checkbox" value="yes" required aria-describedby="consent-error"><span>I agree that ${esc(company.name)} may use these details to arrange and hold this call, as the <a href="/privacy-policy/">privacy policy</a> explains.</span></label>
              <p class="field-error" id="consent-error" hidden></p>
            </div>
            <div class="trap" aria-hidden="true"><label for="website">Leave this empty</label><input id="website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
            <div class="book-problem" data-problem role="alert" tabindex="-1"></div>
            <button class="btn btn-main" type="submit"><span data-send>Book this call</span></button>
            <p class="sr" data-sending role="status"></p>
          </fieldset>
        </form>
      </div>
    </section>

    <section class="booked" aria-labelledby="booked-h" data-booked hidden>
      <div class="wrap">
        <h2 id="booked-h" tabindex="-1" aria-level="1">Your call is booked</h2>
        <p class="booked-when"><span data-when-day></span> <span data-when-time></span></p>
        <p class="lead" data-when-note></p>
        <div class="booked-grid">
          <div>
            <h2>How to join</h2>
            <div data-join></div>
          </div>
          <div>
            <h2>Put it in your calendar</h2>
            <p>We have sent an invitation to <strong data-sent-to></strong>. If you accept it, the call is already in your calendar. If not, add it here.</p>
            <p class="booked-go" data-add></p>
          </div>
          <div>
            <h2>Before the call</h2>
            <ul class="ticks">
              <li>${U.marker('is-done')}<span>Have the request in front of you: the client email, audit letter or tender clause that started this.</span></li>
              <li>${U.marker('is-done')}<span>Know your deadline, and who else has to agree.</span></li>
              <li>${U.marker('is-done')}<span data-prep></span></li>
            </ul>
          </div>
        </div>
        <p class="booked-change">Need to change or cancel? Reply to the invitation or call <a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>.</p>
      </div>
    </section>

    <section class="book-more" aria-labelledby="more-h">
      <div class="wrap">
        <h2 id="more-h">What happens on the call</h2>
        <div class="more-grid">
          <div><h3>We ask</h3><p>What you do, what you already have in place, who is asking for proof and by when.</p></div>
          <div><h3>We answer</h3><p>What we would do first, and roughly how long it takes.</p></div>
          <div><h3>You decide</h3><p>If you want to go further, we send a written scope and a price. If not, there is nothing to pay.</p></div>
        </div>
        <p data-instead>Not ready for a call? <a class="link" href="/contact/">Send an enquiry instead</a></p>
      </div>
    </section>
    <script src="${esc(ctx.assets.bookJs.href)}" defer></script>`;

  return {
    path: '/book/',
    design: 'site',
    title: 'Book a Free Cybersecurity Consultation | Arysec',
    description:
      'Pick a time for a free call with an Arysec consultant, by phone or Google Meet. Talk through ISO 27001, the DPDP Act, vCISO or internal audit.',
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail)],
  };
};
