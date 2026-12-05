# Graph Report - obt-apparel  (2026-12-05)

## Corpus Check
- 187 files · ~124,235 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 1090 nodes · 2806 edges · 45 communities (37 shown, 8 thin omitted)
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
- Community 43

## God Nodes (most connected - your core abstractions)
1. `next` - 76 edges
2. `formatCents()` - 57 edges
3. `staffClient` - 56 edges
4. `convex` - 53 edges
5. `react` - 53 edges
6. `assertStaffOrMachine()` - 45 edges
7. `api` - 37 edges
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
- `OBT storefront` --references--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Guest cart session` --references--> `onAdd()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (45 total, 8 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (110): api, components, internal, convex, AffiliateCardActions(), AffiliatesPage(), addAffiliate(), removeAffiliate() (+102 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (80): POST(), settlePacks(), CartPage(), onRemove(), Milestone(), Row(), CheckoutPage(), pay() (+72 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (69): AdminHome(), dynamic, buildEmptyModel(), buildOutOfOrderModel(), buildRichModel(), CALENDAR_182, DAYS_30, DesignPreviewPage() (+61 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (54): react, AccountHome(), ACTIVE_STATUS, dynamic, PAID_STATUS, AccountPreviewHarness(), BASE_MS, AccountOrderTimeline() (+46 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (47): markPaid, recognisedCount, codePercent, counts, decidePayout, deleteAffiliate, deleteBanner, deleteBroadcast (+39 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (35): otpauth@^9.6.0, otpauth, fresh, rearmed, AdminLayout(), dynamic, loadMfa(), verifyMfa() (+27 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (26): @clerk/nextjs, AccountLayout(), ACTIVE_STATUS, RECOGNISED, AuthLayout(), SignInForm(), SignInPage(), SignUpForm() (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (29): metadata, ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS (+21 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (24): body, main(), post(), rawKey, sign(), stamp, timestamp, body (+16 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (34): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/d3-geo@^3.1.1, @types/d3-scale@^4.0.9, @types/d3-shape@^3.2.0 (+26 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (20): list, submit, action, httpAction, internalAction, internalQuery, mutation, query (+12 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (26): accentFor(), COLOR_ACCENTS, CSV_PATH, CsvRow, __dirname, discoverDiskMockups(), DISK_FOLDER_ALIASES, DiskMockup (+18 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (25): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-geo@^3.1.2, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, qrcode@^1.5.4 (+17 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (21): ProductDetail(), Props, usableVariants(), ProductVariant, BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS (+13 more)

### Community 15 - "Community 15"
Cohesion: 0.18
Nodes (16): dynamic, ReceiptPage(), HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props (+8 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (19): LandingExperience(), planeScaleForViewport(), PolishedShader(), PolishedShaderProps, ShaderMaterialRef, ShaderPlane(), ShaderPlaneProps, WaveShaderMaterial (+11 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (20): seedDefaultStock, address, ALLOWED_TRANSITIONS, creditForUser, creditLedgerForUser, getByReferenceForUser, getForDesk, getMine (+12 more)

### Community 18 - "Community 18"
Cohesion: 0.14
Nodes (19): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+11 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 20 - "Community 20"
Cohesion: 0.21
Nodes (11): InternalReview, ProductReviews(), ratingWord(), SquareStars(), Accordion(), GalleryTile, PRODUCT_COPY, ProductView() (+3 more)

### Community 21 - "Community 21"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 22 - "Community 22"
Cohesion: 0.23
Nodes (9): Props, ShopPage(), PILLARS, ProductCard(), productImages(), FILTERS, ShopView(), WomensComingSoon() (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.14
Nodes (3): nextConfig, next, PROVINCES

### Community 24 - "Community 24"
Cohesion: 0.19
Nodes (9): __dirname, DST_BASE, findSource(), main(), Pick, PICKS, ROOT, slug() (+1 more)

### Community 25 - "Community 25"
Cohesion: 0.24
Nodes (8): display, metadata, RootLayout(), sans, viewport, ConvexClientProvider(), PostHogIdentity(), captureLandingCampaign()

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (7): apply, clerk, clerkKey, convex, convexSecret, convexUrl, prod

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (8): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng

### Community 28 - "Community 28"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 29 - "Community 29"
Cohesion: 0.24
Nodes (9): Convex production qualified-anteater-360, Guest cart session, add, clear, current, removeLine, removeLineHelper(), sessionIdArg (+1 more)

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
Cohesion: 0.47
Nodes (3): ContactPage(), metadata, ContactForm()

### Community 35 - "Community 35"
Cohesion: 0.40
Nodes (3): onebodytemple.co.za, OBT storefront, Vercel project obt

### Community 36 - "Community 36"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 357 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 6`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 13`, `Community 14`, `Community 15`, `Community 17`, `Community 18`, `Community 22`, `Community 25`, `Community 26`, `Community 29`, `Community 30`, `Community 32`, `Community 33`, `Community 34`?**
  _High betweenness centrality (0.270) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.054983467170524325 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 23` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 8`, `Community 9`, `Community 10`, `Community 13`, `Community 14`, `Community 15`, `Community 16`, `Community 20`, `Community 22`, `Community 25`, `Community 31`?**
  _High betweenness centrality (0.167) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05197368421052632 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 3` to `Community 0`, `Community 1`, `Community 2`, `Community 34`, `Community 5`, `Community 6`, `Community 8`, `Community 10`, `Community 13`, `Community 14`, `Community 16`, `Community 20`, `Community 22`, `Community 25`, `Community 31`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05290490100616683 - nodes in this community are weakly interconnected._