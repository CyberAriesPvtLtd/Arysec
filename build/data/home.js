'use strict';

/**
 * Copy for the Home page.
 *
 * Every line here has to be something the company can stand behind: no client names, no
 * engagement counts, no promises about certificates. Short sentences, plain words.
 */

/** Rows of the sample readiness register beside the headline. */
const register = {
  title: 'Readiness register',
  note: 'Sample data. A register like this shows everyone what is done and what is still open.',
  states: ['Open', 'Owner named', 'Evidence held'],
  word: 'ready',
  rows: [
    'Access rights reviewed',
    'Backups restored and checked',
    'Privacy notices rewritten',
    'Suppliers assessed',
    'Incident plan rehearsed',
    'Leavers’ accounts closed',
  ],
};

/** What brings people to us. `service` is a slug from config.services. */
const situations = [
  {
    ask: 'A customer wants ISO 27001 before they sign',
    title: 'We get you ready for the certificate audit',
    text: 'We help you set the scope, assess the risks, write what needs writing and collect the evidence. An accredited certification body then audits you and issues the certificate.',
    gets: ['A plain list of what is missing', 'Policies, a risk register and a Statement of Applicability', 'Support through both audit stages'],
    service: 'iso-27001',
    link: 'ISO 27001 support',
  },
  {
    ask: 'We hold personal data and the DPDP rules are coming',
    title: 'We fix your notices, consent and records before May 2027',
    text: 'The main notice and consent duties apply from 13 May 2027. We work out what personal data you hold and why, then put the right notices and processes in place. We can also act as your Data Protection Officer.',
    gets: ['A record of the data you hold and where it goes', 'Notices, consent and request handling', 'A named Data Protection Officer if you need one'],
    service: 'dpo',
    link: 'DPO as a Service',
  },
  {
    ask: 'Nobody senior owns security here',
    title: 'A security chief for the days you need one',
    text: 'A virtual CISO is a senior security leader who works for you part-time. They set the plan, own the risk register, report to your board and answer the security questions your customers send.',
    gets: ['A named person who owns security', 'A plan with priorities and dates', 'Clear reports your board can act on'],
    service: 'vciso',
    link: 'vCISO as a Service',
  },
  {
    ask: 'We need to know if someone could break in',
    title: 'We test your systems the way an attacker would',
    text: 'With your written permission, we test your websites, apps, APIs, cloud and network. We report what we could prove, not what a scanner guessed.',
    gets: ['Each finding with evidence and a severity rating', 'A fix your developers can use', 'A free retest once you have fixed it'],
    service: 'vapt',
    link: 'Penetration testing',
  },
  {
    ask: 'The audit committee wants better internal audits',
    title: 'Internal audits planned around your real risks',
    text: 'We test whether controls work in practice, report in language the committee can use, and check that problems were actually fixed.',
    gets: ['A yearly plan agreed with your committee', 'Findings with an owner and a due date', 'Follow-up testing before anything is closed'],
    service: 'internal-audit',
    link: 'Internal audit',
  },
  {
    ask: 'We think we are under attack',
    title: 'Call us now',
    text: 'Disconnect affected machines from the network. Do not switch them off or wipe them, because the evidence goes with them. Keep your logs. Some incidents must be reported to CERT-In within six hours of noticing them.',
    gets: [],
    service: 'incident-response',
    link: 'How incident response works',
    call: true,
  },
];

/** The engagement in four steps. Each step adds one side of the logo; the last fills it. */
const steps = [
  {
    title: 'Assess',
    text: 'We look at your systems, your obligations and your biggest risks, and talk to the people who run them.',
    get: 'A written view of where you stand, in order of importance.',
  },
  {
    title: 'Design',
    text: 'We agree what to fix, in what order, and what can wait. It has to fit your budget and your team.',
    get: 'A plan with owners and dates.',
  },
  {
    title: 'Implement',
    text: 'We do the work with your team, in stages, so the business keeps running.',
    get: 'Working controls, and the evidence that they work.',
  },
  {
    title: 'Sustain',
    text: 'We review, report and adjust as your business and the rules change.',
    get: 'No last-minute scramble at the next audit.',
  },
];

/** Industry slugs from content/industries.json, in the words used mid-sentence. */
const industries = [
  ['banking-financial-services', 'banks and lenders'],
  ['insurance', 'insurers'],
  ['healthcare-life-sciences', 'hospitals and labs'],
  ['technology-saas', 'software companies'],
  ['manufacturing', 'manufacturers'],
  ['retail-e-commerce', 'retailers'],
  ['logistics-supply-chain', 'logistics operators'],
  ['professional-services', 'professional firms'],
];

/** Short versions of three entries in content/case-studies.json. */
const cases = [
  {
    slug: 'saas-iso-27001-certification',
    who: 'A software company selling to large businesses',
    before: 'Deals were stalling in security reviews, and buyers had started asking for ISO 27001.',
    after: 'Risks have owners, evidence is kept in one place, and sales can answer most security questions without starting again each time.',
  },
  {
    slug: 'diagnostics-dpo-dpdp-act',
    who: 'A diagnostics network',
    before: 'Patient data moved between centres, labs and an app. Nobody could describe it in one document.',
    after: 'There is a named Data Protection Officer, one record of the data, and a clear way to answer a patient’s request.',
  },
  {
    slug: 'nbfc-internal-audit-programme',
    who: 'A digital lender',
    before: 'Internal audit was a yearly scramble before the board meeting.',
    after: 'Audits are spread across the year. Every finding has an owner and a date, and fixes are tested.',
  },
];

const leaders = [
  { name: 'Unnati Shinde', role: 'Co-Founder & CEO', text: 'Information security, internal audit and data protection.' },
  { name: 'Tushar Patil', role: 'Chief Information Security Officer', text: 'Security strategy, governance and incident readiness.' },
  { name: 'Anshu Tiwari', role: 'Chief Technology Officer', text: 'Secure software, infrastructure and technical delivery.' },
];

const academyCourses = [
  ['security-awareness', 'Security awareness for all staff'],
  ['phishing-drills', 'Phishing drills'],
  ['iso-27001-internal-auditor', 'ISO 27001 internal auditor'],
  ['dpdp-privacy-essentials', 'DPDP and privacy essentials'],
];

const faqs = [
  {
    question: 'What does Arysec do?',
    answer:
      'Arysec Consultancy LLP is a cybersecurity and IT consultancy in Mumbai, India. We provide virtual CISO and Data Protection Officer services, internal audit, ISO 27001 support, DPDP Act readiness, penetration testing, cloud security, incident response and managed IT.',
  },
  {
    question: 'Can Arysec issue our ISO 27001 certificate?',
    answer:
      'No. Only an accredited certification body can issue it. We help you prepare: scope, risk assessment, policies, controls and evidence. We cannot promise the result, because the decision belongs to the certification body.',
  },
  {
    question: 'Will you audit work that you set up for us?',
    answer:
      'No. Nobody should check their own work. If we designed or set up a control, someone else should audit it, and we will tell you so at the start.',
  },
  {
    question: 'When do the DPDP rules start to apply?',
    answer:
      'In stages. Consent Manager registration opened on 13 November 2026. The main duties for businesses, including notice and consent, apply from 13 May 2027. Finding out what personal data you hold takes the longest, so start there.',
  },
  {
    question: 'What does the first consultation cost?',
    answer:
      'Nothing. We talk through your situation, your deadline and your options. If we can help, you get a written proposal with a fixed scope before any paid work starts.',
  },
];

module.exports = { register, situations, steps, industries, cases, leaders, academyCourses, faqs };
