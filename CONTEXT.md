# OBT Apparel — context

Read this first in a new chat. It is the current map of the project. Brand voice lives in `Brand.md`. The longer local history is `DEV_LOG.md` (not on GitHub). Code relationships are in `graphify-out/graph.json`.

**Repo:** https://github.com/liam151518/OBT.git (`main`, public)
**Name:** One Body Temple (OBT)
**Live site:** https://onebodytemple.co.za (`www` redirects here)
**Last updated:** 2026-12-03

## What this is

A premium apparel storefront. The body is a gift to steward, not neglect and not worship. The live UI is a shop in the shape of a clean athletic catalog (announcement bar, frosted nav, hero film, product grid, product page, dark footer). Copy and colors come from the OBT brand kit, not from reference sites.

## Read next

| Need | File |
|---|---|
| Voice, vision, mission, pillars | `Brand.md` |
| Full playbook (local only) | `Philisophy and Copy.md` |
| Logo rules, colors, type | `brand-kit/guidelines.md` and `brand-kit/index.html` |
| Catalog | `src/data/products.ts` |
| Size charts | `src/data/sizing.ts` |
| Legal copy (placeholder, not lawyer-reviewed) | `src/data/policies.ts` |
| Session history | `DEV_LOG.md` |

## Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4
- Convex for the catalog, orders, customers, store credit, support, reviews, broadcasts, banners, and affiliates. Contact submissions also open a ticket.
- Clerk (`@clerk/nextjs`) for customer sign-in. Development app is `OBT` (`app_3MsZ43PiePBfZ2M72wgow7yLW7K`), instance `ins_3MsZ42ReGLkwDA7uTZlAFBoC31V`. Production instance is `ins_3MuTa8mpi75GGzCU4VfefA8TpVs`. The live site proxies the Clerk Frontend API through `https://onebodytemple.co.za/__clerk` because the Clerk CNAMEs are not on the DNS yet. Sign-in and create-account offer email and password, or Google, and both Google paths are confirmed working on the live site. Production Google uses the One Body Temple OAuth client in project `one-body-temple` (`688181328839`). The redirect URI on that client is `https://onebodytemple.co.za/__clerk/v1/oauth_callback`. Convex production issuer is `https://clerk.onebodytemple.co.za`. Local `.env.local` stays on the development keys.
- The bag is local: `localStorage` key `obt.bag.v1` in `src/lib/cart-store.ts`. Adding a piece opens the slide-over bag. Checkout creates the Convex order.
- The storefront is hosted on Vercel. The database stays on Convex. Email stays on domains.co.za. Do not move the app or the database onto the cPanel hosting package.
- PostHog EU project `378802`. The browser sends events through `/ink` (`next.config.ts` rewrites that path to `https://eu.i.posthog.com`). `src/instrumentation-client.ts` starts the client. Signed-in shoppers are identified with their Clerk user id. Localhost is not captured. The desk overview reads visitor counts from `src/lib/posthog-insights.ts` using `POSTHOG_HOST` (`https://eu.posthog.com`), `POSTHOG_PROJECT_ID` (`378802`), and `POSTHOG_PERSONAL_API_KEY`. The project token is public. The personal key is on Vercel production and in local `.env.local` only. Do not commit either.

## Commands

```bash
npm run dev          # http://localhost:3000
npx tsc --noEmit
npm run build
graphify query "question"          # uses graphify-out/graph.json
graphify update .                  # refresh the graph after code changes (no LLM)
```

Graphify for this repo is `graphify-out/graph.json` (code plus brand concepts). Rebuilt 2026-12-03 at `07d5692`: 1045 nodes, 2713 edges, 47 communities. This workspace's `.cursor/mcp.json` points the Graphify server at that file. If a chat is still attached to another repo's graph, pass `project_path` `/Volumes/Content SSD/obt-apparel`.

```bash
./scripts/refresh-graph.sh
```

## Routes

