'use strict';

/** Leadership profiles. The owner asked to keep names, titles and wording as they are. */

const leaders = [
  {
    name: "Unnati Shinde",
    role: "Co-Founder & CEO",
    paragraphs: [
      "Unnati Shinde co-founded Arysec Consultancy LLP to make senior security leadership accessible to the organisations that need it most. She has built her career at the intersection of information security, internal audit, and data protection — leading security programmes, standing up compliance functions from the ground up, and advising executive teams and boards on cyber risk.",
      "Her experience spans regulated and high-growth environments across financial services, technology, healthcare, and manufacturing, covering ISO 27001 implementation and audit, privacy programmes under the DPDP Act and GDPR, and incident readiness for businesses operating at national and international scale.",
      "Under her leadership, Arysec has grown into a practice of more than 50 certified professionals, delivering governance, security, and IT services from Mumbai to clients across India and global markets.",
    ],
    quote: "Security earns its place when it lets the business move faster, not slower. Our job is to give leaders a clear, honest picture of their risk — and then do the work to reduce it.",
  },
  {
    name: "Tushar Patil",
    role: "Chief Information Security Officer",
    paragraphs: [
      "Tushar Patil directs information security strategy and governance across the firm. His work centres on establishing resilient defence postures, managing operational risk, and safeguarding critical digital assets for organisations navigating complex regulatory environments.",
      "He guides security operations, vulnerability management, and incident readiness programmes that protect enterprise technology estates. By translating complex technical threats into clear risk decisions, he helps executive teams maintain strong security governance without compromising business agility.",
    ],
    quote: "Effective cybersecurity is built on continuous visibility and practical governance, enabling organisations to protect what matters most while operating with confidence.",
  },
  {
    name: "Anshu Tiwari",
    role: "Chief Technology Officer",
    paragraphs: [
      "Anshu Tiwari leads technology strategy and engineering architecture for the firm. He oversees the development of robust technology platforms, modern infrastructure systems, and technical delivery standards that support digital transformation initiatives.",
      "His focus includes secure software design, scalable systems engineering, and the integration of modern technologies. Working closely with delivery teams, he ensures technology investments remain reliable, scalable, and closely aligned with organizational objectives.",
    ],
    quote: "Modern technology architecture should deliver resilient foundations and dependable execution, turning complex engineering into sustainable business capability.",
  },
];

/** Arysec Academy LLP is a separate company with its own roles. */
const academyLeaders = [
  {
    name: "Anshu Tiwari",
    role: "CEO",
    paragraphs: [
      "Anshu Tiwari serves as Chief Executive Officer of Arysec Academy, leading executive operations and technology education strategy. He oversees the curriculum architecture, instructional delivery platforms, and growth initiatives that position the academy as a trusted learning destination for technical teams and corporate leaders.",
      "His focus bridges technical engineering depth with practical pedagogy, ensuring every track reflects realistic threat scenarios and contemporary defensive methods. By aligning coursework with real industry demands, he empowers professionals to build practical skills that immediately strengthen enterprise security posture.",
    ],
    quote: "Professional education must reflect the realities of live systems, preparing engineers and leaders to solve complex challenges with precision and speed.",
  },
  {
    name: "Unnati Shinde",
    role: "Managing Director",
    paragraphs: [
      "Unnati Shinde guides the organizational vision and strategic direction of Arysec Academy. She established the academy to bridge the divide between theoretical compliance concepts and practical operational capability, ensuring that workforce and technical education delivers measurable risk reduction for modern enterprises.",
      "Her leadership centres on developing rigorous learning frameworks and expanding institutional reach across India and international markets. Working closely with corporate partners and regulatory bodies, she ensures programmes uphold high instructional standards while adapting to evolving governance requirements.",
    ],
    quote: "Meaningful security education transforms awareness into genuine capability, giving teams the clarity and confidence to protect their organizations every day.",
  },
];

module.exports = { leaders, academyLeaders };
