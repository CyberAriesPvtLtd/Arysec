'use strict';

/**
 * An in-memory stand-in for the parts of Google Calendar that booking uses. It answers the
 * same addresses with the same shapes, so the real code runs unchanged and nothing leaves
 * the machine. Set the switches on the returned object to make Google misbehave.
 */
function fakeGoogle() {
  const g = {
    events: new Map(),
    busy: [], // [{ start, end }] other things on the calendar
    calls: [],
    token: 'ok', // 'ok' | 'revoked' | 'expired-once'
    freeBusy: 'ok', // 'ok' | 'calendar-error' | 'down'
    insert: 'ok', // 'ok' | 'down' | 'down-but-made' | 'refused' | 'lost-request' | 'lost-reply' | 'no-meet' | 'silent' | 'clash'
    blind: 0, // how many busy checks miss events made a moment ago
    reads: [], // answers for the next look-ups of one event: 'down', 'missing' or 'ok'
    meet: 'ready', // 'ready' | 'pending-once' | 'failure' | 'never'
    delay: 0,
  };
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const overlaps = (a, b) => new Date(a.start) < new Date(b.end) && new Date(b.start) < new Date(a.end);

  function withMeet(event, conferenceData) {
    if (!conferenceData) return event;
    const ready = { status: { statusCode: 'success' } };
    const link = `https://meet.google.com/fake-${event.id.slice(-6)}`;
    if (g.meet === 'ready') return { ...event, hangoutLink: link, conferenceData: { createRequest: ready } };
    if (g.meet === 'failure') return { ...event, conferenceData: { createRequest: { status: { statusCode: 'failure' } } } };
    return { ...event, conferenceData: { createRequest: { status: { statusCode: 'pending' } } }, laterLink: g.meet === 'pending-once' ? link : null };
  }

  g.fetch = async (url, options = {}) => {
    const u = new URL(String(url));
    const method = options.method || 'GET';
    g.calls.push({ method, url: u, headers: options.headers || {}, body: options.body });
    if (g.delay) await new Promise((r) => setTimeout(r, g.delay));

    if (u.host === 'oauth2.googleapis.com') {
      if (g.token === 'revoked') return json(400, { error: 'invalid_grant' });
      return json(200, { access_token: `token-${g.calls.length}`, expires_in: 3599 });
    }
    if (g.token === 'expired-once') {
      g.token = 'ok';
      return json(401, { error: { message: 'Invalid Credentials' } });
    }
    if (u.pathname.endsWith('/freeBusy')) {
      if (g.freeBusy === 'down') return json(503, { error: { message: 'Backend Error' } });
      const { timeMin, timeMax, items } = JSON.parse(options.body);
      const id = items[0].id;
      if (g.freeBusy === 'calendar-error') return json(200, { calendars: { [id]: { errors: [{ reason: 'notFound' }], busy: [] } } });
      const booked = [...g.events.values()].filter((e) => e.status !== 'cancelled' && e.transparency !== 'transparent').map((e) => ({ start: e.start.dateTime, end: e.end.dateTime }));
      if (g.blind > 0) {
        g.blind -= 1;
        booked.length = 0;
      }
      const busy = g.busy.concat(booked).filter((b) => overlaps(b, { start: timeMin, end: timeMax }));
      return json(200, { calendars: { [id]: { busy } } });
    }

    const id = u.pathname.split('/events/')[1];
    if (method === 'GET' && !id) {
      const [key, value] = u.searchParams.get('privateExtendedProperty').split('=');
      const items = [...g.events.values()].filter(
        (e) => e.status !== 'cancelled' && e.extendedProperties.private[key] === value && new Date(e.end.dateTime) > new Date(u.searchParams.get('timeMin'))
      );
      return json(200, { items });
    }
    if (method === 'GET') {
      const next = g.reads.shift();
      if (next === 'down') return json(503, { error: { message: 'Backend Error' } });
      if (next === 'missing') return json(404, { error: { message: 'Not Found' } });
      const e = g.events.get(id);
      if (!e) return json(404, { error: { message: 'Not Found' } });
      if (e.laterLink) {
        e.hangoutLink = e.laterLink;
        e.laterLink = null;
        e.conferenceData.createRequest.status.statusCode = 'success';
      }
      return json(200, e);
    }

    const body = JSON.parse(options.body);
    if (g.insert === 'down') return json(500, { error: { message: 'Backend Error' } });
    if (g.insert === 'refused') return json(400, { error: { message: 'Invalid attendee email.' } });
    if (g.insert === 'lost-request') throw new TypeError('fetch failed');
    if (g.insert === 'no-meet' && body.conferenceData) return json(400, { error: { message: 'Invalid conference type value.' } });
    if (g.insert === 'clash') {
      // Two events with one id accepted at the same instant: Google keeps the other one.
      g.events.set(body.id, { ...body, status: 'confirmed', extendedProperties: { private: { ref: 'someone-else' } } });
      return json(200, { ...body, status: 'confirmed' });
    }
    if (g.events.has(body.id)) {
      return json(409, { error: { message: 'The requested identifier already exists.' } });
    }
    const { conferenceData, ...rest } = body;
    const event = withMeet({ status: 'confirmed', created: new Date().toISOString(), ...rest, id: body.id }, conferenceData);
    if (g.insert === 'silent') return json(200, {});
    g.events.set(event.id, event);
    if (g.insert === 'down-but-made') return json(503, { error: { message: 'Backend Error' } });
    if (g.insert === 'lost-reply') throw new TypeError('fetch failed');
    return json(200, event);
  };

  return g;
}

module.exports = { fakeGoogle };
