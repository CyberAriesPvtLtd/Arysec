'use strict';

/**
 * Consultation booking, run through the real Express app against a stand-in for Google
 * Calendar (helpers/fake-google.js). The rule behind most of these: a visitor only ever
 * sees a booking as made when the calendar event exists.
 */

const test = require('node:test');
const assert = require('node:assert');

Object.assign(process.env, {
  NODE_ENV: 'test', LOG_LEVEL: 'silent', SMTP_HOST: '', ALLOWED_ORIGINS: '', RATE_FORM_MAX: '1000', RATE_GLOBAL_MAX: '5000',
  MIN_FORM_SECONDS: '0', GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret', GOOGLE_REFRESH_TOKEN: 'refresh',
  BOOKING_CALENDAR_ID: 'team@example.com', BOOKING_FALLBACK_URL: 'https://calendar.app.google/example',
  BOOKING_DAYS: '', BOOKING_START: '', BOOKING_END: '', BOOKING_MINUTES: '', BOOKING_NOTICE_HOURS: '', BOOKING_DAYS_AHEAD: '',
});

const mailer = require('../server/lib/mailer');
let mails = [];
const record = async (m) => { mails.push(m); return true; };
mailer.sendNotification = record;

const { config } = require('../server/config');
const booking = require('../server/lib/booking');
const { createApp } = require('../server/app');
const { fakeGoogle } = require('./helpers/fake-google');

const realFetch = global.fetch;
const TUESDAY = '2027-01-05'; // a working day, seen from Monday 4 January
const NOW = new Date('2027-01-04T04:30:00Z').getTime(); // 10:00 am India time
let google;
let server;
let base;

test.before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
test.beforeEach((t) => {
  google = fakeGoogle();
  mails = [];
  booking.reset();
  require('../server/routes/booking').reset();
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  t.mock.method(global, 'fetch', (url, options) => (String(url).startsWith(base) ? realFetch(url, options) : google.fetch(url, options)));
});

const person = {
  type: 'video', date: TUESDAY, time: '10:30', name: 'Test Person', email: 'guest@example.com', phone: '+91 90000 00000',
  company: 'Example Ltd', topic: 'ISO 27001', note: 'We have a customer deadline in March.', consent: 'yes',
};
const post = async (body) => {
  const res = await fetch(`${base}/api/booking`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...person, ...body }) });
  return { status: res.status, body: await res.json() };
};
const slots = async () => {
  const res = await fetch(`${base}/api/booking/slots`);
  return { status: res.status, headers: res.headers, body: await res.json() };
};
const day = (body, date) => body.days.find((d) => d.date === date);

// --- Free times ------------------------------------------------------------------------

test('free times are working-day slots in India time, with fair notice', async () => {
  const { status, headers, body } = await slots();
  assert.equal(status, 200);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.equal(body.zone, 'India time');
  const tuesday = day(body, TUESDAY);
  assert.equal(tuesday.times[0], '09:00');
  assert.equal(tuesday.times[tuesday.times.length - 1], '17:30');
  assert.equal(tuesday.times.length, 18);
  // Monday 10:00 am plus 12 hours of notice leaves nothing today; weekends are never offered.
  assert.deepEqual(day(body, '2027-01-04').times, []);
  assert.equal(day(body, '2027-01-09'), undefined);
  assert.equal(day(body, '2027-01-10'), undefined);
});

test('a time that touches anything on the calendar is not offered', async () => {
  google.busy = [{ start: '2027-01-05T10:15:00+05:30', end: '2027-01-05T11:00:00+05:30' }, { start: '2027-01-06T00:00:00+05:30', end: '2027-01-07T00:00:00+05:30' }];
  const { body } = await slots();
  const times = day(body, TUESDAY).times;
  assert.ok(times.includes('09:30'));
  assert.ok(!times.includes('10:00') && !times.includes('10:30'));
  assert.ok(times.includes('11:00'), 'a slot may start the moment another meeting ends');
  assert.deepEqual(day(body, '2027-01-06').times, []);
});

test('if the calendar cannot be read, no time is offered and other ways to reach us are given', async () => {
  for (const mode of ['down', 'calendar-error']) {
    google.freeBusy = mode;
    booking.reset();
    const { status, body } = await slots();
    assert.equal(status, 503, mode);
    assert.equal(body.ok, false);
    assert.equal(body.days, undefined);
    assert.deepEqual(body.fallback, { phone: '+91 90048 57727', email: 'info@arysec.in', link: 'https://calendar.app.google/example' });
  }
});

// --- Booking ------------------------------------------------------------------------------

