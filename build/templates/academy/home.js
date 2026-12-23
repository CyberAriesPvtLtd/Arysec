'use strict';

const { esc, each } = require('../../lib/html');
const P = require('../parts');
const schema = require('../../lib/schema');
const { programmeRow } = require('./shared');
const { academyLeaders } = require('../../data/leaders');

/** Academy landing page. */
module.exports = function academyHome(ctx) {
  const company = ctx.config.company;
  const d = ctx.content.home;
  const featured = ctx.config.programmes.filter((p) => p.featured).slice(0, 6);

  const content =
    P.head({
      title: company.tagline.replace(/\.$/, ''),
      sub: d.hero.sub,
      actions: `${P.btn('/programmes/', 'Browse programmes')} ${P.link('/contact/', 'Discuss a programme')}`,
      panel: P.register(d.sampleDrill, 'orange'),
    }) +
    P.stack([
      P.band('petrol', d.intro.heading, P.paras(d.intro.paragraphs) + `\n            ${P.link('/for-organisations/', 'How corporate delivery works')}`, {
        side: true,
        after: P.pillars(d.intro.points),
      }),
      P.band('white', d.audience.heading, P.pillars(ctx.config.programmeCategories.map((c) => ({ title: c.name, text: c.blurb }))), { intro: d.audience.sub }),
      P.band(
        'mist',
        'Six programmes to look at first',
        P.rows(featured.map((p) => programmeRow(ctx, p.slug))) + `<p class="band-end">${P.link('/programmes/', 'All nine programmes')}</p>`
      ),
      P.band(
        'orange',
        d.phishing.heading,
        `${P.paras(d.phishing.paragraphs)}
            <div class="solution-gets"><h3>What a campaign measures</h3>${P.ticks(d.phishing.items)}</div>
            <p class="band-end">${P.btn('/programmes/phishing-drills/', 'How drills work', 'ink')}</p>`,
        { side: true }
      ),
      P.band('white', d.delivery.heading, P.steps(d.delivery.steps), { intro: d.delivery.sub }),
      P.band('mist', d.why.heading, P.items(d.why.items), { intro: d.why.sub }),
      P.band(
        'white',
        'Who leads the Academy',
        `
        <ul class="leaders">
          ${each(
            academyLeaders,
            (l) => `<li>
            <div><h3>${esc(l.name)}</h3><p class="people-role">${esc(l.role)}</p></div>
            <div>${P.paras(l.paragraphs)}<blockquote>${esc(l.quote)}</blockquote></div>
          </li>`
          )}
        </ul>`
      ),
      P.talk(ctx, { title: d.cta.title, text: d.cta.text }),
    ]);

  return {
    path: '/',
    title: 'Arysec Academy: Cybersecurity Training for Organisations',
    description:
      'Corporate cybersecurity training: security awareness, phishing drills, secure coding, ' +
      'ISO 27001 and DPDP Act courses, and incident response exercises.',
    content,
    jsonLd: [
      schema.website(ctx.config),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Arysec Academy programmes',
        itemListElement: ctx.config.programmes.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: ctx.programmes[p.slug].name,
          url: `${company.domain}/programmes/${p.slug}/`,
        })),
      },
    ],
  };
};
