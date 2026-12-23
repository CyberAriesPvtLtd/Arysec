'use strict';

const { esc } = require('../../lib/html');
const P = require('../parts');
const C = require('../components');

/**
 * Generic long-form document page: privacy policy, terms, cookie policy,
 * responsible disclosure. Renders a table of contents plus the sections.
 *
 * @param {object} ctx
 * @param {string} key   content file key, e.g. 'privacy-policy'
 * @param {string} updated  ISO date string stamped into the page
 */
module.exports = function legalPage(ctx, key, updated) {
  const company = ctx.config.company;
  const d = ctx.content[key];
  const path = `/${key}/`;
  const trail = [
    { label: 'Home', href: '/' },
    { label: d.title, href: path },
  ];

  const content =
    P.docHead({
      trail,
      title: d.title,
      sub: d.intro,
      meta: `Last updated: <time datetime="${esc(updated)}">${esc(C.longDate(updated))}</time>`,
    }) +
    P.stack(
      [
        P.band(
          'white',
          null,
          `<div class="reading">
          ${P.contents(d.sections)}
          <div>
            ${P.documentBody(d.sections)}
            <div class="doc-end"><p>Questions about this document? Email <a href="mailto:${esc(company.email)}">${esc(company.email)}</a> or call <a href="${esc(company.phoneHref)}">${esc(company.phoneDisplay)}</a>.</p></div>
          </div>
        </div>`
        ),
      ],
      'mist'
    );

  return {
    path,
    title: d.metaTitle,
    description: d.metaDescription,
    updated,
    content,
    jsonLd: [C.breadcrumbJsonLd(company.domain, trail)],
  };
};
