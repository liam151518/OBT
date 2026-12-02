# Graph Report - obt-apparel  (2026-12-02)

## Corpus Check
- 150 files · ~69,420 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 754 nodes · 1558 edges · 46 communities (35 shown, 11 thin omitted)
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
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 44

## God Nodes (most connected - your core abstractions)
1. `next` - 58 edges
2. `convex` - 44 edges
3. `react` - 33 edges
4. `requireStaff()` - 32 edges
5. `api` - 28 edges
6. `assertStaffOrMachine()` - 26 edges
7. `formatCents()` - 26 edges
8. `@clerk/nextjs` - 19 edges
9. `CartPage()` - 17 edges
10. `ProductView()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Convex production qualified-anteater-360` --references--> `submit`  [INFERRED]
  CONTEXT.md → convex/contact.ts
- `No invented prices` --rationale_for--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Guest cart session` --references--> `onAdd()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Anchor line` --references--> `LINES`  [INFERRED]
  Brand.md → src/components/site/site-shell.tsx
- `OBT storefront` --references--> `SiteShell()`  [EXTRACTED]
  CONTEXT.md → src/components/site/site-shell.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (46 total, 11 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (49): metadata, ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS (+41 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (44): react, POST(), settlePacks(), CartPage(), onRemove(), Milestone(), Row(), CheckoutPage() (+36 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (34): OBT storefront, HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props, Props (+26 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (13): api, components, internal, nextConfig, convex, next, dynamic, dynamic (+5 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (25): AdminHome(), dynamic, PROVINCES, calendar, DesignPreviewPage(), model(), ordered, provinces (+17 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (24): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, AffiliateLayout(), AuthLayout() (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (26): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/node@^20, @types/pngjs@^6.0.5, @types/qrcode@^1.5.6 (+18 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (25): codePercent, counts, deleteBanner, getCustomer, getTicket, listAffiliates, listBanners, listBroadcasts (+17 more)

### Community 10 - "Community 10"
Cohesion: 0.16
Nodes (15): @clerk/nextjs, AdminLayout(), dynamic, Meta, DeskRail(), Group, subscribe(), DeskShell() (+7 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (16): list, action, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+8 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (12): AffiliatesPage(), BannersPage(), OrderDetail(), dynamic, PayoutsPage(), ProductEditorPage(), ReviewsPage(), TicketPage() (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (9): dynamic, ReceiptPage(), AccountHome(), dynamic, PROVINCES, CopyCode(), FounderCertificate(), LABELS (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.19
Nodes (14): LandingExperience(), PolishedShader(), buildLayout(), DEFAULT_PRODUCT_ITEMS, mulberry32(), Product, ProductScatter(), ProductScatterProps (+6 more)

### Community 16 - "Community 16"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (14): address, creditForUser, getForDesk, getMine, listForDesk, listForUser, markPaid, NEXT (+6 more)

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (15): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, qrcode@^1.5.4 (+7 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (12): Convex production qualified-anteater-360, Guest cart session, onebodytemple.co.za, Vercel project obt, add, clear, current, removeLine (+4 more)

### Community 20 - "Community 20"
Cohesion: 0.19
Nodes (9): posthog-js@^1.456.5, posthog-js, display, metadata, RootLayout(), sans, viewport, ConvexClientProvider() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.17
Nodes (12): @react-three/drei@^10.7.7, @react-three/fiber@^9.6.1, three@^0.184.0, @react-three/drei, @react-three/fiber, three, planeScaleForViewport(), PolishedShaderProps (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.26
Nodes (9): CustomerDetail(), dynamic, CustomersPage(), dynamic, dynamic, OrdersPage(), formatCents(), Loyalty (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.27
Nodes (6): SignInForm(), SignInPage(), SignUpForm(), SignUpPage(), GoogleAuthButton(), GoogleMark()

### Community 24 - "Community 24"
Cohesion: 0.38
Nodes (9): GET(), GET(), POST(), write(), keepExpiry(), KeepState, readKeepOffer(), secret() (+1 more)

### Community 25 - "Community 25"
Cohesion: 0.27
Nodes (4): getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 26 - "Community 26"
Cohesion: 0.36
Nodes (7): hash(), loadMfa(), verifyMfa(), MfaForm(), submit(), dynamic, MfaPage()

### Community 27 - "Community 27"
Cohesion: 0.28
Nodes (4): dynamic, ProductsDeskPage(), formatMajor(), rand

### Community 28 - "Community 28"
Cohesion: 0.32
Nodes (7): applyShelfPrices, getBySlug, listForDesk, listRange, PRICES, publicProduct(), upsertProduct

### Community 29 - "Community 29"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 30 - "Community 30"
Cohesion: 0.48
Nodes (5): AccountLayout(), AccountNav(), links, Nav(), isAdmin()

### Community 31 - "Community 31"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 32 - "Community 32"
Cohesion: 0.47
Nodes (3): ContactPage(), metadata, ContactForm()

### Community 33 - "Community 33"
Cohesion: 0.80
Nodes (4): daysBack(), johannesburgDay(), sales, support

### Community 34 - "Community 34"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 268 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 5` to `Community 0`, `Community 1`, `Community 2`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 14`, `Community 17`, `Community 18`, `Community 19`, `Community 20`, `Community 22`, `Community 25`, `Community 27`, `Community 28`, `Community 29`, `Community 30`, `Community 31`, `Community 32`, `Community 33`?**
  _High betweenness centrality (0.254) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05628415300546448 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 5` to `Community 0`, `Community 1`, `Community 2`, `Community 6`, `Community 7`, `Community 8`, `Community 10`, `Community 12`, `Community 14`, `Community 15`, `Community 18`, `Community 20`, `Community 22`, `Community 23`, `Community 24`, `Community 27`, `Community 30`, `Community 35`, `Community 37`?**
  _High betweenness centrality (0.227) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `pngjs` connect `Community 8` to `Community 3`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08974358974358974 - nodes in this community are weakly interconnected._