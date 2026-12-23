'use strict';

const { esc, escJson } = require('../lib/html');
const schema = require('../lib/schema');
const shell = require('./shell');

/**
 * Render a complete page.
 *
 * @param {object} ctx    Build context: { config, services, content }
 * @param {object} page   { title, description, path, content, bodyClass?, jsonLd?, ogType?, noindex?, styles? }
 *                        `styles` lists extra stylesheet addresses for this page only.
 */
function layout(ctx, page) {
  const c = ctx.config.company;
  const canonical = c.domain + page.path;
  // Interior pages take the short brand suffix so the whole title survives the
  // ~60-character SERP cut; the home page carries the full legal name.
  const title = page.title.includes(c.shortName) ? page.title : `${page.title} | ${c.shortName}`;
  const jsonLdBlocks = [schema.organisation(ctx.config)].concat(page.jsonLd || []);
  const ogImage = `${c.domain}/assets/og-image.png`;

  // email_off: Cloudflare, in front of the live site, would otherwise swap every email address
  // for "[email protected]" until its script runs, so crawlers never see one.
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(page.description)}">
  <link rel="canonical" href="${esc(canonical)}">
  ${
    page.noindex
      ? '<meta name="robots" content="noindex, nofollow">'
      : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'
  }

  <meta property="og:type" content="${esc(page.ogType || 'website')}">
  <meta property="og:site_name" content="${esc(c.name)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ctx.config.ogImageAlt)}">
  <meta property="og:locale" content="en_IN">
${
  page.article
    ? `  <meta property="article:published_time" content="${esc(page.article.published)}">
  <meta property="article:modified_time" content="${esc(page.article.modified)}">
  <meta property="article:section" content="${esc(page.article.section)}">`
    : ''
}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(page.description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">

  <meta name="theme-color" content="#ffffff">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">

  <link rel="preload" href="/assets/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
${[ctx.assets.css.href, ...(page.styles || [])].map((href) => `  <link rel="stylesheet" href="${esc(href)}">`).join('\n')}

${jsonLdBlocks
  .map((block) => `  <script type="application/ld+json">${escJson(block)}</script>`)
  .join('\n')}
</head>
<body${page.bodyClass ? ` class="${esc(page.bodyClass)}"` : ''}>
  <!--email_off-->
  <a href="#main" class="skip-link">Skip to main content</a>
${shell.header(ctx, page.path)}

  <main id="main">
${page.content}
  </main>
${shell.footer(ctx)}

  <script src="${esc(ctx.assets.js.href)}" defer></script>
  <!--/email_off-->
</body>
</html>
`;
}

module.exports = { layout };
