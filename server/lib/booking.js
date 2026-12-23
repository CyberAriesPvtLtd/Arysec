'use strict';

const crypto = require('crypto');

const { config } = require('../config');
const { log } = require('./logger');

/**
 * Consultation bookings, held in one Google calendar.
 *
 * There is no database here: function instances on Vercel share nothing, so the calendar
 * itself is the only place that knows whether a time is free. Every booking for a given
 * time uses the same event id, and Google refuses a second event with an id it already has.
 *
 * All times are India time. India has one offset and no clock changes, so it is written out.
 */

const OFFSET = '+05:30';
const OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const API = 'https://www.googleapis.com/calendar/v3';
/** Marks the events this page made. */
const SOURCE = 'arysec-website';

/** Someone else has the time, or it was never on offer. */
class SlotTaken extends Error {}
/** This person, or the website as a whole, has booked enough for now. */
class TooMany extends Error {}
/** The calendar could not be read or written. Nothing was booked, unless the reason is 'google-unsure'. */
class BookingFailed extends Error {
  constructor(reason, detail) {
    super(reason);
    this.reason = reason;
    this.detail = detail;
  }
}

const isConfigured = () => Boolean(config.booking.clientId && config.booking.clientSecret && config.booking.refreshToken);

// --- Times ---------------------------------------------------------------------------------

const two = (n) => String(n).padStart(2, '0');
const clock = (minutes) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
/** The calendar date in India at a given moment. */
const indiaDate = (ms) => new Date(ms + OFFSET_MS).toISOString().slice(0, 10);
const startIso = (date, time) => `${date}T${time}:00${OFFSET}`;
const isoAt = (ms) => new Date(ms + OFFSET_MS).toISOString().slice(0, 19) + OFFSET;

/**
 * Every working day in the booking window with the times on offer, before looking at the
 * calendar. A day with nothing left keeps its place with an empty list.
 */
function openSlots(now, s = config.booking) {
  const earliest = now + s.noticeHours * 60 * MINUTE;
  const out = [];
  for (let i = 0; i <= s.daysAhead; i += 1) {
    const date = indiaDate(now + i * DAY);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (!s.days.includes(weekday)) continue;
    const times = [];
    for (let m = s.start; m + s.minutes <= s.end; m += s.minutes) {
      if (Date.parse(startIso(date, clock(m))) >= earliest) times.push(clock(m));
    }
    out.push({ date, times });
  }
  return out;
}

// --- Google --------------------------------------------------------------------------------

let token = null; // { value, until }

async function accessToken() {
  if (token && token.until > Date.now()) return token.value;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.booking.clientId,
      client_secret: config.booking.clientSecret,
      refresh_token: config.booking.refreshToken,
    }).toString(),
    signal: AbortSignal.timeout(8000),
  });
  const body = await res.json().catch(() => ({}));
  // "invalid_grant" means the permission was withdrawn or has expired: DEPLOYMENT.md, 5c.
  if (!res.ok || !body.access_token) throw new BookingFailed('google-sign-in', body.error || res.status);
  token = { value: body.access_token, until: Date.now() + (Number(body.expires_in || 0) - 120) * 1000 };
  return token.value;
}

/** One Calendar API call. Resolves with { status, body } for any answer Google gives. */
async function google(method, path, { query, body } = {}, retry = true) {
  const url = `${API}${path}${query ? `?${new URLSearchParams(query)}` : ''}`;
  const headers = { Authorization: `Bearer ${await accessToken()}` };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 401 && retry) {
    token = null;
    return google(method, path, { query, body }, false);
  }
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const eventsPath = (id) => `/calendars/${encodeURIComponent(config.booking.calendarId)}/events${id ? `/${id}` : ''}`;

/** Busy blocks as [startMs, endMs]. Anything short of a clean answer is a failure, never "free". */
async function busyBetween(fromIso, toIso) {
  const id = config.booking.calendarId;
  const res = await google('POST', '/freeBusy', {
    body: { timeMin: fromIso, timeMax: toIso, timeZone: 'Asia/Kolkata', items: [{ id }] },
  });
  const calendars = (res.status === 200 && res.body.calendars) || {};
  const cal = calendars[id] || Object.values(calendars)[0];
  if (!cal || (cal.errors && cal.errors.length) || !Array.isArray(cal.busy)) {
    throw new BookingFailed('google-free-busy', (cal && cal.errors && cal.errors[0].reason) || res.status);
  }
  return cal.busy.map((b) => [Date.parse(b.start), Date.parse(b.end)]);
}

// --- Free times ------------------------------------------------------------------------------

let shown = null; // { days, until }: spares Google's quota when many people open the page

