'use strict';

const { escapeHtml } = require('./mailer');

/** A small page saying what the JSON reply says, for a browser that sent the form without scripts. */
function replyPage(data) {
  const heading = data.ok ? 'Thank you' : 'Your message was not sent';
  // No field can be highlighted here, so each message names its own.
  const label = (key) => key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, (c) => ` ${c.toLowerCase()}`);
  const errors = Object.entries(data.errors || {}).map(([key, message]) => `${label(key)}: ${message}`);
  const text = data.ok ? data.message : errors.length ? 'Please correct these and send it again.' : data.error;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${heading} | Arysec</title>
</head>
<body>
<h1>${heading}</h1>
<p>${escapeHtml(text)}</p>
${errors.length ? `<ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>\n` : ''}${
    data.ok ? '' : '<p>Use your browser\'s Back button to return to the form.</p>\n'
  }<p><a href="/">Go to the home page</a></p>
</body>
</html>
`;
}

/** Scripts ask for JSON. Anything that prefers a web page gets one. */
function plainReplies(req, res, next) {
  if (req.method === 'POST' && req.accepts(['json', 'html']) === 'html') {
    res.json = (data) => res.type('html').send(replyPage(data));
  }
  next();
}

module.exports = { plainReplies, replyPage };
