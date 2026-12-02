# Graph Report - obt-apparel  (2026-12-02)

## Corpus Check
- 146 files · ~67,916 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 737 nodes · 1506 edges · 42 communities (30 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.83)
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
- Community 39
- Community 40

## God Nodes (most connected - your core abstractions)
1. `next` - 57 edges
2. `convex` - 44 edges
3. `requireStaff()` - 32 edges
4. `react` - 31 edges
5. `api` - 28 edges
6. `assertStaffOrMachine()` - 26 edges
7. `formatCents()` - 26 edges
8. `CartPage()` - 17 edges
9. `ProductView()` - 17 edges
10. `@clerk/nextjs` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Convex production qualified-anteater-360` --references--> `submit`  [INFERRED]
  CONTEXT.md → convex/contact.ts
- `No invented prices` --rationale_for--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Anchor line` --references--> `LINES`  [INFERRED]
  Brand.md → src/components/site/site-shell.tsx
- `OBT storefront` --references--> `SiteShell()`  [EXTRACTED]
  CONTEXT.md → src/components/site/site-shell.tsx
- `Guest cart session` --references--> `add`  [EXTRACTED]
  CONTEXT.md → convex/cart.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (42 total, 12 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (52): react, SignInForm(), SignInPage(), SignUpForm(), SignUpPage(), ContactPage(), metadata, ComingSoon() (+44 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (54): Guest cart session, add, POST(), CartPage(), onRemove(), Milestone(), Row(), CheckoutPage() (+46 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (51): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, qrcode@^1.5.4 (+43 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (32): OBT storefront, HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props, Props (+24 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (24): AdminHome(), dynamic, PROVINCES, calendar, DesignPreviewPage(), model(), ordered, provinces (+16 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (12): api, components, internal, nextConfig, convex, next, dynamic, dynamic (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (22): clear, current, removeLine, removeLineHelper(), sessionIdArg, updateQuantity, list, action (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (20): hash(), loadMfa(), Meta, verifyMfa(), MfaForm(), submit(), dynamic, MfaPage() (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (25): codePercent, counts, deleteBanner, getCustomer, getTicket, listAffiliates, listBanners, listBroadcasts (+17 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (13): AffiliatesPage(), BannersPage(), dynamic, PrintSlip(), dynamic, PayoutsPage(), ProductEditorPage(), ProductsDeskPage() (+5 more)

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (12): CustomerDetail(), dynamic, CustomersPage(), dynamic, dynamic, OrderDetail(), dynamic, OrdersPage() (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 14 - "Community 14"
Cohesion: 0.20
Nodes (12): @clerk/nextjs, AdminLayout(), dynamic, DeskRail(), Group, subscribe(), DeskShell(), groups (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.19
Nodes (8): dynamic, ReceiptPage(), AccountHome(), dynamic, PROVINCES, CopyCode(), LABELS, orderStatusLabel()

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (11): metadata, Content(), PageHeader(), Pill(), PoliciesView(), PolicySectionView(), SectionPillRow(), useActiveSection() (+3 more)

### Community 18 - "Community 18"
Cohesion: 0.15
Nodes (14): BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS, INTRO, labelForCategory(), NOTE, SIZE_ORDER (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.33
Nodes (7): AffiliateLayout(), AuthLayout(), StorefrontLayout(), AccountIcon(), AccountMenu(), PromoBanner(), ShopFrame()

### Community 20 - "Community 20"
Cohesion: 0.17
Nodes (11): address, creditForUser, getForDesk, getMine, listForDesk, listForUser, markPaid, NEXT (+3 more)

### Community 21 - "Community 21"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 22 - "Community 22"
Cohesion: 0.28
Nodes (4): getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 23 - "Community 23"
Cohesion: 0.28
Nodes (6): display, metadata, RootLayout(), sans, viewport, ConvexClientProvider()

### Community 24 - "Community 24"
Cohesion: 0.43
Nodes (7): daysBack(), johannesburgDay(), sales, support, recognisedCount, listCustomers, isRecognised()

### Community 25 - "Community 25"
Cohesion: 0.32
Nodes (7): applyShelfPrices, getBySlug, listForDesk, listRange, PRICES, publicProduct(), upsertProduct

### Community 26 - "Community 26"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 27 - "Community 27"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 28 - "Community 28"
Cohesion: 0.53
Nodes (4): AccountLayout(), AccountNav(), links, Nav()

### Community 29 - "Community 29"
Cohesion: 0.40
Nodes (4): Convex production qualified-anteater-360, onebodytemple.co.za, Vercel project obt, submit

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 269 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 7` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 14`, `Community 16`, `Community 19`, `Community 20`, `Community 23`, `Community 24`, `Community 25`, `Community 26`, `Community 27`, `Community 28`?**
  _High betweenness centrality (0.255) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05046948356807512 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 7` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 9`, `Community 11`, `Community 12`, `Community 14`, `Community 16`, `Community 19`, `Community 23`, `Community 28`, `Community 31`?**
  _High betweenness centrality (0.224) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07146087743102668 - nodes in this community are weakly interconnected._
- **Why does `pngjs` connect `Community 2` to `Community 3`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05279034690799397 - nodes in this community are weakly interconnected._