async function freeSlots() {
  if (!isConfigured()) throw new BookingFailed('not-configured');
  if (shown && shown.until > Date.now()) return shown.days;

  const days = openSlots(Date.now());
  const offered = days.filter((d) => d.times.length);
  if (!offered.length) throw new BookingFailed('no-times-in-settings');
  const length = config.booking.minutes * MINUTE;
  const last = offered[offered.length - 1];
  const busy = await busyBetween(
    startIso(offered[0].date, offered[0].times[0]),
    isoAt(Date.parse(startIso(last.date, last.times[last.times.length - 1])) + length)
  );
  const free = days.map((d) => ({
    date: d.date,
    times: d.times.filter((t) => {
      const from = Date.parse(startIso(d.date, t));
      return !busy.some(([a, b]) => from < b && a < from + length);
    }),
  }));
  shown = { days: free, until: Date.now() + 30 * 1000 };
  return free;
}

// --- Booking -----------------------------------------------------------------------------------

/**
 * Event ids may only use 0-9 and a-v, which is what base 32 gives. A cancelled event keeps
 * its id for good, so a time that was cancelled moves on to the next number.
 */
const eventId = (startMs, turn) => `bk${(startMs / MINUTE).toString(32)}${turn ? `r${turn}` : ''}`;

/** Descriptions can hold HTML, so what a visitor typed is escaped. */
const plain = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The guest gets this by email from our own Google account, and anyone can type anyone's
 * address into the form. So it holds only checked facts: the organisation and the note go
 * to the team by email and never into the invitation.
 */