| Route | What it is |
|---|---|
| `/` | Home: ticker, hero video, all products, community row, brand story |
| `/shop` | All products. `?category=` filters (for example `Tees`) |
| `/shop/female`, `/shop/male` | Women shows an in-development notice and early-access form above the unisex pieces. Men is the same unisex grid. |
| `/product/[slug]` | Split product page (`ProductView`): desktop 2-column vertical studio gallery with click-to-zoom lightbox (swipe carousel on mobile), sticky right buy-box with rating anchor, stock/returns/delivery checklist, square photo colour swatches, size guide modal, Single / 3-Pack / 5-Pack / Founder's Pack bundles, inline "Complete your look" quick-add cards, flush accordions, two-row OBT mindset split grid, internal verified reviews (`ProductReviews`), and swatch-interactive collection row (`SwatchProductCard`). |
| `/contact` | Form saved with `contact.submit`, and a ticket is opened for the desk |
| `/policies` | Privacy, Returns, Terms, Accessibility |
| `/ig` | Instagram placeholder |
| `/cart` | Standalone buying room. Two-column bag with white-ground photos, pack selector, keep-offer, two-stage delivery/credit progress, and promo code input. |
| `/checkout`, `/checkout/return` | Standalone checkout and return. Sign-in required. SA address combobox, custom province select, Standard/Insured/Founder delivery cards, itemized invoice. |
| `/account` | Standalone Member Sanctuary (`src/components/account/`). Desktop uses a fixed full-height non-scrolling left rail (`AccountNav`) with the OBT wordmark, sculpted dark Member Pass card (standing badge, store credit, rotation count), grouped Locker (`Orders`, `Credit`, `Reviews`, `Exchange · Soon`) and Ekklesia & Care (`Ekklesia`, `Support`, `Profile`) links, and embedded slide-over `BagDrawer`. A `Partner` group appears only for a customer linked to an affiliate. Mobile uses a full-width sticky header, slide-over Member Pass drawer, and fixed 5-tab bottom dock. Right pane (`AccountWorkspace`) uses a `1320px` 12-column responsive layout with monochrome `AccountStatusBadge` and `AccountOrderTimeline`, live standing progress, 1-click reorder, Store Credit ledger (`creditLedgerForUser`), Ekklesia dispatches & verified community voices, split-pane Direct Support concierge, 1-tap editable star reviews, OBT Exchange circular resale preview, Partner metrics dashboard (`PartnerRoom`, `desk.partnerMetricsForUser`), and SA street-autocomplete profile. |
| `/sign-in`, `/sign-up` | Standalone auth header. Email and password, or Continue with Google. `/sso-callback` finishes the Google return. |
| `/admin` | Staff operations desk ("The Desk"): 5-band overview, orders grid and print slip, customers and loyalty, support SLA, reviews, pricing and stock editor, affiliates list and **affiliate detail** (`/admin/affiliates/[id]`), payouts, banners. Stock is per colour and size, default 50, and is not shown as a count on the storefront. Requires an admin email (`liamxandersantos@gmail.com` or `tristan9.vanniekerk@gmail.com`) and a fresh authenticator code at `/admin/mfa`. The gate is enforced in `src/proxy.ts` and re-armed on every desk request, so the code is asked again after 15 minutes of inactivity. Desk number fields (`DeskNumber`) keep what you type, including a cleared field, and commit the number when you leave the field. |
| `/affiliate` | Redirects to `/account?section=partner`. The whole partner portal (metrics, agreement, bank vault, payout request, payout history, ledger) lives in the account room now. |
| `/design-preview` | Public deterministic QA harness (`RICH`, `EMPTY`, `OUT_OF_ORDER` desk fixtures, plus `?room=account&state=rich|empty&section=...` for the Member Sanctuary). Disallowed in robots. |

Shop pages use `src/components/site/site-shell.tsx` through `src/components/site/shop-frame.tsx` (ticker, frosted nav, search, bag button, footer). The bag button opens `src/components/buying/bag-drawer.tsx`. The bag, checkout, return, account, sign-in, staff desk, and partner portal each use their own isolated room chrome without the marketing nav or footer. The desk scopes `.desk` (`#0F0F0F` dark rail & top bar around `#FAFAF8` canvas, `#FFFFFF` cards, `#C2410C` Ember accent).

## Hosting

The public site is Vercel project `obt` on team scope `liamxandersantos-3806s-projects`. Pushing `main` deploys production. `https://obt-five.vercel.app` is the same deployment. The app sends `www.onebodytemple.co.za` to `https://onebodytemple.co.za`.

The Vercel MCP in Cursor is signed into a different account. Use the CLI with the Liam config:

```bash
vercel --global-config "$HOME/.vercel-liam" --scope liamxandersantos-3806s-projects
```

DNS is managed in the domains.co.za client portal under **Manage DNS**. cPanel Zone Editor on this package can only add MX records, and it hides the website records. Leave the nameservers on domains.co.za (`ns1.tld-ns.net`, `ns2.tld-ns.com`, `ns3.tld-ns.net`, `ns4.tld-ns.com`). Moving them to Vercel would drop mail.

