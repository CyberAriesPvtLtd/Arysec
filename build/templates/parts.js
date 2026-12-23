'use strict';

/**
 * Building blocks for every page after Home.
 *
 * A page is a head followed by stack([...]). stack() refuses two neighbouring sections with
 * the same background, so that rule cannot be broken by accident.
 */

const { esc, each, join } = require('../lib/html');
const U = require('./shell');

const TONES = ['white', 'mist', 'petrol', 'orange'];

/** Breadcrumb trail. `trail` is [{label, href}], last item rendered as plain text. */
function crumbs(trail) {
  if (!trail) return '';
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail
    .map((t, i) =>
      i === trail.length - 1
        ? `<li aria-current="page">${esc(t.label)}</li>`
        : `<li><a href="${esc(t.href)}">${esc(t.label)}</a></li>`
    )
    .join('')}</ol></nav>`;
}

/**
 * The panel beside a page's heading: the one list a visitor most needs from that page.
 * Rows are plain text (shown as done), or {label, href, note} links.
 */
function board({ title, count, rows, facts, note, tone }) {
  const body = facts
    ? `<dl class="board-facts">${each(facts, ([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${dd}</dd></div>`)}</dl>`
    : `<ul class="board-rows${rows[0].href ? ' board-links' : ' board-done'}">${each(rows, (r) =>
        r.href
          ? `<li><a href="${esc(r.href)}"${r.data ? ` ${r.data}` : ''}>${U.marker()}<span class="board-what">${esc(r.label)}</span>${r.note ? `<span class="board-state">${esc(r.note)}</span>` : ''}</a></li>`
          : `<li>${U.marker('is-done')}<span class="board-what">${esc(r)}</span></li>`
      )}</ul>`;
  return `
        <aside class="board${tone === 'orange' ? ' board-orange' : ''}" aria-labelledby="board-h">
          <div class="board-top"><h2 class="board-title" id="board-h">${esc(title)}</h2>${count ? `<p class="board-count">${esc(count)}</p>` : ''}</div>
          <div class="board-bar"><span></span></div>
          ${body}${note ? `\n          <p class="board-note">${esc(note)}</p>` : ''}
        </aside>`;
}

/** Page head: what the page is (h1), the promise in one line, a short lead and the panel. */
function head({ trail, title, line, sub, actions, panel }) {
  return `
    <section class="hero hero-page">
      <div class="wrap hero-grid">
        <div class="hero-text">
          ${crumbs(trail)}
          <h1>${unbroken(title)}</h1>
          ${line ? `<p class="hero-line">${unbroken(line)}</p>` : ''}
          ${sub ? `<p class="lead">${esc(sub)}</p>` : ''}
          ${actions ? `<p class="hero-go">${actions}</p>` : ''}
        </div>${panel || ''}
      </div>
    </section>`;
}

/** Head for pages made of reading matter: the logo draws itself beside the title. */
function docHead({ trail, title, sub, meta, actions }) {
  return `
    <section class="doc-head t-mist">
      <div class="wrap">
        ${bigMark()}
        ${crumbs(trail)}
        <h1>${unbroken(title)}</h1>
        ${sub ? `<p class="lead">${esc(sub)}</p>` : ''}
        ${meta ? `<p class="doc-meta">${meta}</p>` : ''}
        ${actions ? `<p class="hero-go">${actions}</p>` : ''}
      </div>
    </section>`;
}

function bigMark() {
  return `<svg class="big-mark" viewBox="${U.MARK.viewBox}" width="420" height="372" aria-hidden="true" focusable="false"><path class="big-ring" d="${U.MARK.ring}" pathLength="3"/><path class="big-core" d="${U.MARK.inner}"/></svg>`;
}

/** Heading text that never breaks at the hyphen in words like "full-time". */
const unbroken = (text) => esc(text).replace(/[A-Za-z]+(?:-[A-Za-z]+)+/g, '<span class="nb">$&</span>');

/** One full-width section. `tone` is its background. */
function band(tone, heading, body, opts) {
  if (!TONES.includes(tone)) throw new Error(`Unknown section tone "${tone}"`);
  const o = opts || {};
  // From the heading itself, so adding a section never renumbers the others: page dates follow the HTML.
  const hid = `${o.id || String(heading).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-h`;
  const title = heading ? `<h2 id="${hid}">${unbroken(heading)}</h2>` : '';
  const intro = o.intro ? `<p>${esc(o.intro)}</p>` : '';
  let inner;
  if (o.side) inner = `<div class="side"><div class="side-head">${title}${intro}${o.under || ''}</div><div>${body}</div></div>`;
  else if (intro) inner = `<div class="head-row">${title}${intro}</div>${body}`;
  else inner = title + body;
  if (o.after) inner += o.after;
  return { tone, id: o.id, hid: heading ? hid : null, cls: o.cls, inner };
}

/** Join sections, checking that no two neighbours share a background. `before` is the head's. */
function stack(sections, before) {
  let above = before || 'white';
  const out = sections.filter(Boolean).map((s, i) => {
    if (s.tone === above) throw new Error(`Section "${s.id || i}" has the same background (${s.tone}) as the one above it`);
    const strong = s.tone === 'petrol' || s.tone === 'orange';
    const fold = strong && i > 0 ? ` fold over-${above}` : '';
    const cls = `band t-${s.tone}${s.tone === 'petrol' ? ' on-dark' : ''}${fold}${s.cls ? ` ${s.cls}` : ''}`;
    above = s.tone;
    return `
    <section class="${cls}"${s.id ? ` id="${esc(s.id)}"` : ''}${s.hid ? ` aria-labelledby="${s.hid}"` : ''}>
      <div class="wrap">
        ${s.inner}
      </div>
    </section>`;
  });
  return out.join('\n');
}

const paras = (items) => items.map((p) => `<p>${esc(p)}</p>`).join('\n            ');

/** Titled facts under a heavy rule, as on Home. For three or four short items. */
function pillars(items) {
  return `
        <ul class="pillars pillars-${items.length}">
          ${each(items, (i) => `<li><h3>${esc(i.title)}</h3><p>${esc(i.text || i.description)}</p></li>`)}
        </ul>`;
}

/** Titled text in ruled columns. For longer lists. */
function items(list, level) {
  const h = level || 'h3';
  return `
        <ul class="items">
          ${each(list, (i) => `<li><${h}>${esc(i.title || i.name)}</${h}><p>${esc(i.description || i.desc || i.text)}</p></li>`)}
        </ul>`;
}

/** The logo, one side further along at each step. */
function stepMark(n) {
  return `<svg class="step-mark" data-step="${n}" viewBox="${U.MARK.viewBox}" width="96" height="85" aria-hidden="true" focusable="false"><path class="step-track" d="${U.MARK.ring}"/><path class="step-line" d="${U.MARK.ring}" pathLength="3"/><path class="step-core" d="${U.MARK.inner}"/></svg>`;
}

function steps(list) {
  if (list.length !== 4) throw new Error(`The step diagram needs exactly 4 steps, got ${list.length}`);
  return `
        <ol class="step-list">
          ${each(list, (s, i) => `<li class="step" data-draw>${stepMark(i + 1)}<div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></div></li>`)}
        </ol>`;
}

/** Checked list. An outlined marker means open, a filled one means done. */
function ticks(list, open) {
  return `<ul class="ticks">${each(list, (t) => `<li>${U.marker(open ? '' : 'is-done')}<span>${esc(t)}</span></li>`, '')}</ul>`;
}

/** Linked rows: a title, and what it is. */
function rows(list, level) {
  const h = level || 'h3';
  return `
        <ul class="link-rows">
          ${each(list, (r) => `<li><${h}><a href="${esc(r.href)}">${esc(r.title)}</a></${h}><p>${esc(r.text)}${r.meta ? ` <span class="row-meta">${esc(r.meta)}</span>` : ''}</p></li>`)}
        </ul>`;
}

function faqs(list) {
  return `<div class="faq-list2">${each(list, (f) => `<details class="faq"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`)}</div>`;
}

/** A block set apart from the text around it: a heading, a list and what to do next. */
function callout(heading, body, foot) {
  return `
        <div class="callout">
          <div><h3>${esc(heading)}</h3>${foot ? `<p>${foot}</p>` : ''}</div>
          ${body}
        </div>`;
}

/**
 * Sample register: complete in the HTML, and js/site.js plays it from the first state.
 * `r` is {title, note, states: [three names], word, rows}.
 */
function register(r, tone) {
  const done = r.states[r.states.length - 1];
  return `
        <figure class="board${tone === 'orange' ? ' board-orange' : ''}" data-register data-states="${esc(r.states.join('|'))}">
          <div class="board-top">
            <p class="board-title">${esc(r.title)}</p>
            <p class="board-count"><span data-ready>${r.rows.length}</span> of ${r.rows.length} ${esc(r.word)}</p>
          </div>
          <div class="board-bar"><span data-bar></span></div>
          <ul class="board-rows">
            ${each(r.rows, (row) => `<li data-state="2">${U.marker()}<span class="board-what">${esc(row)}</span><span class="board-state" data-label>${esc(done)}</span></li>`)}
          </ul>
          <figcaption>${esc(r.note)}</figcaption>
        </figure>`;
}

/** Closing section: what to do next, with the three ways to reach a person. */
function talk(ctx, { title, text, actions, tone }) {
  const c = ctx.config.company;
  return band(
    tone || 'petrol',
    null,
    `<div class="talk-grid">
          <div>
            <h2 id="talk-h">${esc(title)}</h2>
            <p class="lead">${esc(text)}</p>
            <p class="hero-go">${actions || bookBtn(ctx)}</p>
          </div>
          <dl class="talk-facts">
            <div><dt>Phone</dt><dd><a href="${esc(c.phoneHref)}">${esc(c.phoneDisplay)}</a></dd></div>
            <div><dt>Email</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd></div>
            <div><dt>Hours</dt><dd>${esc(c.hours)}${c.hoursNote ? `<span class="talk-note">${esc(c.hoursNote)}</span>` : ''}</dd></div>
          </dl>
        </div>`,
    { cls: 'talk-band' }
  );
}

/** The site's main action, always with the same words and address. */
function bookBtn(ctx, kind) {
  return U.btn(ctx.config.navCta.href, ctx.config.navCta.label, kind);
}
const link = (href, label) => `<a class="link" href="${esc(href)}">${esc(label)}</a>`;

/* --- Forms ------------------------------------------------------------------------------------- */

/** One labelled field with its own error line. `opts.optional` marks it; the rest are required. */
function field(name, label, opts) {
  const o = opts || {};
  const id = o.id || name;
  const described = `${o.hint ? `${id}-hint ` : ''}${id}-error`;
  const common = `id="${id}" name="${name}"${o.optional ? '' : ' required'}${o.attrs ? ` ${o.attrs}` : ''} aria-describedby="${described}"`;
  let control;
  if (o.options) {
    control = `<select ${common}><option value="">${esc(o.choose || 'Choose one')}</option>${each(o.options, (v) => `<option>${esc(v)}</option>`, '')}</select>`;
  } else if (o.rows) {
    control = `<textarea ${common} rows="${o.rows}"></textarea>`;
  } else {
    control = `<input type="${o.type || 'text'}" ${common}>`;
  }
  return `<div class="field${o.wide ? ' field-wide' : ''}">
                <label for="${id}">${esc(label)}${o.optional ? ' <span>(optional)</span>' : ''}</label>
                ${control}${o.hint ? `\n                <p class="field-hint" id="${id}-hint">${esc(o.hint)}</p>` : ''}
                <p class="field-error" id="${id}-error" data-error-for="${name}"></p>
              </div>`;
}

const NAME = { attrs: 'maxlength="100" autocomplete="name"' };
const EMAIL = { type: 'email', attrs: 'maxlength="254" autocomplete="email"' };
const COMPANY = { optional: true, attrs: 'maxlength="120" autocomplete="organization"' };
const PHONE = { type: 'tel', optional: true, attrs: 'maxlength="32" autocomplete="tel"' };

/** Consent box. `text` is HTML, because it links to the privacy policy. */
function consent(id, text) {
  return `<div class="field field-wide consent">
                <label><input type="checkbox" id="${id}" name="consent" value="yes" required aria-describedby="${id}-error"><span>${text}</span></label>
                <p class="field-error" id="${id}-error" data-error-for="consent"></p>
              </div>`;
}

/**
 * A complete form. js/site.js sends it and shows the result; without JavaScript it posts
 * normally. The hidden box and the load time are how the server tells robots from people.
 */
function form({ id, endpoint, success, fields, submit, upload, label, kind }) {
  return `
          <form class="form" id="${id}" method="post" action="${endpoint}" data-endpoint="${endpoint}" data-success="${esc(success)}"${upload ? ' enctype="multipart/form-data"' : ''}${label ? ` aria-label="${esc(label)}"` : ''} novalidate>
            <div class="fields">
              ${join(fields, '\n              ')}
            </div>
            <div class="trap" aria-hidden="true"><label for="${id}-website">Leave this empty</label><input type="text" id="${id}-website" name="website" tabindex="-1" autocomplete="off"></div>
            <input type="hidden" name="formLoadedAt" value="">
            <button type="submit" class="btn btn-${kind || 'main'}">${esc(submit)}</button>
            <p class="form-status" data-form-status role="status" tabindex="-1"></p>
          </form>`;
}

/** Contents list beside a long document. Each marker fills once its section has been read. */
function contents(sections) {
  return `<details class="toc" data-toc>
            <summary>On this page</summary>
            <nav aria-label="On this page"><ol>${each(sections, (s, i) => `<li><a href="#section-${i + 1}">${U.marker()}<span>${esc(s.heading)}</span></a></li>`, '')}</ol></nav>
          </details>`;
}

/** Long-form document body: [{heading, paragraphs, list?}]. */
function documentBody(sections) {
  return each(
    sections,
    (s, i) => `<section class="doc-part" id="section-${i + 1}" aria-labelledby="section-${i + 1}-h">
              <h2 id="section-${i + 1}-h">${esc(s.heading)}</h2>
              ${paras(s.paragraphs)}${s.list && s.list.length ? `\n              <ul class="dots">${each(s.list, (l) => `<li>${esc(l)}</li>`, '')}</ul>` : ''}
            </section>`,
    '\n            '
  );
}

module.exports = {
  ...U,
  crumbs, board, head, docHead, band, stack, paras, pillars, items, steps, stepMark, ticks, rows, faqs, callout, register, talk, bookBtn, link,
  field, consent, form, contents, documentBody, NAME, EMAIL, COMPANY, PHONE,
};
