'use strict';

const express = require('express');
const { waitUntil } = require('@vercel/functions');

const { config } = require('../config');
const booking = require('../lib/booking');
const topics = require('../lib/booking-topics');
const { validateFields, spamCheck } = require('../lib/validate');
const mailer = require('../lib/mailer');
const { log, hashIp } = require('../lib/logger');
const { originCheck, formLimiter } = require('../middleware/security');

const router = express.Router();

/** Ways to reach a person when the calendar cannot help. */
const fallback = {
  phone: config.company.phone,
  email: config.company.email,
  link: config.booking.fallbackUrl || null,
};

/** Email the team without making the visitor wait. Vercel keeps the function alive for it. */
function tellTeam(message) {
  waitUntil(Promise.resolve(mailer.sendNotification(message)).catch(() => false));
}

/** Warn the team that bookings are down, at most every three hours from one instance. */
let warnedAt = 0;
function warnTeam(reason, detail) {
  if (reason === 'not-configured' || Date.now() - warnedAt < 3 * 60 * 60 * 1000) return;
  warnedAt = Date.now();
  tellTeam({
    subject: 'Action needed: online booking is not working',
    title: 'The booking page cannot reach Google Calendar',
    fields: {
      Reason: [reason, detail].filter(Boolean).join(', '),
      'What visitors see': 'The phone number and email address, and no free times.',
      'What to do': 'See DEPLOYMENT.md, section 5c, "If bookings stop".',
    },
  });
}

// --- Checks on what was typed ------------------------------------------------------------

/** The name goes into an email to an address nobody has checked, so it has to be a name. */
const nameOnly = (v) => (/\d|[/@:]|[^\s.]\.[a-z]{2,}/i.test(v) ? 'Enter just your name.' : null);

const tidyEmail = (v) => (/\.\.|^\.|\.@|@\./.test(v) ? 'Please check this email address.' : null);

/** Enough digits to ring: Indian numbers with or without +91, others with their country code. */
function callable(v) {
  const digits = v.replace(/\D/g, '');
  const ok = /^\+91/.test(v.replace(/[\s()-]/g, ''))
    ? digits.length === 12
    : v.startsWith('+')
      ? digits.length >= 8 && digits.length <= 15
      : digits.length >= 10 && digits.length <= 12;
  return ok ? null : 'Enter the full number. If it is outside India, start with + and the country code.';
}

function realDate(v) {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v)
    ? null
    : 'Pick a date.';
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readForm(body) {
  const { values, errors } = validateFields(
    // 0044 and +44 are the same call.
    { ...body, phone: typeof body.phone === 'string' ? body.phone.trim().replace(/^00/, '+') : body.phone },
    {
      type: { required: true, type: 'text', oneOf: ['video', 'phone'] },
      date: { required: true, type: 'text', max: 10, custom: realDate },
      time: { required: true, type: 'text', regex: /^([01]\d|2[0-3]):[0-5]\d$/, regexError: 'Pick a time.' },
      name: { required: true, type: 'text', min: 2, max: 60, custom: nameOnly },
      email: { required: true, type: 'email', custom: tidyEmail },
      phone: { required: false, type: 'phone', custom: callable },
      company: { required: false, type: 'text', max: 120 },
      topic: { required: false, type: 'text', oneOf: topics },
      note: { required: false, type: 'longtext', max: 1000 },
      consent: { required: true, type: 'checkbox' },
    }
  );
  if (values.type === 'phone' && !values.phone) errors.phone = 'We need a number to call you on.';
  values.requestId = typeof body.requestId === 'string' && UUID.test(body.requestId) ? body.requestId.toLowerCase() : null;
  return { values, errors };
}

/** What the team reads about a booking, made or not. */
const teamFields = (v, more) => ({
  When: `${v.date} at ${v.time}, India time`,
  Type: v.type === 'phone' ? 'Phone call' : 'Video call',
  Name: v.name,
  Phone: v.phone,
  Email: v.email,
  Company: v.company,
  About: v.topic,
  Note: v.note,
  ...more,
});