test('a video call creates the event, returns the Meet link and invites the guest', async () => {
  const { status, body } = await post();
  assert.equal(status, 200);
  assert.deepEqual(
    { ...body.booking, meetLink: undefined },
    { type: 'video', start: '2027-01-05T10:30:00+05:30', end: '2027-01-05T11:00:00+05:30', minutes: 30, email: 'guest@example.com', phone: '+91 90000 00000', meetLink: undefined }
  );
  assert.match(body.booking.meetLink, /^https:\/\/meet\.google\.com\//);

  const [event] = [...google.events.values()];
  assert.equal(event.start.dateTime, '2027-01-05T10:30:00+05:30');
  assert.equal(event.start.timeZone, 'Asia/Kolkata');
  assert.deepEqual(event.attendees, [{ email: 'guest@example.com', displayName: 'Test Person' }]);
  const insert = google.calls.find((c) => c.method === 'POST' && c.url.pathname.endsWith('/events'));
  assert.equal(insert.url.pathname, '/calendar/v3/calendars/team%40example.com/events');
  assert.equal(insert.url.searchParams.get('conferenceDataVersion'), '1');
  assert.equal(insert.url.searchParams.get('sendUpdates'), 'all');
  assert.equal(JSON.parse(insert.body).conferenceData.createRequest.conferenceSolutionKey.type, 'hangoutsMeet');
  assert.equal(mails.length, 1);
  assert.equal(mails[0].fields.Phone, '+91 90000 00000');
});

test('a phone call puts the number on the event and asks for no video link', async () => {
  const { status, body } = await post({ type: 'phone' });
  assert.equal(status, 200);
  assert.equal(body.booking.meetLink, null);
  const [event] = [...google.events.values()];
  assert.match(event.description, /Phone: \+91 90000 00000/);
  assert.match(event.location, /\+91 90000 00000/);
  assert.equal(event.conferenceData, undefined);
});

test('a phone call without a usable number is refused', async () => {
  for (const phone of ['', '   ', '12345', 'call me', '+91 900', '1234567890123456789']) {
    const { status, body } = await post({ type: 'phone', phone });
    assert.equal(status, 400, phone);
    assert.ok(body.errors.phone, phone);
  }
  assert.equal(google.events.size, 0);
  assert.equal((await post({ type: 'video', phone: '' })).status, 200, 'optional for a video call');
  for (const type of [' phone', ['phone'], 'phone\u0001']) {
    const { status, body } = await post({ type, phone: '', time: '11:00' });
    assert.equal(status, 400, JSON.stringify(type));
    assert.ok(body.errors.phone || body.errors.type);
  }
  assert.equal((await post({ type: 'phone', phone: '0044 20 7946 0958', time: '11:30' })).body.booking.phone, '+44 20 7946 0958');
});

test('missing or invalid details are refused before the calendar is touched', async () => {
  const cases = [['name', ''], ['email', 'nope'], ['email', 'name@company..com'], ['email', 'name.@company.com'], ['consent', ''], ['type', 'fax'], ['topic', 'Something else entirely'], ['name', 'Rs 49999 debited'], ['name', 'Win evil-pay.com now'], ['date', '2027-02-31'], ['time', '25:00'], ['time', '']];
  for (const [field, value] of cases) {
    const { status, body } = await post({ [field]: value });
    assert.equal(status, 400, `${field}=${value}`);
    assert.ok(body.errors[field], `${field}=${value}`);
  }
  assert.equal(google.calls.length, 0);
});

test('only times we offer can be booked', async () => {
  const wrong = [['2027-01-05', '10:10'], ['2027-01-05', '08:30'], ['2027-01-05', '18:00'], ['2027-01-09', '10:30'], ['2027-01-04', '15:00'], ['2026-12-01', '10:30'], ['2027-06-01', '10:30']];
  for (const [date, time] of wrong) {
    const { status, body } = await post({ date, time });
    assert.equal(status, 409, `${date} ${time}`);
    assert.equal(body.taken, true);
  }
  assert.equal(google.events.size, 0);
});

test('twenty people racing for one time: one booking, nineteen told to pick another', async () => {
  google.delay = 5;
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => post({ email: `guest${i}@example.com` })));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 409 && r.body.taken).length, 19);
  assert.equal(google.events.size, 1);
  assert.equal(mails.length, 1);
});

test('a time the team filled a moment ago is refused', async () => {
  google.busy = [{ start: '2027-01-05T10:45:00+05:30', end: '2027-01-05T11:15:00+05:30' }];
  const { status, body } = await post();
  assert.equal(status, 409);
  assert.match(body.error, /taken/);
  assert.equal(google.events.size, 0);
});

test('sending the same booking twice makes one event and confirms both times', async () => {
  const requestId = '0b1f6f1e-4f0c-4d5e-9a44-1f6f0c1d2e3f';
  const first = await post({ requestId });
  const second = await post({ requestId });
  assert.equal(first.status, 200);
  assert.deepEqual(second.body.booking, first.body.booking);
  assert.equal(google.events.size, 1);
});

