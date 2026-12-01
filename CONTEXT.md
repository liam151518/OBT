# OBT Apparel — context

Read this first in a new chat. It is the current map of the project. Brand voice lives in `Brand.md`. The longer local history is `DEV_LOG.md` (not on GitHub). Code relationships are in `graphify-out/graph.json`.

**Repo:** https://github.com/liam151518/OBT.git (`main`, public)
**Name:** One Body Temple (OBT)
**Live site:** https://onebodytemple.co.za and https://www.onebodytemple.co.za
**Last updated:** 2026-12-01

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
- Convex for products, guest cart, and contact submissions
- Clerk (`@clerk/nextjs`) for customer sign-in. Development app is `OBT` (`app_3MsZ43PiePBfZ2M72wgow7yLW7K`). `convex/lib/auth.ts` still does not read the Clerk session, so the cart stays a guest cart until that seam is connected.
- The storefront is hosted on Vercel. The database stays on Convex. Email stays on domains.co.za. Do not move the app or the database onto the cPanel hosting package.

## Commands

```bash
npm run dev          # http://localhost:3000
npx tsc --noEmit
npm run build
graphify query "question"          # uses graphify-out/graph.json
graphify update .                  # refresh the graph after code changes (no LLM)
```

Graphify for this repo is `graphify-out/graph.json` (code plus brand concepts). This workspace's `.cursor/mcp.json` points the Graphify server at that file. If a chat is still attached to another repo's graph, pass `project_path` `/Volumes/Content SSD/obt-apparel`.

```bash
./scripts/refresh-graph.sh
```

## Routes

| Route | What it is |
|---|---|
| `/` | Home: ticker, hero video, all products, community row, brand story |
| `/shop` | All products. `?category=` filters (for example `Tees`) |
| `/shop/female`, `/shop/male` | Women / Men |
| `/product/[slug]` | Product page: gallery, colors, sizes, add to cart, size chart, related pieces |
| `/contact` | Form saved with `contact.submit` |
| `/policies` | Privacy, Returns, Terms, Accessibility |
| `/ig` | Instagram placeholder |
| `/cart`, `/checkout`, `/checkout/return` | Dark buying rooms. Checkout requires a Clerk account. |
| `/account` | Dark account room: orders, newsletter, messages, reviews, profile |
| `/sign-in`, `/sign-up` | Dark Clerk email and password rooms |
| `/admin` | Staff desk. Requires an admin email and a fresh authenticator code at `/admin/mfa` |
| `/affiliate` | Partner portal |
| `/design-preview` | Desk visual fixtures. Disallowed in robots |

Shared chrome for the shop is `src/components/site/site-shell.tsx` (ticker, frosted nav, search, bag link to `/cart`, footer). The buying, account, auth, and desk rooms do not use that chrome.

## Hosting

The public site is Vercel project `obt` on team scope `liamxandersantos-3806s-projects`. Pushing `main` deploys production. `https://obt-five.vercel.app` is the same deployment.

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
- Bag key: `localStorage` `obt.bag.v1` via `src/lib/cart-store.ts`
- Staff calls use `CONVEX_SERVER_SECRET` on both Convex production and Vercel. `ADMIN_EMAILS` and `DESK_MFA_SECRET` live on Vercel
- Push functions: `npx convex deploy --yes`. Shelf prices: `npx convex run catalog:applyShelfPrices --prod`. Do not run `products:seed`

## Brand (short)

- Anchor: Your body is a temple. Honor it through how you live.
- Colors: Ink `#0E0E0E`, Bone `#F3EFE7`, Ember `#C2410C`, White
- Type: Libre Baskerville for headlines, Inter for UI. The wordmark is custom art, not a font.
- Live mark: the thin wordmark. Header and footer use `public/obt-wordmark-white.svg` and `public/obt-wordmark-black.svg`. Source PNG: `public/obt-logo.png` (same file as `Logo/OBT Thin Logo White.png`). Bold master: `Logo/OBT Logo.png`
- Favicon and home-screen icon: the thin wordmark on ink, the same mark as the header. `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`, plus `public/icon-192.png`, `public/icon-512.png`, and `public/maskable-512.png`
- Do not send customers to Tapstitch. `tapstitchUrl` is supplier-only.

## Catalog

The live catalog is three unisex products in `src/data/products.ts`: Runner Cap (R450), Solid Color T-Shirt (R550, pack eligible), and Washed Cotton (R650). Costs stay server-side. Photos come from `~/Desktop/OBT Product`. Rebuild with `python3 scripts/build-desktop-catalog.py`. Do not run `scripts/generate-product-data.ts`; that restores the old Tapstitch catalog. Shelf prices can be edited in `/admin/products`.

## Do not

- Invent prices, reviews, athlete counts, or payment logos
- Recreate the wordmark by typing "OBT"
- Commit `.env*`, `DEV_LOG.md`, or `Philisophy and Copy.md`
- Treat policy copy as legal advice

## Known placeholders

- Hero film: `public/hero/placeholder-pin.mp4` (short, low resolution). Replace the file when the real brand film exists.
- Payment uses Stitch when `STITCH_CLIENT_ID` and `STITCH_CLIENT_SECRET` are set. Without them, checkout finishes on a test return URL and does not mark the order paid.
- Account sign-in uses the Clerk development instance. A production Clerk instance is not configured yet.
- Instagram is a coming-soon page.