Website records, checked 2026-11-12:

| Name | Type | Value |
|---|---|---|
| `onebodytemple.co.za` | A | `216.198.79.1` |
| `onebodytemple.co.za` | A | `64.29.17.1` |
| `www.onebodytemple.co.za` | CNAME | `7a17130b921a2701.vercel-dns-017.com` |

Mail stays where it is: MX priority `10` to `mx1.tld-mx.com`, and `mail.onebodytemple.co.za` points at `169.239.218.80`. Leave SPF, DKIM, and DMARC alone. Vercel issues the site certificate for the apex and `www`.

## Backend

Convex production deployment: `qualified-anteater-360` (team `liam-37242`).

- Cloud: `https://qualified-anteater-360.eu-west-1.convex.cloud`
- Local dev: `.env.local` points at the dev deployment `agreeable-dotterel-585`
- Production env for Vercel is in `.env.production.local` (gitignored): `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`
- Tables include the original catalog tables plus `customers`, `customerCredits`, `tickets`, `ticketMessages`, `reviews`, `broadcasts`, `banners`, `affiliates`, and `payouts`
- Bag key: `localStorage` `obt.bag.v1`. Money math is `src/lib/order-summary.ts` (ZAR cents). Shelf prices are major rand. Recognised revenue is paid, packing, shipped, and delivered.
- Staff calls use `CONVEX_SERVER_SECRET` on both Convex production and Vercel. `ADMIN_EMAILS` (`liamxandersantos@gmail.com`, `tristan9.vanniekerk@gmail.com`) and `DESK_MFA_SECRET` live on Vercel. Tristan is a co-founder and can open The Desk after he signs in with that email and completes the authenticator step at `/admin/mfa`. Do not print those secrets.
- `customers` and `affiliates` are joined by **email**, lower-cased. `desk.linkCustomerToAffiliate` (staff only) creates or updates the affiliate row for a customer's email, so the customer immediately reaches `/account?section=partner`. `desk.unlinkCustomerFromAffiliate` pauses the code and keeps the ledger, agreement, and payout history. The partner action lives on `/admin/customers/[id]` under a Partner card, not on the list, so the list only shows partner state. The list has a Partner filter.
- `desk.partnerPortalForUser` returns everything the account Partner room needs: metrics, agreement, masked bank summary, payout history, commission ledger, and onboarding state. `requirePartner(ctx, userId)` in `convex/lib/staff.ts` resolves the affiliate from the stored customer row, so `signAffiliateAgreement`, `saveAffiliateBankDetails`, and `requestAffiliatePayout` take `userId` and cannot act on another partner's profile.
- **Partner onboarding is a gate.** The Partner room renders `PartnerOnboarding` until an agreement is signed, then the hub. Steps are how_it_works, preferences, sign, bank, tracked in `affiliateOnboarding`. Bank details are rejected server-side until an agreement exists, and require `ownAccount` plus a second confirmation when the holder name differs from the signed name. `signAffiliateAgreement` requires all four `CONSENT_CLAUSES` and a typed email matching the partner account, and stores `documentText`, `signatureText`, `email`, `ip`, `userAgent`, `identityMethod`, and `consentAccepted`. Consent ids, terms text, and `HOW_IT_WORKS` live in `src/lib/partner-agreement.ts`. Bump `AGREEMENT_VERSION` on any terms edit. This is an audit trail, not legal advice.
- `desk.updateAffiliate` edits a partner's name, code, rates, notes, and status without touching the ledger, agreements, payouts, attributions, or bank details. `desk.getAffiliateDetail` returns one partner with performance, support threads, payouts, ledger, and agreement. `desk.listAffiliates` adds `ticketCount`, `openTicketCount`, and `referredVisits`. Partner tickets carry `affiliateCode`; `/admin/support?partner=1` filters to them.
- The partner agreement is **v2.0**: 12 numbered clauses in `AGREEMENT_CLAUSES`, with `LEGAL_REVIEW_NOTICE` shown on the page. It is a draft written by an engineer, not a lawyer, and must be reviewed by a South African legal practitioner before launch. Existing v1.0 signatures keep their stored `documentText`.
- `/admin/customers` is a real `<table>` with fixed column widths, in a plain `div` rather than `Card`. `Card` is `flex flex-col gap-3.5 py-4` and Tailwind emits `gap-0`/`py-0` **before** `gap-3.5`/`py-4`, so those overrides lose the cascade and leave a white band above the header. Below `lg` it stacks one card per customer.
- `POST /api/affiliate-visit` records one referred landing per code per browser session into `events` (`affiliate_visit`), which feeds the Partner dashboard funnel. The id is a random session value, never the Clerk user id.
- Sign-ups reach the Customers page through `POST /api/webhooks/clerk` (Clerk `user.created` / `user.updated` → `desk.upsertFromClerk`). It verifies the Svix signature with `CLERK_WEBHOOK_SIGNING_SECRET` and fails closed when that secret is missing. The endpoint has to be on the **Production** Clerk instance, pointing at `https://onebodytemple.co.za/api/webhooks/clerk`. Clerk does not replay people who signed up before it existed. Opening `/admin/customers` copies the full production Clerk user list into `customers`. `syncSignedInCustomer` also records whoever is signed in the next time they open the shop, account, bag, or checkout.
- Push functions: `npx convex deploy --yes`. Shelf prices: `npx convex run catalog:applyShelfPrices --prod`. Do not run `products:seed`