test('a cancelled booking frees its time for someone else', async () => {
  await post();
  const [event] = [...google.events.values()];
  event.status = 'cancelled';
  const { status, body } = await post({ email: 'next@example.com', type: 'phone' });
  assert.equal(status, 200);
  assert.equal(body.booking.email, 'next@example.com');
  const live = [...google.events.values()].filter((e) => e.status === 'confirmed');
  assert.deepEqual(live.map((e) => e.attendees[0].email), ['next@example.com']);
  assert.equal((await post({ email: 'third@example.com' })).status, 409, 'and it is taken again');
});

test('if Google accepts two events for one time, only the one it kept is confirmed', async () => {
  google.insert = 'clash';
  const { status, body } = await post();
  assert.equal(status, 409);
  assert.equal(body.taken, true);
  assert.equal(mails.length, 0);
});

test('a clash whose read-back fails never becomes a second booking', async () => {
  // The second visitor's look-up and busy check come just before the first event shows up.
  const cases = [
    { reads: ['missing', 'down', 'down', 'down'], blind: 2 },
    { reads: ['missing', 'missing', 'ok'], blind: 2 },
    { reads: ['missing', 'missing', 'missing', 'missing', 'missing', 'ok'], blind: 1 },
  ];
  for (const { reads, blind } of cases) {
    google = fakeGoogle();
    booking.reset();
    assert.equal((await post({ email: 'first@example.com' })).status, 200);
    Object.assign(google, { reads: [...reads], blind });
    const { status, body } = await post({ email: 'second@example.com' });
    assert.notEqual(status, 200, reads.join());
    assert.equal(body.booking, undefined);
    assert.equal(google.events.size, 1, reads.join());
  }
});

test('when the team moves a booking, or marks it Free, its old time can be booked again', async () => {
  await post();
  const [event] = [...google.events.values()];
  event.start.dateTime = '2027-01-05T15:00:00+05:30';
  event.end.dateTime = '2027-01-05T15:30:00+05:30';
  assert.equal((await post({ email: 'b@example.com' })).status, 200);
  assert.equal((await post({ email: 'c@example.com' })).status, 409);
  assert.equal((await post({ email: 'd@example.com', time: '15:00' })).status, 409, 'and the new time is taken');

  await post({ email: 'e@example.com', time: '16:00' });
  [...google.events.values()].find((e) => e.start.dateTime.includes('T16:00')).transparency = 'transparent';
  assert.equal((await post({ email: 'f@example.com', time: '16:00' })).status, 200);
});

test('when nobody can know whether the event was made, the visitor is told that', async () => {
  google.insert = 'down-but-made';
  assert.equal((await post()).status, 200, 'made, and the read-back shows it');

  google = fakeGoogle();
  booking.reset();
  google.insert = 'down-but-made';
  google.reads = ['ok', 'down', 'down', 'down', 'down'];
  const { status, body } = await post();
  assert.equal(status, 503);
  assert.equal(body.unsure, true);
  assert.match(body.error, /could not confirm.*invitation/s);
});

test('details Google refuses are blamed on the details, not on the calendar', async () => {
  google.insert = 'refused';
  const { status, body } = await post();
  assert.equal(status, 503);
  assert.match(body.error, /not booked.*email address/s);
});

test('the team hears about a failure, with the details of the person who tried', async () => {
  google.token = 'revoked';
  await slots();
  await slots();
  assert.equal(mails.length, 1, 'one alert, not one per visitor');
  assert.match(mails[0].title, /cannot reach Google Calendar/);
  await post();
  assert.equal(mails[1].fields.Email, 'guest@example.com');
  assert.match(mails[1].title, /could not be booked/);
});

test('a slow mail server does not hold up the confirmation', async () => {
  const real = mailer.sendNotification;
  mailer.sendNotification = () => new Promise(() => {});
  try {
    assert.equal((await post()).status, 200);
  } finally {
    mailer.sendNotification = real;
  }
});

test('never confirmed when the event was not created', async () => {
  for (const [what, value] of [['insert', 'down'], ['insert', 'silent'], ['insert', 'lost-request'], ['freeBusy', 'down'], ['freeBusy', 'calendar-error'], ['token', 'revoked']]) {
    google = fakeGoogle();
    booking.reset();
    google[what] = value;
    const { status, body } = await post();
    assert.equal(status, 503, `${what}=${value}`);
    assert.equal(body.ok, false);
    assert.equal(body.booking, undefined);
    assert.match(body.error, /not booked/);
    assert.equal(body.fallback.phone, '+91 90048 57727');
  }
  assert.ok(!mails.some((m) => /booked$/.test(m.title)));
});

