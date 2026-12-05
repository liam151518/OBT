# Graph Report - obt-apparel  (2026-12-05)

## Corpus Check
- 190 files · ~127,883 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 1113 nodes · 2871 edges · 56 communities (41 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 54

## God Nodes (most connected - your core abstractions)
1. `next` - 78 edges
2. `formatCents()` - 59 edges
3. `staffClient` - 58 edges
4. `react` - 55 edges
5. `convex` - 54 edges
6. `assertStaffOrMachine()` - 47 edges
7. `api` - 38 edges
8. `OverviewBoard()` - 33 edges
9. `Card()` - 31 edges
10. `StatusPill()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `Convex production qualified-anteater-360` --references--> `submit`  [INFERRED]
  CONTEXT.md → convex/contact.ts
- `No invented prices` --rationale_for--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `OBT storefront` --references--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Guest cart session` --references--> `onAdd()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Anchor line` --references--> `LINES`  [INFERRED]
  Brand.md → src/components/site/site-shell.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (56 total, 15 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (113): api, components, internal, convex, AffiliateCardActions(), AffiliatesPage(), addAffiliate(), removeAffiliate() (+105 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (62): @clerk/nextjs, dynamic, ReceiptPage(), AccountHome(), ACTIVE_STATUS, dynamic, PAID_STATUS, AccountPreviewHarness() (+54 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (59): AdminHome(), dynamic, DeskRefresh(), CATALOG_THUMB_LOOKUP, DeltaChip(), formatSparkPoint(), OverviewBoard(), OverviewCampaignRow (+51 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (36): react, normaliseCode(), PartnerLinkButton(), openModal(), PartnerLinkCustomer, suggestCode(), SignInForm(), SignInPage() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (43): fresh, rearmed, AdminLayout(), dynamic, loadMfa(), verifyMfa(), MfaForm(), submit() (+35 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (50): markPaid, recognisedCount, codePercent, counts, decidePayout, deleteAffiliate, deleteBanner, deleteBroadcast (+42 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (24): body, main(), post(), rawKey, sign(), stamp, timestamp, body (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.14
Nodes (19): OBT storefront, HomePage(), GenderShopPage(), Props, Props, ShopPage(), HomeView(), PILLARS (+11 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (23): Guest cart session, add, clear, current, removeLine, removeLineHelper(), sessionIdArg, updateQuantity (+15 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (26): accentFor(), COLOR_ACCENTS, CSV_PATH, CsvRow, __dirname, discoverDiskMockups(), DISK_FOLDER_ALIASES, DiskMockup (+18 more)

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (22): CartPage(), onRemove(), Milestone(), Row(), BagDrawer(), onKey(), CartLine, closeBagDrawer() (+14 more)

### Community 12 - "Community 12"
Cohesion: 0.14
Nodes (17): AccountLayout(), ACTIVE_STATUS, RECOGNISED, AuthLayout(), BuyingLayout(), StorefrontLayout(), AccountNav(), AccountIcon() (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.17
Nodes (16): generateStaticParams(), ProductPage(), Props, InternalReview, ProductReviews(), ratingWord(), SquareStars(), Accordion() (+8 more)

### Community 14 - "Community 14"
Cohesion: 0.17
Nodes (18): ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS, Glass() (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (20): ProductDetail(), Props, usableVariants(), BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS, INTRO (+12 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (19): seedDefaultStock, address, ALLOWED_TRANSITIONS, creditForUser, creditLedgerForUser, getByReferenceForUser, getForDesk, getMine (+11 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (19): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+11 more)

### Community 18 - "Community 18"
Cohesion: 0.11
Nodes (19): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, qrcode@^1.5.4, react@19.2.4 (+11 more)

### Community 19 - "Community 19"
Cohesion: 0.18
Nodes (15): posthog-js@^1.456.5, posthog-js, CheckoutPage(), pay(), Field(), PROVINCES, ShippingIcon(), Suggestion (+7 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 21 - "Community 21"
Cohesion: 0.16
Nodes (9): Convex production qualified-anteater-360, onebodytemple.co.za, Vercel project obt, list, submit, getOptionalUser(), requireUser(), Ctx (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (17): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @types/d3-geo@^3.1.1, @types/d3-shape@^3.2.0, @types/node@^20, @types/react@^19, @types/react-dom@^19 (+9 more)

### Community 23 - "Community 23"
Cohesion: 0.18
Nodes (14): POST(), settlePacks(), bundlePieces(), DELIVERY_COPY, DeliveryMethod, FOUNDER_NOTE, FOUNDER_RATE, orderSummary (+6 more)

### Community 24 - "Community 24"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 25 - "Community 25"
Cohesion: 0.22
Nodes (11): metadata, Content(), PageHeader(), Pill(), PoliciesView(), PolicySectionView(), SectionPillRow(), useActiveSection() (+3 more)

### Community 26 - "Community 26"
Cohesion: 0.20
Nodes (14): badgeForSection(), buildSectionHref(), COMMUNITY_SECTIONS, LOCKER_SECTIONS, MemberPassCard(), MOBILE_PRIMARY, PARTNER_SECTIONS, RAIL_SECTIONS (+6 more)

### Community 27 - "Community 27"
Cohesion: 0.14
Nodes (3): nextConfig, next, PROVINCES

### Community 28 - "Community 28"
Cohesion: 0.19
Nodes (9): __dirname, DST_BASE, findSource(), main(), Pick, PICKS, ROOT, slug() (+1 more)

### Community 29 - "Community 29"
Cohesion: 0.27
Nodes (8): dynamic, ReturnPage(), ReturnEffects(), BuyingHeader(), STEPS, clearCart(), LABELS, orderStatusLabel()

### Community 30 - "Community 30"
Cohesion: 0.29
Nodes (10): BagCount(), CartIcon(), glassStyle(), NAV, SearchIcon(), SearchPanel(), SiteFooter(), SiteShell() (+2 more)

### Community 31 - "Community 31"
Cohesion: 0.18
Nodes (7): apply, clerk, clerkKey, convex, convexSecret, convexUrl, prod

### Community 32 - "Community 32"
Cohesion: 0.25
Nodes (8): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng

### Community 33 - "Community 33"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 34 - "Community 34"
Cohesion: 0.20
Nodes (9): d3-geo@^3.1.2, @react-three/drei@^10.7.7, @types/qrcode@^1.5.6, name, private, version, d3-geo, @react-three/drei (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.42
Nodes (8): daysBack(), johannesburgDay(), johannesburgHour(), medianOf(), orderRevenueCents(), PROVINCES, sales, support

### Community 36 - "Community 36"
Cohesion: 0.28
Nodes (6): display, metadata, RootLayout(), sans, viewport, ConvexClientProvider()

### Community 37 - "Community 37"
Cohesion: 0.31
Nodes (5): Chevron(), ProductGallery(), onKeyDown(), onPointerUp(), scrollTo()

### Community 38 - "Community 38"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 40 - "Community 40"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 364 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 7`, `Community 8`, `Community 9`, `Community 12`, `Community 13`, `Community 14`, `Community 15`, `Community 16`, `Community 17`, `Community 18`, `Community 21`, `Community 23`, `Community 29`, `Community 30`, `Community 31`, `Community 34`, `Community 35`, `Community 36`, `Community 38`, `Community 39`?**
  _High betweenness centrality (0.296) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05228302544440572 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 27` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 7`, `Community 8`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 15`, `Community 18`, `Community 19`, `Community 23`, `Community 26`, `Community 29`, `Community 30`, `Community 34`, `Community 36`, `Community 37`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06246498599439776 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 3` to `Community 0`, `Community 1`, `Community 34`, `Community 2`, `Community 4`, `Community 36`, `Community 37`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 15`, `Community 18`, `Community 19`, `Community 25`, `Community 26`, `Community 29`, `Community 30`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._