// --- Answers ---------------------------------------------------------------------------------

const FAILED = {
  'google-meet': 'We could not create the video link, so your call is not booked. Please choose a phone call instead, or contact us directly.',
  'google-details': 'Google did not accept these details, so your call is not booked. Please check your email address, or contact us directly.',
  'google-unsure': 'We could not confirm your booking, so please treat it as not booked. If a calendar invitation from us arrives by email, the call is on.',
};

/** Turn a booking error into an answer that says where the visitor stands. */
function answer(res, err, values) {
  if (err instanceof booking.SlotTaken) {
    return res.status(409).json({
      ok: false,
      taken: true,
      error: 'That time has been taken, so nothing was booked. Please pick another time.',
    });
  }
  if (err instanceof booking.TooMany) {
    return res.status(429).json({
      ok: false,
      error: 'We cannot take another online booking with these details, so nothing was booked. Please contact us and we will arrange it.',
      fallback,
    });
  }

  const reason = err instanceof booking.BookingFailed ? err.reason : 'unexpected';
  log('error', 'booking.failed', { reason, detail: err.detail || err.name });
  if (values && reason !== 'not-configured') {
    tellTeam({
      subject: `Action needed: a consultation could not be booked for ${values.name}`,
      title: 'A consultation could not be booked. Please contact this person.',
      replyTo: values.email,
      fields: teamFields(values, {
        Reason: reason === 'google-unsure' ? 'Google gave no clear answer. Check the calendar: the event may be there.' : reason,
      }),
    });
  }
  return res.status(503).json({
    ok: false,
    unsure: reason === 'google-unsure',
    error: FAILED[reason] || 'We could not reach our calendar, so your call is not booked.',
    fallback,
  });
}

// GET /api/booking/slots
router.get('/slots', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const days = await booking.freeSlots();
    return res.json({ ok: true, zone: 'India time', minutes: config.booking.minutes, days });
  } catch (err) {
    const reason = err instanceof booking.BookingFailed ? err.reason : err.name;
    log('error', 'booking.slots-failed', { reason, detail: err.detail });
    warnTeam(reason, err.detail);
    return res.status(503).json({ ok: false, error: 'We cannot show free times just now.', fallback });
  }
});

const tooOften = {
  ok: false,
  error: 'There have been too many tries from your network, so this one was not sent and booked nothing. Please wait 15 minutes, or contact us directly.',
  fallback,
};

// POST /api/booking
router.post('/', formLimiter(tooOften), originCheck, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  let values;
  try {
    const body = req.body || {};
    const spam = spamCheck(body);
    if (spam) {
      // Unlike the other forms, this never pretends to have worked: someone may be waiting for the call.
      log('warn', 'spam.blocked', { kind: 'booking', reason: spam, ipHash: hashIp(req.ip) });
      return res.status(400).json({
        ok: false,
        error: `Your call is not booked. Please try again, or call ${config.company.phone}.`,
        fallback,
      });
    }

    const form = readForm(body);
    if (Object.keys(form.errors).length) {
      return res.status(400).json({
        ok: false,
        error: 'Please correct the marked fields. Nothing has been booked yet.',
        errors: form.errors,
      });
    }

    values = form.values;
    const made = await booking.book(values);
    const linkMissing = values.type === 'video' && !made.meetLink;
    tellTeam({
      subject: `${linkMissing ? 'Action needed: ' : ''}Consultation booked: ${values.name}`,
      title: linkMissing ? 'Consultation booked, but Google gave no Meet link. Please send one.' : 'New consultation booked',
      replyTo: values.email,
      fields: teamFields(values, { 'Meet link': made.meetLink }),
    });
    return res.json({ ok: true, booking: made });
  } catch (err) {
    return answer(res, err, values);
  }
});

/** Forget the last warning. For tests. */
router.reset = () => {
  warnedAt = 0;
};

module.exports = router;
