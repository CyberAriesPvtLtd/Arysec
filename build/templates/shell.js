'use strict';

/**
 * Header, footer and small shared parts of the 2027 design.
 *
 * A page opts in with `design: 'site'`; layout.js then uses these functions and
 * css/site.css + js/site.js instead of the older shell. The two designs share no
 * selectors, so a page can move across without disturbing the ones that have not.
 */

const { esc, each, join } = require('../lib/html');
const { icon } = require('../lib/icons');
const brand = require('../lib/brand');

/** The logo's own triangle, used as the status marker and the step diagram. */
const RING = brand.MARK.ring;

/** Header/footer lockup: mark, rule, wordmark, strapline. */
function lockup(config, idSuffix) {
  const id = `mark${idSuffix}`;
  const sub = config.brand && config.brand.sublabel;
  return `<svg class="lockup-mark" viewBox="${brand.MARK.viewBox}" width="45" height="40" aria-hidden="true" focusable="false">${brand.markSvg(id)}</svg>
        <span class="lockup-text">
          <span class="lockup-row"><svg class="lockup-word" viewBox="${brand.WORDMARK.viewBox}" width="109" height="20" aria-hidden="true" focusable="false">${brand.wordmarkSvg()}</svg>${sub ? `<span class="lockup-sub">${esc(sub)}</span>` : ''}</span>
          <span class="lockup-line" aria-hidden="true">${brand.STRAPLINE.map((w) => `${w}<i>.</i>`).join(' ')}</span>
        </span>`;
}

const CHEVRON =
  '<svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

function isActive(href, path) {
  return href === '/' ? path === '/' : path === href || path.startsWith(href);
}

function servicesPanel(ctx) {
  const cfg = ctx.config;
  const cat = cfg.catalogue;
  const items = ctx[cat.dataKey];
  return `
          <div class="panel panel-wide" id="panel-services" hidden>
            <div class="wrap panel-cols">
              ${each(
                cfg.serviceCategories,
                (g) => `<div>
                <p class="panel-head">${esc(g.name)}</p>
                <ul>${each(
                  cfg.services.filter((s) => s.category === g.name),
                  (s) => `<li><a href="${esc(cat.basePath + s.slug)}/">${esc(items[s.slug].name)}</a></li>`,
                  ''
                )}</ul>
              </div>`
              )}
            </div>
            <p class="wrap panel-foot">${cat.links.map((l) => `<a class="link" href="${esc(l.href)}">${esc(l.label)}</a>`).join(' ')}</p>
          </div>`;
}

function navItems(ctx, path) {
  return each(ctx.config.nav.filter((n) => n.href !== '/'), (item) => {
    const here = isActive(item.href, path) ? ' is-here' : '';
    if (item.mega || item.children) {
      const id = item.mega ? 'panel-services' : 'panel-company';
      const panel = item.mega
        ? servicesPanel(ctx)
        : `
          <div class="panel panel-small" id="${id}" hidden>
            <ul>${each(item.children, (c) => `<li><a href="${esc(c.href)}">${esc(c.label)}</a></li>`, '')}</ul>
          </div>`;
      return `        <li class="nav-group">
          <button type="button" class="nav-top${here}" aria-expanded="false" aria-controls="${id}">${esc(item.label)}${CHEVRON}</button>${panel}
        </li>`;
    }
    return `        <li><a class="nav-top${here}" href="${esc(item.href)}"${path === item.href ? ' aria-current="page"' : ''}>${esc(item.label)}</a></li>`;
  });
}

function header(ctx, path) {
  const c = ctx.config.company;
  return `
  <header class="top" id="top">
    <div class="wrap top-row">
      <a href="/" class="lockup" aria-label="${esc(c.shortName)} home. ${brand.STRAPLINE.join(". ")}.">
        ${lockup(ctx.config, 'Top')}
      </a>
      <button type="button" class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="nav"><span class="menu-word">Menu</span><span class="menu-lines" aria-hidden="true"></span></button>
      <nav class="nav" id="nav" aria-label="Main">
        <ul class="nav-list">
${navItems(ctx, path)}
        </ul>
        <a class="btn btn-main btn-small" href="${esc(ctx.config.bookingHref || '/contact/')}">Book a free consultation</a>
      </nav>
    </div>
  </header>`;
}

function footer(ctx) {
  const c = ctx.config.company;
  return `
  <footer class="foot on-dark">
    <div class="wrap foot-grid">
      <div class="foot-brand">
        <a href="/" class="lockup" aria-label="${esc(c.shortName)} home. ${brand.STRAPLINE.join(". ")}.">
        ${lockup(ctx.config, 'Foot')}
        </a>
        <address>${esc(c.name)}<br>${esc(c.streetAddress)}<br>${esc(c.city)} ${esc(c.postalCode)}, ${esc(c.country)}</address>
        <p><a href="${esc(c.phoneHref)}">${esc(c.phoneDisplay)}</a><br><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>
      </div>
      ${each(
        ctx.config.footerColumns,
        (col) => `<nav class="foot-col" aria-label="${esc(col.heading)}">
        <h2>${esc(col.heading)}</h2>
        <ul>${each(col.links, (l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`, '')}</ul>
      </nav>`
      )}
    </div>
    <div class="wrap foot-end">
      <p>&copy; <span id="year">${c.established}</span> ${esc(c.name)}</p>
      <ul>${each(ctx.config.legalLinks, (l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`, '')}</ul>
      <p class="foot-note">This site sets no advertising or tracking cookies, so there is no cookie box to click through. <a href="${esc(c.cookiePolicyHref)}">Read the cookie policy</a>.</p>
    </div>
  </footer>`;
}

/** Button. `kind`: main (orange), ink (dark, for orange areas) or line (outline). */
function btn(href, label, kind) {
  return `<a class="btn btn-${kind || 'main'}" href="${esc(href)}">${esc(label)}</a>`;
}

/** Status marker: the logo triangle, outlined until its row is done. */
function marker(cls) {
  return `<svg class="tri ${cls || ''}" viewBox="${brand.MARK.viewBox}" width="22" height="20" aria-hidden="true" focusable="false"><path d="${RING}"/></svg>`;
}

module.exports = { header, footer, btn, marker, lockup, icon, esc, each, join, RING, MARK: brand.MARK };
