# Deployment Guide

Practical steps to get the Arysec Consultancy LLP website into production. Assumes Ubuntu/Debian
with a domain pointing at the server.

---

## 1. Prerequisites

- Node.js 24 LTS (`package.json` pins it; the SQLite driver has no build for Node 26)
- A reverse proxy for TLS — nginx below, but Caddy or a cloud load balancer work equally well
- SMTP credentials for sending notification email
- DNS `A`/`AAAA` records for `arysec.in`, `www.arysec.in` and `academy.arysec.in`

---

## 2. Install

```bash
sudo adduser --system --group --home /srv/arysec arysec
sudo -u arysec git clone <repository-url> /srv/arysec/site
cd /srv/arysec/site

sudo -u arysec npm ci --omit=dev
sudo -u arysec cp .env.example .env
sudo -u arysec chmod 600 .env
```

Edit `.env`. The values that matter most:

```ini
NODE_ENV=production
PORT=3000
TRUST_PROXY=1                                       # 1 behind a single nginx
ALLOWED_ORIGINS=https://www.arysec.in,https://arysec.in,https://academy.arysec.in

ACADEMY_HOSTS=academy.arysec.in                     # served from public/academy/
ACADEMY_ORIGIN=https://academy.arysec.in
SITE_HOSTS=www.arysec.in,arysec.in                  # these redirect /academy/ away

SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
MAIL_TO=info@arysec.in
MAIL_CAREERS_TO=careers@arysec.in
MAIL_ACADEMY_TO=                                    # falls back to MAIL_TO

IP_HASH_SALT=<output of: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

`TRUST_PROXY` must match the real number of proxies in front of the app. Set it too high and a client
can spoof `X-Forwarded-For` to evade rate limiting; too low and every request looks like it came from
the proxy, so one visitor's flood blocks everyone.

Build and smoke-test:

```bash
sudo -u arysec npm run build
sudo -u arysec npm run check      # link, anchor, metadata and CSP verification
sudo -u arysec npm test
```

---

## 3. Run under systemd

`/etc/systemd/system/arysec.service`:

```ini
[Unit]
Description=Arysec Consultancy website
After=network.target

[Service]
Type=simple
User=arysec
Group=arysec
WorkingDirectory=/srv/arysec/site
ExecStart=/usr/bin/node server/server.js
Restart=on-failure
RestartSec=5
Environment=NODE_ENV=production

# Hardening — the process only needs to write its own data and upload directories.
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
RestrictNamespaces=true
LockPersonality=true
MemoryDenyWriteExecute=true
ReadWritePaths=/srv/arysec/site/server/data /srv/arysec/site/server/uploads

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now arysec
sudo systemctl status arysec
journalctl -u arysec -f          # logs are line-delimited JSON
```

---

## 4. nginx and TLS

`/etc/nginx/sites-available/arysec`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name arysec.in www.arysec.in;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://www.arysec.in$request_uri; }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name arysec.in;
    ssl_certificate     /etc/letsencrypt/live/arysec.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/arysec.in/privkey.pem;
    return 301 https://www.arysec.in$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.arysec.in;

    ssl_certificate     /etc/letsencrypt/live/arysec.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/arysec.in/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;

    # Uploads are capped at 4 MB by the app; stop larger bodies at the edge.
    client_max_body_size 6m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }
}
```

The application sets its own security headers (CSP, HSTS, `nosniff`, `frame-ancestors`), so nginx
does not need to add them. If you add them anyway, do not duplicate the CSP — two policies intersect
and will likely break the site.

The academy subdomain proxies to the same application. The app picks the site by
`Host`, so nothing changes here except the certificate and the name:

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name academy.arysec.in;

    ssl_certificate     /etc/letsencrypt/live/arysec.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/arysec.in/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;   # the app routes on this
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }
}
```

`proxy_set_header Host $host` matters: the application reads the Host header to
decide which site to serve. Rewriting it to a fixed value would serve the main
site on the subdomain.

Add `academy.arysec.in` to the port 80 block's `server_name` as well, so ACME
challenges reach the same webroot.

```bash
sudo ln -s /etc/nginx/sites-available/arysec /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d arysec.in -d www.arysec.in -d academy.arysec.in
```

---

## 5. Verify

```bash
curl -sI https://www.arysec.in/ | head -20            # 200 + security headers
curl -s  https://www.arysec.in/api/health             # {"ok":true,...}
curl -sI https://www.arysec.in/about | grep -i location # 301 to /about/
curl -s  https://www.arysec.in/does-not-exist -o /dev/null -w '%{http_code}\n'   # 404
curl -s  https://www.arysec.in/sitemap.xml | head -5
curl -s  https://www.arysec.in/.well-known/security.txt

