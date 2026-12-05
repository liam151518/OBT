/**
 * One Body Temple partner agreement.
 *
 * DRAFT — NOT LEGAL ADVICE. This text was written by an engineer, not a
 * lawyer, and has not been reviewed by one. It must be reviewed and
 * corrected by a qualified South African legal practitioner before it is
 * relied on. Bump AGREEMENT_VERSION on any edit so older signatures keep
 * the exact text they agreed to.
 */
import { createHash } from "node:crypto";

export const AGREEMENT_VERSION = "v2.0";

export const AGREEMENT_TITLE = "One Body Temple Partner Agreement";

export const AGREEMENT_CLAUSES = [
  {
    number: 1,
    heading: "Definitions",
    body: [
      '"OBT" means One Body Temple, the trading name of the OBT apparel business, operating the online store at onebodytemple.co.za.',
      '"Partner" means the person who signs this agreement and is issued a Code.',
      '"Code" means the checkout code and share link issued to the Partner under clause 3.',
      '"Qualified Order" means an order placed by a buyer using the Code that reaches paid status and is recognised by OBT. An order that is cancelled, refunded, refunded-in-part, or never paid is not a Qualified Order.',
      '"Commission" means the percentage of the goods value of a Qualified Order payable to the Partner, as stated in the Partner account.',
      '"Payout" means a payment of accrued Commission to the Partner under clause 5.',
    ],
  },
  {
    number: 2,
    heading: "Appointment and term",
    body: [
      "OBT appoints the Partner as a non-exclusive referrer of buyers to the OBT store. The Partner is not an employee, agent, franchisee, or joint venturer of OBT and has no authority to bind OBT.",
      "This agreement starts when the Partner signs it and continues until terminated under clause 8.",
    ],
  },
  {
    number: 3,
    heading: "The Code and permitted use",
    body: [
      "OBT issues the Partner a Code and a share link. The Partner may share the Code with genuine personal and community contacts, in person, on social media, and in the Partner's own content.",
      "The Partner must not publish the Code on coupon-aggregator, voucher, or discount-scraping websites.",
      "The Partner must not bid on, buy, or use One Body Temple brand terms in paid search advertising.",
      "The Partner must not misrepresent the Code as an official OBT promotion or imply a partnership beyond this agreement.",
      "OBT may change, suspend, or withdraw the Code, or the buyer discount attached to it, at any time and will inform the Partner when it does.",
    ],
  },
  {
    number: 4,
    heading: "Commission",
    body: [
      "Commission accrues only on Qualified Orders. The Commission percentage is the rate shown in the Partner account at the time the order becomes a Qualified Order.",
      "No Commission accrues on orders that are cancelled, refunded, charged back, or never paid, and any Commission already recorded on such an order may be reversed.",
      "Commission is calculated on the goods value of a Qualified Order excluding courier charges, store credit applied, and discounts other than the Code discount.",
      "OBT may adjust the Commission percentage. A change applies to orders placed after the change and does not affect Commission already accrued.",
    ],
  },
  {
    number: 5,
    heading: "Payment",
    body: [
      "The Partner may request a Payout of accrued Commission from the Partner account. The minimum request is R50.",
      "The Partner may choose store credit, which carries a 10 percent bonus and is applied to the Partner's OBT shopper account, or a South African EFT transfer to the bank account saved in the Partner account.",
      "The Partner confirms that any bank account saved is the Partner's own, or that the Partner is authorised to use it. OBT never displays the full account number to staff.",
      "Every Payout request is reviewed and approved by OBT before payment. OBT may withhold or reject a Payout where Commission is disputed, reversed, or suspected of fraud, and will tell the Partner why.",
      "Payouts are made in South African Rand.",
    ],
  },
  {
    number: 6,
    heading: "Partner obligations",
    body: [
      "The Partner will represent OBT honestly and will not make claims about the products, pricing, availability, or delivery that OBT has not published.",
      "The Partner will disclose that they earn Commission when recommending OBT products where a reasonable buyer would expect to be told.",
      "The Partner will not use the OBT wordmark or imagery in a way that suggests an official endorsement or alters the mark.",
      "The Partner will keep their contact and bank details current in the Partner account.",
    ],
  },
  {
    number: 7,
    heading: "OBT obligations",
    body: [
      "OBT will track orders placed with the Code and make the results, including referred visits, attributed orders, and Commission, visible in the Partner account.",
      "OBT will provide a partner support queue for the Partner's questions about the programme, their Code, and Payouts.",
      "OBT will handle all order fulfilment, returns, and customer service for buyers referred by the Partner.",
    ],
  },
  {
    number: 8,
    heading: "Termination",
    body: [
      "Either party may end this agreement at any time by written notice to the other.",
      "OBT may end this agreement immediately if the Partner breaches clause 3 or clause 6, or if OBT reasonably suspects fraud.",
      "On termination the Code stops working. Commission already accrued on Qualified Orders remains payable, subject to clause 4 and clause 5.",
      "Clauses that by their nature survive termination, including clauses 9, 10, and 11, continue after termination.",
    ],
  },
  {
    number: 9,
    heading: "Personal information and POPIA",
    body: [
      "OBT processes the Partner's personal information, including name, email address, bank details, and signature records, in terms of the Protection of Personal Information Act 4 of 2013.",
      "OBT processes this information to administer the partner programme, calculate and pay Commission, and comply with its legal and tax obligations.",
      "OBT does not sell the Partner's personal information and does not share it with third parties except where required by law or needed to make a Payout.",
      "The Partner may request access to, correction of, or deletion of their personal information by contacting OBT, subject to the records OBT is legally required to keep.",
    ],
  },
  {
    number: 10,
    heading: "Liability",
    body: [
      "The Partner is responsible for their own conduct, content, and tax obligations arising from Commission earned under this agreement.",
      "OBT is not liable for indirect or consequential loss suffered by the Partner, including lost sales or lost Commission from orders that are not Qualified Orders.",
      "Nothing in this agreement limits liability that cannot lawfully be limited.",
    ],
  },
  {
    number: 11,
    heading: "Governing law",
    body: [
      "This agreement is governed by the law of the Republic of South Africa.",
      "Any dispute arising from this agreement is subject to the jurisdiction of the South African courts.",
    ],
  },
  {
    number: 12,
    heading: "Variation and acceptance",
    body: [
      "OBT may vary this agreement by publishing a new version and notifying the Partner. Continued use of the Code after notification accepts the new version.",
      "The Partner accepts this agreement by signing it in the Partner account. The version signed, the date and time, the IP address, and the exact text signed are recorded with the signature.",
    ],
  },
] as const;

