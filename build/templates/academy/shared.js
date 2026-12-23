'use strict';

/** One programme as a linked row: name, summary, length and audience. */
function programmeRow(ctx, slug) {
  const d = ctx.programmes[slug];
  return { href: `/programmes/${slug}/`, title: d.name, text: d.cardSummary, meta: d.duration };
}

module.exports = { programmeRow };
