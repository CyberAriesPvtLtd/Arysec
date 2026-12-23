'use strict';

const P = require('../parts');

module.exports = function notFoundPage(ctx) {
  const company = ctx.config.company;

  const content =
    P.docHead({
      title: 'This page could not be found',
      sub: 'The address you followed does not exist, or the page has moved. Nothing is broken on your side.',
      actions: `${P.btn('/', 'Go to the home page')} ${P.link('/contact/', 'Contact us')}`,
    }) +
    P.stack(
      [
        P.band(
          'white',
          'Try one of these instead',
          P.rows([
            { title: 'Services', href: '/services/', text: 'All 15 IT and security services' },
            { title: 'Solutions', href: '/solutions/', text: 'vCISO, DPO and internal audit delivered as a service' },
            { title: 'Insights', href: '/insights/', text: 'Guides to standards, threats and security decisions' },
            { title: 'Contact', href: '/contact/', text: `Call ${company.phoneDisplay} or send us a message` },
          ])
        ),
      ],
      'mist'
    );

  return {
    path: '/404.html',
    title: 'Page Not Found',
    description: 'The page you requested could not be found on the Arysec Consultancy LLP website.',
    content,
    noindex: true,
  };
};