/** The full agreement as plain text, hashed and stored with every signature. */
export const AGREEMENT_TEXT = [
  `${AGREEMENT_TITLE} ${AGREEMENT_VERSION}`,
  "",
  ...AGREEMENT_CLAUSES.flatMap((clause) => [
    `${clause.number}. ${clause.heading}`,
    ...clause.body.map((line) => `   ${line}`),
    "",
  ]),
].join("\n");

export const AGREEMENT_HASH = createHash("sha256").update(AGREEMENT_TEXT).digest("hex");

/**
 * Every clause the partner must tick before a signature is accepted. The
 * server rejects a signature unless all of them are present, so a partner
 * cannot be bound by a checkbox they never saw.
 */
export const CONSENT_CLAUSES = [
  { id: "read_terms", label: "I have read the partner agreement in full." },
  {
    id: "paid_orders_only",
    label: "I understand commission accrues only on orders that are paid, and not on cancelled or refunded orders.",
  },
  {
    id: "own_bank_account",
    label: "I confirm any bank account I add is mine, or that I am authorised to use it.",
  },
  {
    id: "payouts_approved",
    label: "I understand payouts are reviewed and approved by One Body Temple before they are sent.",
  },
] as const;

export const CONSENT_IDS = CONSENT_CLAUSES.map((clause) => clause.id);

/** Human-readable summary of what a partner code does, shown during onboarding. */
export const HOW_IT_WORKS = [
  {
    title: "Your code gives buyers a discount",
    body: "Anyone who checks out with your code gets the buyer discount set for you. Share the link or the code itself.",
  },
  {
    title: "You earn commission on paid orders",
    body: "Commission accrues once an order is paid and recognised. Cancelled, refunded, and unpaid orders never earn commission.",
  },
  {
    title: "You choose how you are paid",
    body: "Take +10% store credit on your shopper account, or a South African EFT transfer to your bank account.",
  },
  {
    title: "Payouts are approved by the desk",
    body: "You request a payout from your balance. The desk reviews and approves it, then the money is sent.",
  },
] as const;

export const LEGAL_REVIEW_NOTICE =
  "Draft terms. This agreement has not been reviewed by a lawyer and is not legal advice. It must be reviewed by a qualified South African legal practitioner before launch.";
