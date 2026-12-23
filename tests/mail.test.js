'use strict';

/**
 * Email settings and delivery, tested against a real SMTP conversation. The other test
 * files replace the mail function, which is how a fault that switched email off for
 * every real mail server went unnoticed.
 */

const test = require('node:test');
const assert = require('node:assert');
const net = require('net');
const { execFileSync } = require('child_process');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const NONE = {
  VERCEL: '', SMTP_HOST: '', SMTP_PORT: '', SMTP_SECURE: '', SMTP_USER: '', SMTP_PASS: '', MAIL_FROM: '',
  MAIL_TO: '', DB_FILE: '', UPLOAD_DIR: '', LOG_LEVEL: '',
};

/** Run code in a fresh process with exactly these settings, and return what it prints as JSON. */
function run(env, code) {
  const out = execFileSync(process.execPath, ['-e', code], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'test', ...NONE, ...env }, timeout: 15000,
    encoding: 'utf8',
  });
  return JSON.parse(out.trim().split('\n').pop());
}
const settings = (env) =>
  run(env, "const { config } = require('./server/config'); console.log(JSON.stringify(config))");

test('a mail server name switches email on', () => {
  for (const host of ['smtp.gmail.com', 'smtp.office365.com', 'mail.example.com']) {
    assert.equal(settings({ SMTP_HOST: host }).mail.enabled, true, host);
  }
  assert.equal(settings({}).mail.enabled, false);
});

test('port 465 uses a secure connection without a second setting', () => {
  assert.equal(settings({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '465' }).mail.secure, true);
  assert.equal(settings({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '587' }).mail.secure, false);
  assert.equal(settings({ SMTP_HOST: 'smtp.example.com' }).mail.secure, false);
  assert.equal(settings({ SMTP_HOST: 'smtp.example.com', SMTP_SECURE: 'true' }).mail.secure, true);
  // Left over from a copied example file: port 465 cannot work any other way.
  assert.equal(settings({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '465', SMTP_SECURE: 'false' }).mail.secure, true);
});

test('mail is sent from the mailbox that logs in, unless another sender is set', () => {
  const host = { SMTP_HOST: 'smtp.example.com', SMTP_USER: 'website@example.com' };
  assert.equal(settings(host).mail.from, 'Arysec Website <website@example.com>');
  assert.equal(settings({ ...host, MAIL_FROM: 'Forms <forms@example.com>' }).mail.from, 'Forms <forms@example.com>');
  // Some relays log in with a key rather than an address.
  assert.equal(settings({ ...host, SMTP_USER: 'apikey' }).mail.from, 'Arysec Website <no-reply@arysec.in>');
});

test('on Vercel no file path counts as lasting storage', () => {
  const config = settings({ VERCEL: '1', DB_FILE: './server/data/submissions.db', UPLOAD_DIR: './server/uploads' });
  assert.equal(config.storageIsEphemeral, true);
  assert.match(config.dbFile, /^\/tmp\//);
  assert.match(config.uploadDir, /^\/tmp\//);
});

test('a stalled mail server gives up well inside the hosting time limit', () => {
  const limits = run(
    { SMTP_HOST: 'smtp.example.com' },
    "const t = require('./server/lib/mailer').getTransporter().options; console.log(JSON.stringify([t.dnsTimeout, t.connectionTimeout, t.greetingTimeout, t.socketTimeout]))"
  );
  assert.equal(limits.length, 4);
  limits.forEach((ms) => assert.ok(ms > 0 && ms <= 20000, String(ms)));
});

test('a failed or skipped email never writes the visitor’s name to the logs', () => {
  const send =
    "require('./server/lib/mailer').sendNotification({ subject: 'Website enquiry: VAPT - Asha Rao', title: 'New website enquiry', fields: { Name: 'Asha Rao' } })";
  for (const env of [{}, { SMTP_HOST: '127.0.0.1', SMTP_PORT: '1' }]) {
    const out = execFileSync(process.execPath, ['-e', `process.stderr.write = process.stdout.write.bind(process.stdout); ${send}`], {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: 'test', ...NONE, ...env }, timeout: 15000,
      encoding: 'utf8',
    });
    assert.match(out, /mail\.(skipped|failed)/);
    assert.match(out, /New website enquiry/);
    assert.doesNotMatch(out, /Asha/);
  }
});

test('an enquiry reaches a real mail server', async () => {
  let received = '';
  const server = net.createServer((socket) => {
    let inData = false;
    socket.write('220 test ESMTP\r\n');
    socket.on('data', (chunk) => {
      const text = chunk.toString();
      if (inData) {
        received += text;
        if (/\r\n\.\r\n$/.test(received)) {
          inData = false;
          socket.write('250 accepted\r\n');
        }
        return;
      }
      for (const line of text.split('\r\n').filter(Boolean)) {
        if (/^DATA/i.test(line)) {
          inData = true;
          socket.write('354 go on\r\n');
        } else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
    socket.on('error', () => {});
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  const { config } = require('../server/config');
  Object.assign(config.mail, { enabled: true, host: '127.0.0.1', port: server.address().port, secure: false, user: '', from: 'website@example.com', to: 'team@example.com' });
  const { sendNotification } = require('../server/lib/mailer');
  const sent = await sendNotification({
    subject: 'Website enquiry',
    title: 'New website enquiry',
    replyTo: 'visitor@example.com',
    fields: { Name: 'Test Person', Phone: '+91 90000 00000' },
  });
  await new Promise((resolve) => server.close(resolve));

  assert.equal(sent, true);
  assert.match(received, /To: team@example\.com/);
  assert.match(received, /Reply-To: visitor@example\.com/);
  assert.match(received, /Test Person/);
});

test('a password is never sent over an unencrypted connection', () => {
  const options = (env) =>
    run({ SMTP_HOST: 'smtp.example.com', ...env }, "console.log(JSON.stringify(require('./server/lib/mailer').getTransporter().options))");
  assert.equal(options({ SMTP_USER: 'website@example.com', SMTP_PASS: 'x' }).requireTLS, true);
  assert.equal(options({}).requireTLS, false);
});

test('on Vercel a database fault does not stop the email', () => {
  const status = run(
    { VERCEL: '1', SMTP_HOST: 'smtp.example.com', LOG_LEVEL: 'silent', MIN_FORM_SECONDS: '0' },
    `const { config } = require('./server/config');
     config.dbFile = '/dev/null/submissions.db';
     const mailer = require('./server/lib/mailer');
     let mails = 0;
     mailer.sendNotification = async () => { mails += 1; return true; };
     const server = require('./server/app').createApp().listen(0, '127.0.0.1', async () => {
       const base = 'http://127.0.0.1:' + server.address().port;
       const send = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://www.arysec.in' }, body: JSON.stringify(body) });
       const a = await send('/api/contact', { name: 'Test Person', email: 'test@example.com', message: 'A long enough message.', consent: 'yes' });
       const b = await send('/api/newsletter', { email: 'test@example.com', consent: 'yes' });
       console.log(JSON.stringify([a.status, b.status, mails]));
       process.exit(0);
     });`
  );
  assert.deepEqual(status, [200, 200, 2]);
});
