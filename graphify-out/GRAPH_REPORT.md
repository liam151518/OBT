# Graph Report - obt-apparel  (2026-12-02)

## Corpus Check
- 178 files · ~119,854 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 1032 nodes · 2678 edges · 51 communities (35 shown, 16 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.83)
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
- Community 49

## God Nodes (most connected - your core abstractions)
1. `next` - 75 edges
2. `formatCents()` - 57 edges
3. `staffClient` - 55 edges
4. `react` - 53 edges
5. `convex` - 50 edges
6. `assertStaffOrMachine()` - 42 edges
7. `api` - 34 edges
8. `OverviewBoard()` - 33 edges
9. `Card()` - 31 edges
10. `getAllProducts()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Convex production qualified-anteater-360` --references--> `submit`  [INFERRED]
  CONTEXT.md → convex/contact.ts
- `OBT storefront` --references--> `HomeView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/home-view.tsx
- `No invented prices` --rationale_for--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Guest cart session` --references--> `onAdd()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Anchor line` --references--> `LINES`  [INFERRED]
  Brand.md → src/components/site/site-shell.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (51 total, 16 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (112): api, components, internal, convex, AffiliateCardActions(), AffiliatesPage(), addAffiliate(), removeAffiliate() (+104 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (70): AdminHome(), dynamic, buildEmptyModel(), buildOutOfOrderModel(), buildRichModel(), CALENDAR_182, DAYS_30, DesignPreviewPage() (+62 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (58): AccountHome(), ACTIVE_STATUS, dynamic, PAID_STATUS, AccountLayout(), ACTIVE_STATUS, RECOGNISED, AccountNav() (+50 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (45): @clerk/nextjs@^7.10.11, @clerk/nextjs, AdminLayout(), dynamic, loadMfa(), verifyMfa(), MfaForm(), submit() (+37 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (33): posthog-js@^1.456.5, posthog-js, react, display, metadata, RootLayout(), sans, viewport (+25 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (37): codePercent, counts, decidePayout, deleteAffiliate, deleteBanner, deleteBroadcast, generateProofUploadUrl, getTicket (+29 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (29): metadata, ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS (+21 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (20): list, action, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.16
Nodes (17): OBT storefront, InternalReview, ProductReviews(), ratingWord(), SquareStars(), Accordion(), CompanionQuickAdd(), GalleryTile (+9 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (21): ProductDetail(), Props, usableVariants(), ProductVariant, BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS (+13 more)

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (17): CheckoutPage(), pay(), Field(), PROVINCES, ShippingIcon(), Suggestion, dynamic, ReturnPage() (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.10
Nodes (21): address, ALLOWED_TRANSITIONS, creditForUser, creditLedgerForUser, getByReferenceForUser, getForDesk, getMine, lastOrderForUser (+13 more)

### Community 14 - "Community 14"
Cohesion: 0.22
Nodes (15): dynamic, ReceiptPage(), HomePage(), generateStaticParams(), ProductPage(), Props, Props, ShopPage() (+7 more)

### Community 15 - "Community 15"
Cohesion: 0.19
Nodes (17): CartPage(), onRemove(), Milestone(), Row(), CartLine, clearCart(), drawerListeners, emit() (+9 more)

### Community 16 - "Community 16"
Cohesion: 0.22
Nodes (14): StorefrontLayout(), AccountIcon(), AccountMenu(), PromoBanner(), ShopFrame(), CartIcon(), glassStyle(), NAV (+6 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (5): nextConfig, next, PROVINCES, POST(), settlePacks()

### Community 18 - "Community 18"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (18): dependencies, convex@^1.42.0, d3-geo@^3.1.2, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, react@19.2.4, react-dom@19.2.4 (+10 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (17): devDependencies, pngjs@^7.0.0, tsx@^4.22.4, @types/d3-geo@^3.1.1, @types/d3-scale@^4.0.9, @types/pngjs@^6.0.5, @types/qrcode@^1.5.6, @types/react-dom@^19 (+9 more)

### Community 21 - "Community 21"
Cohesion: 0.17
Nodes (15): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+7 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 23 - "Community 23"
Cohesion: 0.16
Nodes (12): Convex production qualified-anteater-360, Guest cart session, onebodytemple.co.za, Vercel project obt, add, clear, current, removeLine (+4 more)

### Community 24 - "Community 24"
Cohesion: 0.24
Nodes (8): GenderShopPage(), Props, ProductCard(), productImages(), FILTERS, ShopView(), WomensComingSoon(), getProductsByGender()

### Community 25 - "Community 25"
Cohesion: 0.24
Nodes (12): badgeForSection(), buildSectionHref(), COMMUNITY_SECTIONS, LOCKER_SECTIONS, MemberPassCard(), MOBILE_PRIMARY, RAIL_SECTIONS, railItemStyle() (+4 more)

### Community 26 - "Community 26"
Cohesion: 0.19
Nodes (11): bundlePieces(), DELIVERY_COPY, DeliveryMethod, FOUNDER_NOTE, FOUNDER_RATE, orderSummary, OrderSummaryInput, PACK_TIERS (+3 more)

### Community 27 - "Community 27"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 28 - "Community 28"
Cohesion: 0.20
Nodes (9): @tailwindcss/postcss@^4, @types/node@^20, @types/three@^0.184.1, name, private, version, @tailwindcss/postcss, @types/node (+1 more)

### Community 29 - "Community 29"
Cohesion: 0.40
Nodes (8): CreditRoom(), BagDrawer(), onKey(), BagCount(), closeBagDrawer(), useCartLines(), packTier(), pieceCount()

### Community 30 - "Community 30"
Cohesion: 0.42
Nodes (8): daysBack(), johannesburgDay(), johannesburgHour(), medianOf(), orderRevenueCents(), PROVINCES, sales, support

### Community 31 - "Community 31"
Cohesion: 0.31
Nodes (5): Chevron(), ProductGallery(), onKeyDown(), onPointerUp(), scrollTo()

### Community 32 - "Community 32"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 33 - "Community 33"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 34 - "Community 34"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 335 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 7`, `Community 8`, `Community 9`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 17`, `Community 19`, `Community 21`, `Community 23`, `Community 28`, `Community 30`, `Community 32`, `Community 33`?**
  _High betweenness centrality (0.278) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 17` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 14`, `Community 15`, `Community 16`, `Community 19`, `Community 24`, `Community 25`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05189873417721519 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 5` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 15`, `Community 16`, `Community 19`, `Community 25`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.058747160012982795 - nodes in this community are weakly interconnected._