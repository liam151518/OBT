# Graph Report - obt-apparel  (2026-12-02)

## Corpus Check
- 165 files · ~103,555 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 954 nodes · 2369 edges · 40 communities (32 shown, 8 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.83)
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
- Community 38

## God Nodes (most connected - your core abstractions)
1. `next` - 65 edges
2. `staffClient` - 55 edges
3. `convex` - 50 edges
4. `formatCents()` - 49 edges
5. `react` - 45 edges
6. `assertStaffOrMachine()` - 42 edges
7. `api` - 34 edges
8. `OverviewBoard()` - 33 edges
9. `StatusPill()` - 31 edges
10. `Card()` - 31 edges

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

## Communities (40 total, 8 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (113): api, components, internal, dynamic, FALLBACK_THUMBS, ReceiptPage(), AffiliateCardActions(), AffiliatesPage() (+105 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (74): react, CartPage(), onRemove(), Milestone(), Row(), CheckoutPage(), pay(), Field() (+66 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (59): AdminHome(), dynamic, DeskRefresh(), CATALOG_THUMB_LOOKUP, DeltaChip(), formatSparkPoint(), OverviewBoard(), OverviewCampaignRow (+51 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (38): AccountLayout(), AdminLayout(), dynamic, loadMfa(), verifyMfa(), MfaForm(), submit(), dynamic (+30 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (29): posthog-js@^1.456.5, @clerk/nextjs, posthog-js, NewMessageForm(), ProfileFormClient(), PROVINCES, ReviewComposer(), AccountHome() (+21 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (47): getForDesk, listForDesk, markPaid, recognisedCount, setStatus, codePercent, counts, decidePayout (+39 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (28): metadata, ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS (+20 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (34): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/d3-geo@^3.1.1, @types/d3-scale@^4.0.9, @types/d3-shape@^3.2.0 (+26 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (24): address, ALLOWED_TRANSITIONS, creditForUser, getByReferenceForUser, getMine, lastOrderForUser, listForUser, place (+16 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (21): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-geo@^3.1.2, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0 (+13 more)

### Community 12 - "Community 12"
Cohesion: 0.21
Nodes (14): HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props, Props, ShopPage() (+6 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (13): DataModel, Doc, Id, TableNames, ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx (+5 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (5): nextConfig, next, PROVINCES, POST(), settlePacks()

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 16 - "Community 16"
Cohesion: 0.19
Nodes (14): LandingExperience(), PolishedShader(), buildLayout(), DEFAULT_PRODUCT_ITEMS, mulberry32(), Product, ProductScatter(), ProductScatterProps (+6 more)

### Community 17 - "Community 17"
Cohesion: 0.17
Nodes (15): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+7 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 19 - "Community 19"
Cohesion: 0.23
Nodes (9): OBT storefront, PILLARS, ProductCard(), productImages(), Accordion(), ProductView(), PublishedReviewItem, TeeStack() (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.15
Nodes (14): BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS, INTRO, labelForCategory(), NOTE, SIZE_ORDER (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.18
Nodes (11): Convex production qualified-anteater-360, Guest cart session, onebodytemple.co.za, Vercel project obt, add, clear, current, removeLine (+3 more)

### Community 22 - "Community 22"
Cohesion: 0.23
Nodes (6): list, submit, getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 23 - "Community 23"
Cohesion: 0.17
Nodes (12): @react-three/drei@^10.7.7, @react-three/fiber@^9.6.1, three@^0.184.0, @react-three/drei, @react-three/fiber, three, planeScaleForViewport(), PolishedShaderProps (+4 more)

### Community 24 - "Community 24"
Cohesion: 0.36
Nodes (9): GET(), GET(), POST(), write(), keepExpiry(), KeepState, readKeepOffer(), secret() (+1 more)

### Community 25 - "Community 25"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 26 - "Community 26"
Cohesion: 0.42
Nodes (8): daysBack(), johannesburgDay(), johannesburgHour(), medianOf(), orderRevenueCents(), PROVINCES, sales, support

### Community 27 - "Community 27"
Cohesion: 0.36
Nodes (7): ProductDetail(), Props, usableVariants(), ProductVariant, generateId(), readSessionId(), useCartSessionId()

### Community 28 - "Community 28"
Cohesion: 0.31
Nodes (5): Chevron(), ProductGallery(), onKeyDown(), onPointerUp(), scrollTo()

### Community 29 - "Community 29"
Cohesion: 0.47
Nodes (3): FILTERS, ShopView(), WomensComingSoon()

### Community 30 - "Community 30"
Cohesion: 0.40
Nodes (5): Loyalty, loyaltyMeta(), LoyaltyTone, loyaltyWord(), QUIET_AFTER_DAYS

### Community 31 - "Community 31"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 310 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 13` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 14`, `Community 17`, `Community 21`, `Community 22`, `Community 24`, `Community 26`, `Community 27`, `Community 29`?**
  _High betweenness centrality (0.262) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05297539149888143 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 14` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 8`, `Community 9`, `Community 11`, `Community 12`, `Community 16`, `Community 19`, `Community 24`, `Community 27`, `Community 28`, `Community 29`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05307017543859649 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 1` to `Community 0`, `Community 2`, `Community 4`, `Community 5`, `Community 8`, `Community 9`, `Community 11`, `Community 13`, `Community 16`, `Community 19`, `Community 23`, `Community 27`, `Community 28`, `Community 29`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._