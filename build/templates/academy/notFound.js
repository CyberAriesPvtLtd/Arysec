'use strict';

const P = require('../parts');

module.exports = function academyNotFound(ctx) {
  const company = ctx.config.company;

  const content =
    P.docHead({
      title: 'This page could not be found',
      sub: 'The address you followed does not exist, or the page has moved. Nothing is broken on your side.',
      actions: `${P.btn('/', 'Go to the Academy home page')} ${P.link(`${company.affiliateSite}/`, 'Visit www.arysec.in')}`,
    }) +
    P.stack(
      [
        P.band(
          'white',
          'Try one of these instead',
          P.rows([
            { title: 'Programmes', href: '/programmes/', text: 'Nine programmes across four training tracks' },
            { title: 'Certification', href: '/certification/', text: 'How assessment and certificates work' },
            { title: 'For organisations', href: '/for-organisations/', text: 'Delivery formats, tailoring and reporting' },
            { title: 'Contact', href: '/contact/', text: 'Tell us who needs training and why' },
          ])
        ),
      ],
      'mist'
    );

  return {
    path: '/404.html',
    title: 'Page Not Found',
    description: 'The page you requested could not be found on the Arysec Academy website.',
    content,
    noindex: true,
  };
};
