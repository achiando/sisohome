import { getCompanyAddress, getCompanyEmail, getCompanyPhone } from "@/lib/company"
import { COOKIE_POLICY_VERSION, POLICY_LAST_UPDATED, PRIVACY_POLICY_VERSION, TERMS_VERSION } from "@/lib/consent-versions"
import { siteUrl } from "@/lib/seo"

/**
 * Legal page copy for Abilahome Electronics (apps/diy).
 *
 * This is a plain-language draft covering Kenya's Data Protection Act 2019
 * and ODPC cookie guidance. It is NOT legal advice — an advocate should
 * review before production launch (flagged in STATUS.md).
 *
 * Contact facts come from env via lib/company.ts; placeholders are rendered
 * as-is so we never invent an address or phone number.
 */

export interface LegalSection {
  heading: string
  paragraphs: string[]
  bullets?: string[]
}

export interface LegalPage {
  title: string
  description: string
  version: string
  lastUpdated: string
  intro: string
  sections: LegalSection[]
}

function contactLine(): string {
  const address = getCompanyAddress()
  const phone = getCompanyPhone()
  const email = getCompanyEmail()
  return `Abilahome Electronics (operated by Tijwa Limited), ${address}. Phone: ${phone}. Email: ${email}.`
}

export function getTermsPage(): LegalPage {
  return {
    title: "Terms of Use",
    description:
      "Terms of use for Abilahome Electronics — how ordering works, what this site does and does not do, and the rules for using it.",
    version: TERMS_VERSION,
    lastUpdated: POLICY_LAST_UPDATED,
    intro:
      "These terms govern your use of abilahome.com. By using the site you agree to them. If you do not agree, please do not use the site.",
    sections: [
      {
        heading: "Who we are",
        paragraphs: [contactLine()],
      },
      {
        heading: "What this site is",
        paragraphs: [
          "Abilahome Electronics is a product discovery and shopping platform. You browse products and projects, add them to your cart, and send your order to us on WhatsApp. Orders are confirmed by a real person.",
        ],
        bullets: [
          "There is no online checkout, payment, or purchase on this site.",
          "Adding products to your cart does not reserve stock or create a contract.",
          "Prices shown are final for the products as listed. Stock, delivery charges and any order-specific details are confirmed with you on WhatsApp before a contract is formed.",
          "VAT is calculated at 16% and shown in your cart total.",
        ],
      },
      {
        heading: "Orders",
        paragraphs: [
          "When you submit an order through the cart we save the details you gave us so we can respond. Submitting an order is an invitation for us to offer, not an offer by you to buy. A contract is only formed when we confirm the order with you directly (for example by accepting payment for it).",
        ],
      },
      {
        heading: "Acceptable use",
        paragraphs: ["You agree not to:"],
        bullets: [
          "use the site for any unlawful purpose or to harass our staff;",
          "attempt to gain unauthorised access to the site, its database, or other systems;",
          "scrape, copy, or republish our catalog, prices, or content at scale without written permission;",
          "submit false or misleading orders;",
          "interfere with the site's security or availability.",
        ],
      },
      {
        heading: "Intellectual property",
        paragraphs: [
          "The site's design, text, logos, product images, and project guides belong to us or our licensors. You may view and print pages for personal or internal business use. You may not republish them commercially without permission.",
        ],
      },
      {
        heading: "Product information",
        paragraphs: [
          "We aim for accurate specifications, prices, and availability. Technical data is published from our catalog sources; if something is unconfirmed we say so rather than guess. Always confirm critical specifications with us before you rely on them for an order.",
        ],
      },
      {
        heading: "Links to other sites",
        paragraphs: [
          "We link to Google Maps, WhatsApp, and other third parties for convenience. Those sites have their own terms and privacy practices; we are not responsible for them.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: [
          "The site is provided as available. To the extent permitted by law, we are not liable for indirect or consequential losses arising from your use of the site, or from reliance on catalog information that you should have confirmed with us. Nothing in these terms limits liability that cannot be limited under Kenyan law.",
        ],
      },
      {
        heading: "Changes to these terms",
        paragraphs: [
          `We may update these terms. The version above (${TERMS_VERSION}) is the one in force. Continued use after a change means you accept the new terms.`,
        ],
      },
      {
        heading: "Governing law",
        paragraphs: [
          "These terms are governed by the laws of the Republic of Kenya. The courts of Kenya have exclusive jurisdiction over disputes arising from them.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [contactLine()],
      },
    ],
  }
}

export function getPrivacyPage(): LegalPage {
  return {
    title: "Privacy Policy",
    description:
      "How Abilahome Electronics collects, uses, and protects your personal data under Kenya's Data Protection Act 2019 — including your rights to access, correct, and delete it.",
    version: PRIVACY_POLICY_VERSION,
    lastUpdated: POLICY_LAST_UPDATED,
    intro:
      "This policy explains what personal data we collect when you use abilahome.com, why we collect it, and the rights you have over it. We process personal data in accordance with Kenya's Data Protection Act, 2019.",
    sections: [
      {
        heading: "Who is responsible",
        paragraphs: [
          `Abilahome Electronics, operated by Tijwa Limited, is the data controller for the personal data described here. Contact: ${getCompanyEmail()} · ${getCompanyPhone()} · ${getCompanyAddress()}`,
        ],
      },
      {
        heading: "What we collect",
        paragraphs: ["We only ask for what an order needs:"],
        bullets: [
          "Name, phone number, and delivery or collection address (always).",
          "Email address, if you provide one.",
          "For company orders: business name, KRA PIN, organisation type, invoice email, LPO number.",
          "What you are building (notes), if you choose to tell us.",
          "Order contents — the products, quantities, and prices you selected.",
          "Technical data: IP address, browser user-agent, and timestamps when you record a cookie preference or submit an order (used as consent proof).",
        ],
      },
      {
        heading: "What we do not collect",
        paragraphs: [
          "We do not collect payment card details — there is no online payment on this site. We do not run advertising trackers. We do not buy personal data from third parties.",
        ],
      },
      {
        heading: "Why we process it (lawful basis)",
        paragraphs: [
          "Under section 30 of the Data Protection Act, we rely on these bases:",
        ],
        bullets: [
          "Performance of a contract / steps at your request: processing your order, and following up on it.",
          "Consent: optional analytics cookies (off unless you allow them), and recording your cookie preferences.",
          "Legitimate interests: securing the site, preventing abuse, and keeping basic business records — balanced against your rights.",
          "Legal obligation: retaining records we must keep for tax or regulatory purposes (for example eTIMS invoicing details you provide).",
        ],
      },
      {
        heading: "How we use it",
        paragraphs: [
          "To process your order, deliver goods you order from us directly, answer your questions, keep business records, and secure the site. We do not use your order details for unrelated marketing without asking you first.",
        ],
      },
      {
        heading: "Who we share it with",
        paragraphs: [
          "Only what is needed to fulfil an order:",
        ],
        bullets: [
          "WhatsApp (Meta) — when you choose to send your order via WhatsApp; the message contents go through their service under their terms.",
          "Courier partners — delivery name, address, and phone, when you request countrywide delivery.",
          "Our email service — if you use the email-the-order option or we reply by email.",
          "Professional advisers and regulators where the law requires it.",
        ],
      },
      {
        heading: "Where it is stored",
        paragraphs: [
          "Order and consent records are stored in our production database. We take reasonable technical measures (access control, HTTPS, hashed admin sessions) to protect them.",
        ],
      },
      {
        heading: "How long we keep it",
        paragraphs: [
          "Order requests are kept so we can follow up and meet bookkeeping duties; we review and delete or anonymise them when they are no longer needed. Cookie-consent proof is kept for the life of the relevant policy version plus a reasonable retention window. You can ask us to delete your records sooner — see your rights below.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "Under sections 26 and 40–49 of the Data Protection Act you may:",
        ],
        bullets: [
          "Access the personal data we hold about you.",
          "Correct data that is inaccurate or incomplete.",
          "Delete your personal data (erasure), subject to any records we must keep by law.",
          "Withdraw consent at any time (this does not affect processing already done).",
          "Object to or restrict certain processing.",
          "Lodge a complaint with the Office of the Data Protection Commissioner (ODPC), Kenya.",
        ],
      },
      {
        heading: "How to exercise your rights",
        paragraphs: [
          `Use the self-service page at ${siteUrl()}/data (Your data) to download or delete your order records — we verify by the phone and email you used. Or email ${getCompanyEmail()} with the phone number on your order. We respond within the timelines set by the Act.`,
        ],
      },
      {
        heading: "Children",
        paragraphs: [
          "This site is aimed at adults and business buyers. We do not knowingly collect data from children.",
        ],
      },
      {
        heading: "Changes to this policy",
        paragraphs: [
          `We may update this policy; the version above (${PRIVACY_POLICY_VERSION}) is the one in force. Material changes will be announced on the site.`,
        ],
      },
      {
        heading: "Contact and complaints",
        paragraphs: [
          `Questions or requests: ${getCompanyEmail()}. If you are unhappy with our response you may complain to the ODPC (dataportal.odpc.go.ke).`,
        ],
      },
    ],
  }
}

export function getCookiesPage(): LegalPage {
  return {
    title: "Cookie Policy",
    description:
      "Which cookies abilahome.com uses, why, and how to control them. Essential cookies only by default — analytics stay off until you allow them.",
    version: COOKIE_POLICY_VERSION,
    lastUpdated: POLICY_LAST_UPDATED,
    intro:
      "Cookies are small text files stored on your device. This site uses very few of them, and we ask for your preference before any non-essential cookie is set.",
    sections: [
      {
        heading: "Cookies we use",
        paragraphs: ["Current cookies on abilahome.com:"],
        bullets: [
          "tijwa_admin_session — admin sign-in session (httpOnly, 7 days). Set only when an administrator logs in; never set for visitors.",
          "tijwa_diy_visitor — anonymous visitor ID (httpOnly, 12 months). Set only when you save a cookie preference, so we can prove which preference you made. It contains no personal data.",
          "tijwa_diy_cookie_consent — your cookie choices in this browser (localStorage). Lets us avoid re-asking you on every page.",
          "tijwa_diy_quote_basket — your cart (localStorage), so products you added stay while you browse.",
          "theme / next-themes — light or dark mode choice (localStorage).",
        ],
      },
      {
        heading: "Categories",
        paragraphs: ["Our consent banner groups cookies into three categories:"],
        bullets: [
          "Essential — required for the site to work (sessions, security, your cart). Always on; the site cannot function without them.",
          "Preferences — remembers choices such as dark mode. Optional.",
          "Analytics — usage statistics to help us improve the site. None are installed today; the category exists so that if we add analytics later, it only runs with your consent. Default: off.",
        ],
      },
      {
        heading: "Third-party content",
        paragraphs: [
          "Pages may embed Google Maps (for our shop location) or link to WhatsApp. Those services may set their own cookies when you interact with them; we do not control them. Sending an order via WhatsApp is your choice and is governed by Meta's terms.",
        ],
      },
      {
        heading: "How to control cookies",
        paragraphs: [
          "Use the Cookie settings link in the footer to change your choices at any time. You can also clear cookies in your browser settings — we will simply ask you again next time. Blocking essential cookies will break signing in and possibly the cart.",
        ],
      },
      {
        heading: "Changes",
        paragraphs: [
          `If the cookies on this site change, we will update this policy and re-ask for consent where required. Current version: ${COOKIE_POLICY_VERSION}.`,
        ],
      },
      {
        heading: "Contact",
        paragraphs: [contactLine()],
      },
    ],
  }
}
