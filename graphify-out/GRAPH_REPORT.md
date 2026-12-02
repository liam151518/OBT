# Graph Report - obt-apparel  (2026-12-02)

## Corpus Check
- 167 files · ~106,918 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 968 nodes · 2412 edges · 50 communities (34 shown, 16 thin omitted)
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
- Community 48

## God Nodes (most connected - your core abstractions)
1. `next` - 67 edges
2. `staffClient` - 55 edges
3. `convex` - 50 edges
4. `formatCents()` - 49 edges
5. `react` - 47 edges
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
- `OBT storefront` --references--> `ProductView()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx
- `Guest cart session` --references--> `onAdd()`  [EXTRACTED]
  CONTEXT.md → src/components/site/product-view.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **OBT brand system** — brand_md_one_body_temple, brand_md_vision, brand_md_mission, brand_md_anchor, brand_md_wordmark [EXTRACTED 1.00]

## Communities (50 total, 16 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (113): api, components, internal, convex, dynamic, FALLBACK_THUMBS, ReceiptPage(), AffiliateCardActions() (+105 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (69): AdminHome(), dynamic, buildEmptyModel(), buildOutOfOrderModel(), buildRichModel(), CALENDAR_182, DAYS_30, DesignPreviewPage() (+61 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (39): nextConfig, next, AccountLayout(), AdminLayout(), dynamic, loadMfa(), verifyMfa(), MfaForm() (+31 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (46): metadata, ComingSoon(), ContactCard(), Field(), GenderPill(), Glass(), GlassPill(), GlassShape (+38 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (31): posthog-js@^1.456.5, @clerk/nextjs, posthog-js, NewMessageForm(), PieceReview(), ProfileFormClient(), PROVINCES, ReviewComposer() (+23 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (26): HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props, Props, ShopPage() (+18 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (36): codePercent, counts, decidePayout, deleteAffiliate, deleteBanner, deleteBroadcast, generateProofUploadUrl, getTicket (+28 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (25): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, onebodytemple.co.za, OBT storefront (+17 more)

### Community 10 - "Community 10"
Cohesion: 0.14
Nodes (18): InternalReview, ProductReviews(), ratingWord(), SquareStars(), Accordion(), CompanionQuickAdd(), GalleryTile, PRODUCT_COPY (+10 more)

### Community 11 - "Community 11"
Cohesion: 0.14
Nodes (19): LandingExperience(), planeScaleForViewport(), PolishedShader(), PolishedShaderProps, ShaderMaterialRef, ShaderPlane(), ShaderPlaneProps, WaveShaderMaterial (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (20): address, ALLOWED_TRANSITIONS, creditForUser, getByReferenceForUser, getForDesk, getMine, lastOrderForUser, listForDesk (+12 more)

### Community 13 - "Community 13"
Cohesion: 0.21
Nodes (19): BagDrawer(), onKey(), onAdd(), addCartLine(), CartLine, closeBagDrawer(), drawerListeners, emit() (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (16): list, action, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+8 more)

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (19): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, qrcode@^1.5.4, react@19.2.4 (+11 more)

### Community 16 - "Community 16"
Cohesion: 0.18
Nodes (12): CartPage(), onRemove(), Milestone(), Row(), dynamic, ReturnPage(), ReturnEffects(), BuyingHeader() (+4 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (17): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @types/d3-geo@^3.1.1, @types/d3-shape@^3.2.0, @types/node@^20, @types/react@^19, @types/react-dom@^19 (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.17
Nodes (15): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+7 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (12): CheckoutPage(), pay(), Field(), PROVINCES, ShippingIcon(), Suggestion, CapturedCampaign, isLocalhost() (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.21
Nodes (6): react, Chevron(), ProductGallery(), onKeyDown(), onPointerUp(), scrollTo()

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (10): Convex production qualified-anteater-360, Guest cart session, add, clear, current, removeLine, removeLineHelper(), sessionIdArg (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.27
Nodes (4): getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 25 - "Community 25"
Cohesion: 0.20
Nodes (9): d3-geo@^3.1.2, @react-three/drei@^10.7.7, @types/qrcode@^1.5.6, name, private, version, d3-geo, @react-three/drei (+1 more)

### Community 26 - "Community 26"
Cohesion: 0.42
Nodes (8): daysBack(), johannesburgDay(), johannesburgHour(), medianOf(), orderRevenueCents(), PROVINCES, sales, support

### Community 27 - "Community 27"
Cohesion: 0.32
Nodes (7): POST(), settlePacks(), bundlePieces(), DeliveryMethod, orderSummary, shippingCents(), SummaryLine

### Community 28 - "Community 28"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 29 - "Community 29"
Cohesion: 0.48
Nodes (6): sectionFromPath(), SectionIcon(), SECTIONS, ShellInner(), tactile(), pieceCount()

### Community 30 - "Community 30"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 31 - "Community 31"
Cohesion: 0.47
Nodes (3): ContactPage(), metadata, ContactForm()

### Community 32 - "Community 32"
Cohesion: 0.40
Nodes (5): Loyalty, loyaltyMeta(), LoyaltyTone, loyaltyWord(), QUIET_AFTER_DAYS

### Community 33 - "Community 33"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 312 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 7`, `Community 8`, `Community 9`, `Community 12`, `Community 14`, `Community 15`, `Community 16`, `Community 19`, `Community 23`, `Community 24`, `Community 25`, `Community 26`, `Community 27`, `Community 28`, `Community 30`, `Community 31`?**
  _High betweenness centrality (0.259) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0530672708260718 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 2` to `Community 0`, `Community 1`, `Community 3`, `Community 4`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 13`, `Community 15`, `Community 16`, `Community 21`, `Community 22`, `Community 25`, `Community 27`, `Community 29`?**
  _High betweenness centrality (0.177) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05290490100616683 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 22` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 13`, `Community 15`, `Community 16`, `Community 21`, `Community 25`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05673076923076923 - nodes in this community are weakly interconnected._