function eventBody(b, ref, start, end) {
  const phoneCall = b.type === 'phone';
  const lines = [
    phoneCall ? 'Phone call. Arysec will call the number below.' : 'Video call on Google Meet.',
    '',
    `Name: ${b.name}`,
    ...(b.phone ? [`Phone: ${b.phone}`] : []),
    `Email: ${b.email}`,
    ...(b.topic ? [`About: ${b.topic}`] : []),
    '',
    `To change or cancel, reply to this invitation or call ${config.company.phone}.`,
    `If you did not ask for this call, please ignore it or tell us at ${config.company.email}.`,
  ];
  return {
    summary: `Arysec consultation: ${b.name}`,
    description: lines.map(plain).join('\n'),
    location: phoneCall ? `Phone call to ${b.phone}` : undefined,
    start: { dateTime: start, timeZone: 'Asia/Kolkata' },
    end: { dateTime: end, timeZone: 'Asia/Kolkata' },
    attendees: [{ email: b.email, displayName: b.name }],
    guestsCanInviteOthers: false,
    guestsCanModify: false,
    guestsCanSeeOtherGuests: false,
    visibility: 'private',
    status: 'confirmed',
    extendedProperties: { private: { source: SOURCE, ref } },
    conferenceData: phoneCall
      ? undefined
      : { createRequest: { requestId: ref, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
  };
}

const refOf = (event) => event && event.extendedProperties && event.extendedProperties.private && event.extendedProperties.private.ref;
const isOurs = (event, ref) => Boolean(event && event.status !== 'cancelled' && refOf(event) === ref);

/**
 * True when this event takes up the time. An event the team moved, cancelled or marked
 * "Free" keeps its id but no longer does.
 */
function holds(event, start, end) {
  if (!event || event.status === 'cancelled' || event.transparency === 'transparent') return false;
  const at = (edge) => Date.parse((edge && (edge.dateTime || edge.date)) || '');
  return at(event.start) < Date.parse(end) && at(event.end) > Date.parse(start);
}

const pause = () => new Promise((r) => setTimeout(r, config.booking.meetWaitMs));

/** Google makes the Meet link a moment after the event. Ask again a few times. */
async function withMeetLink(event) {
  let latest = event;
  const giveUp = Date.now() + 8000;
  for (let i = 0; i < 4 && !latest.hangoutLink && Date.now() < giveUp; i += 1) {
    const request = latest.conferenceData && latest.conferenceData.createRequest;
    if (request && request.status && request.status.statusCode === 'failure') break;
    await pause();
    const again = await google('GET', eventsPath(event.id)).catch(() => null);
    if (again && again.status === 200) latest = again.body;
  }
  return latest.hangoutLink || null;
}

/** The event with this id, or null. Anything but a clear answer is a failure. */
async function lookUp(id) {
  const res = await google('GET', eventsPath(id));
  if (res.status === 200 && res.body.id) return res.body;
  if (res.status === 404 || res.status === 410) return null;
  throw new BookingFailed('google-look-up', res.status);
}

/** Find our event after an insert. It can take a moment to appear. */
async function readBack(id, tries) {
  let read = false;
  for (let i = 0; i < tries; i += 1) {
    if (i) await pause();
    try {
      const event = await lookUp(id);
      read = true;
      if (event) return { event, read };
    } catch {
      read = false;
    }
  }
  return { event: null, read };
}

/**
 * Stop one person filling the calendar or using the form to pester a stranger. Instances
 * share no memory, so the count comes from the calendar.
 */
async function checkLimits(email) {
  const res = await google('GET', eventsPath(), {
    query: {
      privateExtendedProperty: `source=${SOURCE}`,
      timeMin: new Date().toISOString(),
      maxResults: '250',
      fields: 'items(created,status,attendees/email)',
    },
  });
  if (res.status !== 200 || !Array.isArray(res.body.items)) throw new BookingFailed('google-list', res.status);
  const upcoming = res.body.items.filter((e) => e.status !== 'cancelled');
  const theirs = upcoming.filter((e) => (e.attendees || []).some((a) => String(a.email).toLowerCase() === email));
  const recent = upcoming.filter((e) => Date.parse(e.created) > Date.now() - DAY);
  if (theirs.length >= 2 || recent.length >= config.booking.dailyLimit) {
    log('warn', 'booking.limit', { reason: theirs.length >= 2 ? 'person' : 'day' });
    throw new TooMany();
  }
}

/** Put the event on the calendar, or throw. Returns the event Google holds for this booking. */
async function reserve(b, ref, start, end) {
  const query = { conferenceDataVersion: '1', sendUpdates: 'all' };
  const body = eventBody(b, ref, start, end);

  for (let turn = 0; turn < 20; turn += 1) {
    const id = eventId(Date.parse(start), turn);
    const held = await lookUp(id);
    // The same form sent twice (a double click, a retry after a lost reply) is one booking.
    if (isOurs(held, ref)) return held;
    if (holds(held, start, end)) throw new SlotTaken();
    if (held) continue;

    if ((await busyBetween(start, end)).length) {
      // Perhaps the first of two identical requests has just landed.
      const now = await lookUp(id);
      if (isOurs(now, ref)) return now;
      throw new SlotTaken();
    }
    await checkLimits(b.email);

    let res = null;
    try {
      res = await google('POST', eventsPath(), { query, body: { id, ...body } });
    } catch (err) {
      log('warn', 'booking.reply-lost', { error: err.name });
    }
    if (res && res.status >= 400 && res.status < 500 && res.status !== 409) {
      if (res.status !== 400) throw new BookingFailed('google-insert', res.status);
      throw new BookingFailed(/conference/i.test(JSON.stringify(res.body)) ? 'google-meet' : 'google-details', 400);
    }

    // Read it back. This settles a lost reply, and catches the rare case Google warns about
    // where two events with one id are both accepted at the same instant.
    const accepted = Boolean(res && res.status === 200 && isOurs(res.body, ref));
    const { event, read } = await readBack(id, accepted ? 1 : 3);
    if (isOurs(event, ref)) return event;
    if (holds(event, start, end)) throw new SlotTaken();
    if (accepted && !event) return res.body;
    // The id belongs to an old cancelled event: go round again with the next one.
    if (res && res.status === 409 && read) continue;
    throw new BookingFailed('google-unsure', res ? res.status : undefined);
  }
  throw new BookingFailed('google-insert', 'no-id-left');
}

/**
 * Book a call and return what the visitor may be told. Resolves only when Google holds an
 * event for this booking, and not for someone else's, at that time.
 */
async function book(b) {
  if (!isConfigured()) throw new BookingFailed('not-configured');

  const offered = openSlots(Date.now()).find((d) => d.date === b.date);
  if (!offered || !offered.times.includes(b.time)) throw new SlotTaken();

  const start = startIso(b.date, b.time);
  const end = isoAt(Date.parse(start) + config.booking.minutes * MINUTE);
  let event;
  try {
    event = await reserve(b, b.requestId || crypto.randomUUID(), start, end);
  } catch (err) {
    if (err instanceof SlotTaken || err instanceof TooMany || err instanceof BookingFailed) throw err;
    throw new BookingFailed('google-unreachable', err.name);
  } finally {
    shown = null;
  }

  const meetLink = b.type === 'video' ? await withMeetLink(event) : null;
  log('info', 'booking.made', { type: b.type, start, meet: Boolean(meetLink) });
  return { type: b.type, start, end, minutes: config.booking.minutes, email: b.email, phone: b.phone || null, meetLink };
}

/** Forget the cached token and free times. */
function reset() {
  token = null;
  shown = null;
}

module.exports = { isConfigured, openSlots, freeSlots, book, reset, SlotTaken, TooMany, BookingFailed };