# Academy subdomain
curl -sI https://academy.arysec.in/ | head -20                       # 200
curl -s  https://academy.arysec.in/ | grep -o 'canonical[^>]*'       # academy.arysec.in
curl -sI https://www.arysec.in/academy/ | grep -i location           # 301 to the subdomain
curl -s  https://academy.arysec.in/robots.txt                        # its own sitemap line
curl -s  https://academy.arysec.in/programmes/ -o /dev/null -w '%{http_code}\n'   # 200
curl -s  https://www.arysec.in/programmes/  -o /dev/null -w '%{http_code}\n'      # 404
```

Then submit the contact form once and confirm the email arrives and the row is stored:

```bash
sudo -u arysec npm run submissions
```

Worth running against the live site: [Mozilla Observatory](https://observatory.mozilla.org/),
[SSL Labs](https://www.ssllabs.com/ssltest/), and Lighthouse.

---

## 5a. Vercel

`vercel.json` carries the same routing for the Vercel deployment, where there is
no nginx in front:

- `academy.arysec.in/*` is rewritten to `/academy/*`, so the subdomain serves the
  academy build from its own root.
- `/academy/*` on `www.arysec.in` and `arysec.in` is redirected to
  `https://academy.arysec.in/*`.

The redirect is scoped to those two hosts on purpose. Preview deployments serve
`/academy/...` in place, because the subdomain does not resolve there and
bouncing to it would make the academy impossible to review.

The sources are written as `/academy/(.*)` with a `$1` destination rather than
`/academy/:path*`. The named form does not match a path ending in a slash, so it
silently missed every real page URL on this site — every canonical URL here ends
in a trailing slash. Verify after any change to these rules:

```bash
curl -sI https://www.arysec.in/academy/programmes/ | grep -i location   # 308 to the subdomain
```

`middleware.js` also redirects `/about` to `/about/`, so each page has one address.

The last two rewrites in `vercel.json` return the 404 page. Vercel detects Express in
`package.json` and adds a rule that answers every unknown address with the home page
and a 200, so do not remove them or place anything after them.

Vercel serves the pages as static files, so the security headers set by the Express
app never reach them. `vercel.json` repeats the policy, and `tests/hosting.test.js`
fails if the two differ.

Three things have to be done in the Vercel dashboard once, because they are not
expressible in `vercel.json`:

1. Add `academy.arysec.in` as a domain on the project.
2. Point the DNS record for it at Vercel as the dashboard instructs.
3. Set the mail variables below, then redeploy and send one test through each form.
   Email is the only record of a submission on Vercel.

| Variable | What to put there |
| --- | --- |
| `SMTP_HOST` | Your mail provider's sending server |
| `SMTP_PORT` | `587`, or `465` if your provider asks for it. Port 465 is treated as secure automatically |
| `SMTP_USER`, `SMTP_PASS` | The mailbox that sends the messages, and its app password. Mark the password as Sensitive |
| `MAIL_FROM` | Optional. Leave it out to send from `SMTP_USER`. Most providers refuse any other address |
| `MAIL_TO` | The inbox for enquiries, resource requests and newsletter sign-ups. Default `info@arysec.in` |
| `MAIL_CAREERS_TO` | The inbox for job applications. Default `careers@arysec.in` |
| `MAIL_ACADEMY_TO` | The inbox for Academy enquiries. Default: the same as `MAIL_TO` |
| `IP_HASH_SALT` | Any long random text |
| `HR_API_SECRET`, `HR_GOOGLE_SCRIPT_URL`, `HR_GOOGLE_SHEET_ID`, `HR_SUBMISSIONS_FOLDER_ID` | Only for the staff onboarding form. Without them it fails after the joiner has filled it in |

`DB_FILE` and `UPLOAD_DIR` do nothing on Vercel. If the staff onboarding form is in use and
`server/AppsScript.gs` has changed, paste the new version into the Apps Script project. Merging
does not update that project. Then choose Deploy > Manage deployments, edit the existing
deployment, set Version to "New version" and deploy. Do not choose "New deployment": it creates
a different web address, and `HR_GOOGLE_SCRIPT_URL` would still point at the old code.

### Cloudflare in front of Vercel

Both domains pass through Cloudflare, which changes pages on their way out. The server already
allows for this when it limits repeat requests (`server/lib/client-ip.js`). Four Cloudflare
settings are worth changing for `arysec.in`. They sit under Security or AI settings, and
Cloudflare renames them now and then.

| Setting | What it does now | Suggested |
| --- | --- | --- |
| Managed `robots.txt` | Puts its own rules above ours and tells GPTBot, ClaudeBot, Google-Extended and other AI training crawlers to stay away | Off, if you want AI tools to learn about Arysec |
| Email Address Obfuscation | Replaces every email address in the page with "[email protected]" until a script runs, so search and AI crawlers never see it | Off. The pages already ask Cloudflare to skip this (`email_off` in `build/templates/layout.js`) |
| JavaScript Detections (part of the bot settings) | Adds an inline script that gives every visitor a one-year `cf_clearance` cookie. Our security policy blocks it, which logs an error on every page | Off |
| Web Analytics (automatic setup) | Adds a second visit counter. Our security policy blocks it, which logs an error on every page | Off |

Until the domain is attached, the rewrite has no host to match and the academy is
only reachable through the redirect from the main domain.

---

## 5b. Asset caching

The stylesheets and scripts in `css/` and `js/` are content-hashed at build time — the output
is `site.<hash>.css` and `site.<hash>.js`, referenced from the always-revalidated
HTML. A rebuild therefore takes effect the moment the HTML is refetched, and the
assets themselves are served `immutable` for a year.

This matters: with fixed names, a visitor who had loaded the site kept serving
the previous stylesheet from their own browser cache for hours after a deploy,
so a redesign arrived as new markup styled by the old CSS. Do not reintroduce
fixed names for these files.

Only files that exist may be cached for a year. Vercel applies the headers in `vercel.json` by
address, to a "not found" answer as well, so `npm run build` writes the exact file names into
the two caching rules there. Commit `vercel.json` together with `public/`. Everything else under
`css/`, `js/` and `assets/fonts/` is sent with `no-store`. With a blanket rule, a CDN that asked
for a new stylesheet seconds too early kept the "not found" for a year.

If a CDN ever holds a bad copy of a stylesheet or script, either purge its cache, or raise
`ASSET_RELEASE` in `build/build.js` and rebuild, which gives all of them new addresses.

```bash
curl -s https://www.arysec.in/ | grep -o 'href="/css/[^"]*"'    # a hashed name
curl -sI https://www.arysec.in/css/site.<hash>.css | grep -i cache-control    # immutable
curl -sI https://www.arysec.in/css/none.css | grep -i cache-control           # no-store
```

---

## 5c. Booking calendar

The `/book/` page puts calls straight into one Google calendar. It never shows "booked"
unless Google confirms the event. Until the steps below are done, it shows the phone number
and email address instead.

Do this signed in as the Google account whose calendar should receive the bookings. Use the
main calendar of the person who takes the calls: only that calendar is checked for clashes.
Google changes its screens from time to time, so a label may differ slightly.

**In Google (about 20 minutes)**

1. Open `console.cloud.google.com`. Create a project called "Arysec website bookings".
2. APIs & Services > Library. Find "Google Calendar API" and press Enable.
3. Open Google Auth Platform and press Get started. Give the app a name and a support email.
   - Google Workspace account: choose **Internal**. Use this for real bookings. The privacy
     policy says every supplier that handles personal data is bound by a written agreement, so
     check in the Workspace Admin console that Google's data processing terms are accepted.
   - Ordinary Gmail account: only for testing, because it comes without such an agreement.
     Choose **External**. After the setup, open Audience and press **Publish app**. If you leave
     it in "Testing", bookings stop working after 7 days.
4. Clients > Create client > **Web application**. Under Authorised redirect URIs add
   `https://developers.google.com/oauthplayground` and `https://www.arysec.in/`. Create it and
   keep the client ID and client secret on screen. Google shows the full secret only once.
5. Open `developers.google.com/oauthplayground`. Press the gear icon. Set Access type to
   Offline, tick "Use your own OAuth credentials", and paste the client ID and secret.
6. In the box for your own scopes paste this line, then press Authorize APIs and allow access:

   ```
   https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.owned
   ```

   Google may show a warning that the app is not verified. It is your own app, so choose
   Advanced, then continue to it. If Google lists the two permissions with tick boxes, tick both.

7. Press "Exchange authorization code for tokens". Copy the **refresh token** straight into
   Vercel (below). Do not email it, paste it in a chat or save it in a file.
8. Go back to the client from step 4 and remove the oauthplayground address.

**In Vercel** (project arysec > Settings > Environment Variables, for Production)

| Variable | What to put there |
| --- | --- |
| `GOOGLE_CLIENT_ID` | The client ID from step 4 |
| `GOOGLE_CLIENT_SECRET` | The client secret from step 4. Mark it Sensitive |
| `GOOGLE_REFRESH_TOKEN` | The refresh token from step 7. Mark it Sensitive |
| `BOOKING_CALENDAR_ID` | Leave out for that account's main calendar |
| `BOOKING_FALLBACK_URL` | Optional. A Google booking page to offer if ours fails. In Google Calendar: Create > Appointment schedule, then Share > Copy link |
| `BOOKING_DAYS`, `BOOKING_START`, `BOOKING_END` | Optional. Default `1,2,3,4,5`, `09:00`, `18:00`. India time. In `BOOKING_DAYS`, 0 is Sunday and 6 is Saturday |
| `BOOKING_MINUTES`, `BOOKING_NOTICE_HOURS`, `BOOKING_DAYS_AHEAD` | Optional. Default 30, 12 and 21 |
| `BOOKING_DAILY_LIMIT` | Optional. Default 20. The most calls the page books in 24 hours, so nobody can fill your calendar |

Then redeploy. Variables only reach the site with a new deployment.

**Test it once, as a visitor**

1. Open `/book/`, book a **video call** with an email address outside the company.
2. Check four things: the event is in the right calendar, the Meet link on the page opens, the
   invitation arrived, and the team inbox got the "New consultation booked" email.
3. Book a **phone call** and check that the number is on the event.
4. Delete both events in Google Calendar and choose to tell the guests. The times open up again.

**Day to day**

- Anything marked **Busy** on the calendar blocks that time. Google marks all-day entries as
  **Free** by default, so set holidays and leave to Busy, or people can book them.
- To move or cancel a call, change the event in Google Calendar and let it notify the guest.
- Delete old bookings when they are no longer needed. The privacy policy says we do.
- The invitation holds the visitor's name, email, phone and topic. What they wrote about
  their organisation, and any note, comes only in the team email, so nobody can use the form to
  send their own message to a stranger from your account.
- One person can hold two coming calls at a time. After that the page asks them to contact you.

**If bookings stop**

The team inbox gets an email when the page cannot reach the calendar, and another with the
visitor's details when a booking fails. The email and the Vercel logs give a reason:

| Reason | What it means |
| --- | --- |
| `google-sign-in`, `invalid_grant` | The permission was withdrawn or ran out. Follow the steps below |
| Any reason with 403 | Usually a box in step 6 was not ticked, or the Calendar API is switched off |
| `google-unsure` | Google gave no clear answer. Check the calendar: the event may be there |
| `no-times-in-settings` | The `BOOKING_` settings leave no times to offer |

To give the permission again:

1. Add `https://developers.google.com/oauthplayground` back to the client from step 4.
2. Add a new client secret there.
3. Repeat steps 5 to 7.
4. Replace `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN` in Vercel.
5. Redeploy, and make one test booking.
6. Remove the oauthplayground address and delete the old secret.

---

## 5d. Search engines and Google Business Profile

Do this once both sites are live. Sign in with a company account, not a personal one.

**Google Search Console** (shows how the sites do in Google, and tells Google about new pages)

1. Open `search.google.com/search-console` and press Add property.
2. Choose **Domain** and type `arysec.in`. One domain property covers `www` and `academy`.
3. Google shows a TXT record that starts with `google-site-verification=`. In Cloudflare, open
   `arysec.in` > DNS > Records > Add record. Type: TXT. Name: `@`. Content: the whole line.
4. Go back and press Verify. If it fails, wait an hour and try again. Never delete the record.
5. Open Sitemaps and submit both addresses in full:
   `https://www.arysec.in/sitemap.xml` and `https://academy.arysec.in/sitemap.xml`.
6. Paste each important page into the search bar at the top and press Request indexing: both Home
   pages, `/services/`, `/services/vciso/`, `/services/dpo/`, `/services/internal-audit/` and
   `/services/iso-27001/`.
7. After two weeks, open Pages. "Not found (404)" for old addresses is normal. Look into
   anything listed as "Crawled, currently not indexed".

**Bing** (Microsoft Copilot also draws on Bing's results)

1. Open `www.bing.com/webmasters` and sign in.
2. Choose **Import from Google Search Console** and allow it. That brings the site and sitemaps over.
3. Under Sitemaps, check that both are listed. Add any that is missing.

**Google Business Profile** (the box with the map, phone number and opening hours)

1. Search Google Maps for the company first. If a listing exists, claim it. A second one hurts.
2. Otherwise open `business.google.com` and press Add business. Use the real company name with
   nothing added: "Arysec Consultancy LLP", not "Arysec Consultancy LLP Cybersecurity Mumbai".
3. Category: pick the closest match Google offers, such as "Computer security service".
4. Address, phone, website and hours must match the website exactly. Only show the address if
   staff meet customers there in office hours. If not, hide it and list the areas served.
5. Verify. Google often asks for a short video of the entrance, the sign and the office.
6. Add the logo, real photos and the services. Ask real clients for reviews. Never pay for or
   write them.
7. Arysec Academy LLP should have its own profile only if it has its own sign, staff and phone.

---

## 6. Updating content

```bash
cd /srv/arysec/site
sudo -u arysec git pull
sudo -u arysec npm ci --omit=dev
sudo -u arysec npm run check       # build + verify; fails loudly on bad content
sudo systemctl restart arysec
```

The server reads `public/` from disk on each request, so a content-only change needs no restart —
but restarting is harmless and keeps the process and the build in step.

---

## 7. Backups

Two things carry data that cannot be regenerated:

- `server/data/submissions.db` — enquiries, applications, newsletter subscribers
- `server/uploads/` — submitted CVs

Both contain personal data. Encrypt backups, restrict access, and set a retention period consistent
with the published privacy policy.

```bash
# /etc/cron.daily/arysec-backup
#!/bin/sh
set -e
DEST=/var/backups/arysec
mkdir -p "$DEST"
sqlite3 /srv/arysec/site/server/data/submissions.db ".backup '$DEST/submissions-$(date +%F).db'"
tar czf "$DEST/uploads-$(date +%F).tar.gz" -C /srv/arysec/site/server uploads
find "$DEST" -type f -mtime +30 -delete
```

Use `.backup` rather than copying the file — the database runs in WAL mode and a plain copy can
capture a torn state.

---

## 8. Static-only alternative

To host `public/` on a CDN without the Node backend, note that **the forms will stop working** unless
you point them elsewhere. Change the `endpoint` given to each form in `build/templates/pages/`
(`contact.js`, `careers.js`, `resources.js`) and `build/templates/academy/contact.js` to a form service,
and add that service's origin to both `connect-src` and `form-action` in the policy below. `/book/` and
the HR form cannot work without the backend: remove them, or replace booking with a Google booking link.
Then rebuild and configure the host for:

- clean URLs (`/about/` → `/about/index.html`)
- `404.html` as the not-found document
- the security headers the Node server would otherwise set (see `server/middleware/security.js`)

Netlify `_headers` equivalent:

```
/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; frame-src 'none'; object-src 'none'; manifest-src 'self'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```

Fonts are self-hosted (`/assets/fonts/`), so the policy contains no third-party origin at all.
