'use strict';

require('dotenv').config();

const path = require('path');

/** Parse a boolean-ish env var. */
function bool(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return /^(1|true|yes|on)$/i.test(String(value));
}

/** Parse an integer env var with a fallback. */
function int(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

const env = process.env.NODE_ENV || 'production';
const isProd = env === 'production';

/** True inside a Vercel Function. The platform sets VERCEL itself. */
const onVercel = Boolean(process.env.VERCEL);

/**
 * Origins that may post to the API when ALLOWED_ORIGINS is not set. On Vercel the
 * public hosts are known, so the check is on by default there rather than inert.
 * The VERCEL_* values are this deployment's own hostnames, which keeps forms
 * working on preview deployments.
 */
function defaultOrigins() {
  if (!onVercel) return [];
  return ['https://www.arysec.in', 'https://arysec.in', 'https://academy.arysec.in'].concat(
    [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
      .filter(Boolean)
      .map((host) => `https://${host}`)
  );
}

function originList(value) {
  const listed = (value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return listed.length ? listed : defaultOrigins();
}

const config = {
  env,
  isProd,
  port: int(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',

  /**
   * Number of reverse proxies in front of the app. Rate limiting reads the client IP
   * from X-Forwarded-For, so this MUST match the real deployment: too high and a
   * client can spoof its own IP to evade limits.
   *
   * Vercel puts exactly one proxy in front of a function and overwrites any
   * X-Forwarded-For the client sent, so 1 is correct there. With 0, every visitor
   * shares the proxy's address and therefore one rate-limit allowance.
   */
  trustProxy: int(process.env.TRUST_PROXY, onVercel ? 1 : 0),

  /**
   * Origins allowed to POST to the API. Requests carrying an Origin or Referer header
   * that is not on this list are rejected — a simple, dependency-free CSRF defence for
   * an API that uses no cookies or ambient authority.
   */
  allowedOrigins: originList(process.env.ALLOWED_ORIGINS),

  publicDir: path.join(__dirname, '..', 'public'),

  /**
   * Hosts served from public/academy/ instead of the site root. The generator
   * emits the academy inside the main output so a single deployment serves both
   * domains; this list is what maps the subdomain onto that directory.
   */
  academyHosts: (process.env.ACADEMY_HOSTS || 'academy.arysec.in')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  /** Where /academy/... on the main domain is redirected, so no page has two addresses. */
  academyOrigin: process.env.ACADEMY_ORIGIN || 'https://academy.arysec.in',
  /**
   * Canonical hosts of the main site. Only these redirect /academy/... away to
   * the subdomain: on a preview deployment, a staging host or localhost the
   * subdomain does not resolve, so the academy is served in place instead and
   * stays browsable.
   */
  siteHosts: (process.env.SITE_HOSTS || 'www.arysec.in,arysec.in')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  academyDir: 'academy',
  /**
   * Vercel Functions can only write under /tmp, and /tmp is wiped between cold
   * starts and not shared across concurrent instances — so this keeps the API from
   * throwing (EROFS) on every submission, but it is not durable storage on Vercel.
   * Set DB_FILE / UPLOAD_DIR to a real persistent store (a hosted Postgres, Vercel
   * Blob, S3, etc.) before relying on this for anything beyond "don't crash".
   */
  uploadDir: process.env.UPLOAD_DIR || (onVercel ? '/tmp/arysec-uploads' : path.join(__dirname, 'uploads')),
  dbFile:
    process.env.DB_FILE || (onVercel ? '/tmp/arysec-submissions.db' : path.join(__dirname, 'data', 'submissions.db')),
  /**
   * True when a stored submission will not outlive this function instance. Email is
   * then the only copy anyone will ever see, so the API must not tell a visitor their
   * message was received unless that email was accepted. See confirmReceipt() in
   * routes/api.js.
   */
  storageIsEphemeral: onVercel && !process.env.DB_FILE,

  /** Max accepted JSON body. Form payloads are small; anything larger is abuse. */
  jsonLimit: process.env.JSON_LIMIT || '32kb',
  /**
   * Vercel rejects any request body over 4.5 MB before the function runs, so the
   * limit has to sit below that. Keep it in step with the limits quoted on the
   * careers and onboarding forms and checked in build/static/js/.
   */
  maxUploadBytes: int(process.env.MAX_UPLOAD_BYTES, 4 * 1024 * 1024),

  /** Minimum seconds between page load and submit. Bots post instantly. */
  minFormSeconds: int(process.env.MIN_FORM_SECONDS, 3),
  maxFormAgeSeconds: int(process.env.MAX_FORM_AGE_SECONDS, 60 * 60 * 6),

  rateLimit: {
    windowMs: int(process.env.RATE_WINDOW_MS, 15 * 60 * 1000),
    formMax: int(process.env.RATE_FORM_MAX, 5),
    globalMax: int(process.env.RATE_GLOBAL_MAX, 300),
  },

  mail: {
    enabled: bool(process.env.SMTP_HOST, false),
    host: process.env.SMTP_HOST || '',
    port: int(process.env.SMTP_PORT, 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Arysec Website <no-reply@arysec.in>',
    to: process.env.MAIL_TO || 'info@arysec.in',
    careersTo: process.env.MAIL_CAREERS_TO || 'careers@arysec.in',
    /** Academy enquiries. Falls back to the general mailbox until a
     *  dedicated training address exists. */
    academyTo: process.env.MAIL_ACADEMY_TO || process.env.MAIL_TO || 'info@arysec.in',
  },

  hr: {
    secret: process.env.HR_API_SECRET || '',
    scriptUrl: process.env.HR_GOOGLE_SCRIPT_URL || '',
    sheetId: process.env.HR_GOOGLE_SHEET_ID || '',
    submissionsFolderId: process.env.HR_SUBMISSIONS_FOLDER_ID || '',
  },

  company: {
    name: 'Arysec Consultancy LLP',
    email: 'info@arysec.in',
    phone: '+91 90048 57727',
  },
};

/**
 * Fail fast on a misconfigured production deployment rather than starting in a
 * state where enquiries are silently dropped or the CSRF check is inert.
 */
function validate() {
  const problems = [];
  if (config.isProd) {
    if (!config.allowedOrigins.length) {
      problems.push('ALLOWED_ORIGINS must be set in production (comma-separated list of site origins).');
    }
    if (!config.mail.enabled) {
      problems.push(
        config.storageIsEphemeral
          ? 'SMTP_HOST is not set and storage is temporary: every form will return an error until email is configured.'
          : 'SMTP_HOST is not set: submissions will be stored in the database but nobody will be notified by email.'
      );
    }
  }
  return problems;
}

module.exports = { config, validate };