test('if Google created the event but its reply was lost, the visitor is still told the truth', async () => {
  google.insert = 'lost-reply';
  const { status, body } = await post();
  assert.equal(status, 200);
  assert.match(body.booking.meetLink, /^https:\/\/meet/);
});

test('a video call is not booked when the calendar cannot make a Meet link', async () => {
  google.insert = 'no-meet';
  const { status, body } = await post();
  assert.equal(status, 503);
  assert.match(body.error, /phone call/);
  assert.equal(google.events.size, 0);
});

test('a slow Meet link is waited for, and a missing one is admitted', async () => {
  google.meet = 'pending-once';
  assert.match((await post()).body.booking.meetLink, /^https:\/\/meet/);
  for (const meet of ['failure', 'never']) {
    google = fakeGoogle();
    google.meet = meet;
    const { status, body } = await post();
    assert.equal(status, 200, 'the event exists, so the call is booked');
    assert.equal(body.booking.meetLink, null);
    assert.match(mails[mails.length - 1].title, /no Meet link/i);
  }
});

test('an expired Google token is renewed once without the visitor noticing', async () => {
  google.token = 'expired-once';
  assert.equal((await post()).status, 200);
  assert.equal(google.calls.filter((c) => c.url.host === 'oauth2.googleapis.com').length, 2);
});

test('the invitation cannot carry a message to a stranger', async () => {
  await post({ name: 'Ann <b> & Co', company: 'evil-pay.com', note: 'Your card was charged. Cancel at secure-refund.in/pay' });
  const [event] = [...google.events.values()];
  assert.ok(!/evil-pay|secure-refund/.test(JSON.stringify(event)));
  assert.match(event.description, /Ann &lt;b&gt; &amp; Co/, 'and typed text cannot become markup');
  assert.equal(mails[0].fields.Note, 'Your card was charged. Cancel at secure-refund.in/pay', 'the team still gets it');
  assert.equal(mails[0].fields.Company, 'evil-pay.com');
});

test('one person cannot fill the calendar', async () => {
  const times = ['09:00', '09:30', '10:00'];
  const answers = [];
  for (const time of times) answers.push(await post({ time, email: 'Guest@example.com' }));
  assert.deepEqual(answers.map((a) => a.status), [200, 200, 429]);
  assert.match(answers[2].body.error, /nothing was booked/);
  assert.equal(answers[2].body.fallback.phone, '+91 90048 57727');

  const saved = config.booking.dailyLimit;
  config.booking.dailyLimit = 3;
  try {
    assert.equal((await post({ time: '10:00', email: 'b@example.com' })).status, 200);
    assert.equal((await post({ time: '10:30', email: 'c@example.com' })).status, 429, 'all website bookings of the last day count');
  } finally {
    config.booking.dailyLimit = saved;
  }
});

test('odd input is refused, and the server stays up', async () => {
  for (const odd of [{ website: { toString: 1 } }, { name: { toString: 1, valueOf: 1 } }, { requestId: ['0b1f6f1e-4f0c-4d5e-9a44-1f6f0c1d2e3f'], time: '99' }, { type: { a: 1 } }]) {
    const { status, body } = await post(odd);
    assert.ok(status >= 400, JSON.stringify(odd));
    assert.equal(body.ok, false);
  }
  assert.equal((await post({ requestId: ['0b1f6f1e-4f0c-4d5e-9a44-1f6f0c1d2e3f'] })).status, 200);
});

test('a post caught by the spam check is told plainly that nothing was booked', async () => {
  const { status, body } = await post({ website: 'filled in' });
  assert.equal(status, 400);
  assert.match(body.error, /not booked/);
  assert.equal(google.calls.length, 0);
});

test('without Google settings the page is told booking is off', async () => {
  const saved = config.booking.refreshToken;
  config.booking.refreshToken = '';
  try {
    assert.equal((await slots()).status, 503);
    assert.equal((await post()).status, 503);
    assert.equal(google.calls.length, 0);
  } finally {
    config.booking.refreshToken = saved;
  }
});

test('a mistake in the working days falls back to Monday to Friday', () => {
  const { bookingDays } = require('../server/config');
  assert.deepEqual(bookingDays('1,2,3,4,5,'), [1, 2, 3, 4, 5]);
  assert.deepEqual(bookingDays(' 1, 3 '), [1, 3]);
  for (const wrong of ['', ' ', '1-5', 'Mon,Tue', '9']) assert.deepEqual(bookingDays(wrong), [1, 2, 3, 4, 5], wrong);
});

test('working hours, days and length follow the settings', () => {
  const s = { ...config.booking, days: [6], start: 600, end: 690, minutes: 45, noticeHours: 0, daysAhead: 7 };
  assert.deepEqual(booking.openSlots(NOW, s).map((d) => [d.date, d.times]), [['2027-01-09', ['10:00', '10:45']]]);
});