## Brand (short)

- Anchor: Your body is a temple. Honor it through how you live.
- Colors: Ink `#0E0E0E`, Bone `#F3EFE7`, Ember `#C2410C`, White
- Type: Libre Baskerville for headlines, Inter for UI. The wordmark is custom art, not a font.
- Live mark: the thin wordmark. Header and footer use `public/obt-wordmark-white.svg` and `public/obt-wordmark-black.svg`. Source PNG: `public/obt-logo.png` (same file as `Logo/OBT Thin Logo White.png`). Bold master: `Logo/OBT Logo.png`
- Favicon and home-screen icon: the thin wordmark on ink, the same mark as the header. `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`, plus `public/icon-192.png`, `public/icon-512.png`, and `public/maskable-512.png`
- Do not send customers to Tapstitch. `tapstitchUrl` is supplier-only.

## Catalog

The live catalog is four unisex products in `src/data/products.ts`: Runner Cap (R450, cost R180), Solid Color T-Shirt (R550, cost R210, pack eligible, five colours including White), Washed Cotton (R650, cost R260, pack eligible), and Crew Socks (white, one size). The sock shelf is whatever is saved in The Desk. Socks can use the 3-Pack and 5-Pack. The Founder's Pack stays on the tees only. Costs stay off the storefront. Photos are white-ground. Do not run `scripts/generate-product-data.ts`; that restores the old Tapstitch catalog. `Product Catalog.md` is that retired export. Shelf prices and stock are edited in `/admin/products`. Stock is kept per colour and size. Missing stock starts at 50. Shoppers see In stock or Sold out, never the count. An order holds the pieces until it is cancelled. A size at 0 cannot be ordered, and a pack cannot be ordered unless that many pieces remain.

Pack rates are `PACK_TIERS` in `src/lib/order-summary.ts`, shared by the product page, the slide-over bag, `/cart`, and Stitch checkout. Single is full price. 3-Pack is 15% off. 5-Pack is 20% off. Both tees are pack eligible. The Founder's Pack is one of each color at the same 20% rate (Washed Cotton R2,600, Solid Color T-Shirt R2,200 now that White is the fifth colour). The order stores `founderPack` and the account receipt shows a numbered founder certificate. There is no dedicated women's product yet. `/shop/female` says the line is in development and saves the email with `contact.submit`.

## Do not

- Invent prices, reviews, athlete counts, or payment logos
- Recreate the wordmark by typing "OBT"
- Commit `.env*`, `DEV_LOG.md`, or `Philisophy and Copy.md`
- Treat policy copy as legal advice

## Known placeholders

- Hero film: `public/hero/placeholder-pin.mp4` (short, low resolution). Replace the file when the real brand film exists.
- Dedicated women's silhouettes are not in the catalog yet. The Women's shop page is the notice and the waitlist.
- Payment uses Stitch when `STITCH_CLIENT_ID` and `STITCH_CLIENT_SECRET` are set. Without them, checkout finishes on a test return URL and does not mark the order paid.
- Clerk email and the accounts portal still need the DNS records Clerk lists for `clerk`, `accounts`, `clkmail`, `clk._domainkey`, and `clk2._domainkey`. Those names currently point at the website. Do not change the existing SPF, the site DKIM, or DMARC. Google sign-in and sign-up do not depend on those records and are working.
- Instagram is a coming-soon page.
