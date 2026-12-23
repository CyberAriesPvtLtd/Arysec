'use strict';

/**
 * Tests for behaviour that only exists on Vercel: what the API tells a visitor when
 * nothing was saved, the routing middleware, and the headers set in vercel.json.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arysec-hosting-test-'));
process.env.VERCEL = '1';
process.env.VERCEL_URL = 'arysec-preview.vercel.app';
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.RATE_FORM_MAX = '1000';
process.env.RATE_GLOBAL_MAX = '5000';
process.env.MIN_FORM_SECONDS = '0';
// Force the "nothing configured" state regardless of the machine's own .env.
['SMTP_HOST', 'ALLOWED_ORIGINS', 'TRUST_PROXY', 'DB_FILE'].forEach((k) => (process.env[k] = ''));

const { config } = require('../server/config');
config.dbFile = path.join(tmpDir, 'test.db');
config.uploadDir = path.join(tmpDir, 'uploads');

// The routes hold a reference to sendNotification, so it is replaced before they load.
const mailer = require('../server/lib/mailer');
let mailAccepted = false;
const outbox = [];
mailer.sendNotification = async (message) => {
  if (mailAccepted) outbox.push(message);
  return mailAccepted;
};

const { createApp } = require('../server/app');
const { closeDb } = require('../server/lib/db');

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = createApp().listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  closeDb();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test.beforeEach(() => {
  mailAccepted = false;
  outbox.length = 0;
});

const stamp = () => String(Date.now() - 5000);

function post(pathname, body, headers) {
  return fetch(base + pathname, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify({ website: '', formLoadedAt: stamp(), ...body }),
  });
}

const person = { name: 'Test Person', email: 'test@example.com', message: 'A long enough message.', consent: 'yes' };

const FORMS = [
  ['/api/contact', person],
  ['/api/academy-enquiry', person],
  ['/api/resource-request', { ...person, resource: 'A guide' }],
  ['/api/newsletter', { email: 'test@example.com' }],
];

for (const [route, body] of FORMS) {
  test(`${route} does not claim success when the message was not delivered`, async () => {
    const res = await post(route, body);
    assert.equal(res.status, 503);
    const data = await res.json();
    assert.equal(data.ok, false);
    assert.match(data.error, /info@arysec\.in/);
    assert.equal(data.fallbackEmail, 'info@arysec.in');
  });

  test(`${route} succeeds once the email is accepted`, async () => {
    mailAccepted = true;
    const res = await post(route, body);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
    assert.equal(outbox.length, 1);
  });
}

function applyWith(bytes, type, filename) {
  const form = new FormData();
  Object.entries({ ...person, role: 'Security Analyst (SOC)', website: '', formLoadedAt: stamp() }).forEach(([k, v]) =>
    form.append(k, v)
  );
  form.append('cv', new Blob([bytes], { type }), filename);
  return fetch(base + '/api/careers', { method: 'POST', headers: { Accept: 'application/json' }, body: form });
}
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

test('a job application points at the careers mailbox when it was not delivered', async () => {
  const res = await applyWith('%PDF-1.4', 'application/pdf', 'cv.pdf');
  assert.equal(res.status, 503);
  assert.equal((await res.json()).fallbackEmail, 'careers@arysec.in');
});

test('a real Word document is accepted as a CV', async () => {
  mailAccepted = true;
  const res = await applyWith(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]), DOCX, 'cv.docx');
  assert.equal(res.status, 200);
});

test('a CV keeps its file name when the name is not in English', async () => {
  mailAccepted = true;
  const res = await applyWith('%PDF-1.4', 'application/pdf', 'परिचय José.pdf');
  assert.equal(res.status, 200);
  assert.equal(outbox[0].attachments[0].filename, 'परिचय José.pdf');
});

test('a file that only claims to be a Word document is refused', async () => {
  mailAccepted = true;
  const res = await applyWith('MZ not a document', DOCX, 'cv.docx');
  assert.equal(res.status, 400);
});

test('Vercel defaults: one trusted proxy, own origins only, uploads under the platform limit', async () => {
  assert.equal(config.trustProxy, 1);
  assert.ok(config.maxUploadBytes < 4.5 * 1024 * 1024);
  mailAccepted = true;

  const refused = await post('/api/contact', person, { Origin: 'https://evil.example' });
  assert.equal(refused.status, 403);
  for (const origin of ['https://www.arysec.in', 'https://academy.arysec.in', 'https://arysec-preview.vercel.app']) {
    const res = await post('/api/contact', person, { Origin: origin });
    assert.equal(res.status, 200, origin);
  }
});

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

async function route(url, method) {
  const { default: middleware } = await import('../middleware.js');
  const { host } = new URL(url);
  return middleware(new Request(url, { method: method || 'GET', headers: { host } }));
}

test('addresses without a trailing slash redirect to the canonical page', async () => {
  const res = await route('https://www.arysec.in/about?utm_source=x');
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'https://www.arysec.in/about/?utm_source=x');

  const academy = await route('https://academy.arysec.in/programmes/secure-coding');
  assert.equal(academy.headers.get('location'), 'https://academy.arysec.in/programmes/secure-coding/');
});

test('files, API calls and platform paths are never redirected', async () => {
  for (const p of ['/', '/about/', '/robots.txt', '/llms.txt', '/api/contact', '/.well-known/security.txt', '/_vercel/insights/view']) {
    const res = await route('https://www.arysec.in' + p);
    assert.equal(res.headers.get('location'), null, p);
  }
  assert.equal((await route('https://www.arysec.in/about', 'POST')).headers.get('location'), null);
});

test('the academy host still maps onto /academy/', async () => {
  const res = await route('https://academy.arysec.in/llms.txt');
  assert.equal(new URL(res.headers.get('x-middleware-rewrite')).pathname, '/academy/llms.txt');
  const api = await route('https://academy.arysec.in/api/academy-enquiry', 'POST');
  assert.equal(api.headers.get('x-middleware-rewrite'), null);
});

// ---------------------------------------------------------------------------
// vercel.json
// ---------------------------------------------------------------------------

test('static pages carry the same security policy as the server', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  const { CSP_DIRECTIVES } = require('../server/middleware/security');
  const all = vercel.headers.find((h) => h.source === '/(.*)');
  const header = (name) => all.headers.find((h) => h.key === name).value;

  const expected = Object.entries({ ...CSP_DIRECTIVES, upgradeInsecureRequests: [] })
    .map(([k, v]) => [k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), ...v].join(' '))
    .join(';');
  assert.equal(header('Content-Security-Policy'), expected);
  assert.equal(header('X-Content-Type-Options'), 'nosniff');
  assert.equal(header('X-Frame-Options'), 'DENY');
  assert.equal(header('Referrer-Policy'), 'strict-origin-when-cross-origin');
});

test('an address that matches nothing gets the 404 page, not the home page', () => {
  // Vercel sees Express in package.json and appends its own "/(.*)" -> "/" rule, which
  // served the home page with a 200 for every mistyped address. These two rewrites must
  // stay last so that they answer first.
  const { rewrites } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  assert.deepEqual(rewrites.slice(-2), [
    { source: '/academy/(.*)', destination: '/academy/404.html', statusCode: 404 },
    { source: '/((?!api/|_vercel/).*)', destination: '/404.html', statusCode: 404 },
  ]);
});
