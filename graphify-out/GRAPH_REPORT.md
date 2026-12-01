# Graph Report - obt-apparel  (2026-12-01)

## Corpus Check
- 138 files · ~64,124 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 698 nodes · 1363 edges · 46 communities (29 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.82)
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
- Community 43
- Community 44

## God Nodes (most connected - your core abstractions)
1. `next` - 49 edges
2. `convex` - 42 edges
3. `requireStaff()` - 32 edges
4. `react` - 27 edges
5. `api` - 26 edges
6. `assertStaffOrMachine()` - 26 edges
7. `formatCents()` - 19 edges
8. `@clerk/nextjs` - 16 edges
9. `compilerOptions` - 16 edges
10. `compilerOptions` - 13 edges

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

## Communities (46 total, 17 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (43): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng (+35 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (38): GET(), POST(), GET(), POST(), write(), CartPage(), onRemove(), PACKS (+30 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (31): @clerk/nextjs, react, links, SignInForm(), SignInPage(), SignUpForm(), SignUpPage(), display (+23 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (25): OBT storefront, HomePage(), generateStaticParams(), ProductPage(), Props, GenderShopPage(), Props, Props (+17 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (31): metadata, ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS (+23 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (28): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, Guest cart session, add (+20 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (17): nextConfig, next, AffiliatesPage(), dynamic, BannersPage(), dynamic, dynamic, OrderDetail() (+9 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (22): clear, current, removeLine, removeLineHelper(), sessionIdArg, updateQuantity, list, action (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (22): calendar, DesignPreviewPage(), model(), ordered, provinces, richDays, DeskRail(), Group (+14 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (25): codePercent, counts, deleteBanner, getCustomer, getTicket, listAffiliates, listBanners, listBroadcasts (+17 more)

### Community 11 - "Community 11"
Cohesion: 0.14
Nodes (13): api, components, internal, convex, dynamic, PROVINCES, dynamic, PrintSlip() (+5 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (24): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/node@^20, @types/pngjs@^6.0.5, @types/react@^19 (+16 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (16): AccountHome(), AdminLayout(), dynamic, hash(), loadMfa(), Meta, verifyMfa(), MfaForm() (+8 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.20
Nodes (11): dynamic, ReceiptPage(), CustomerDetail(), dynamic, CustomersPage(), dynamic, dynamic, OrdersPage() (+3 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (15): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, otpauth@^9.6.0, qrcode@^1.5.4 (+7 more)

### Community 18 - "Community 18"
Cohesion: 0.15
Nodes (14): BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS, INTRO, labelForCategory(), NOTE, SIZE_ORDER (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.17
Nodes (12): @react-three/drei@^10.7.7, @react-three/fiber@^9.6.1, three@^0.184.0, @react-three/drei, @react-three/fiber, three, planeScaleForViewport(), PolishedShaderProps (+4 more)

### Community 20 - "Community 20"
Cohesion: 0.17
Nodes (11): address, creditForUser, getForDesk, getMine, listForDesk, listForUser, markPaid, NEXT (+3 more)

### Community 21 - "Community 21"
Cohesion: 0.28
Nodes (4): getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 22 - "Community 22"
Cohesion: 0.43
Nodes (7): daysBack(), johannesburgDay(), sales, support, recognisedCount, listCustomers, isRecognised()

### Community 23 - "Community 23"
Cohesion: 0.32
Nodes (7): applyShelfPrices, getBySlug, listForDesk, listRange, PRICES, publicProduct(), upsertProduct

### Community 24 - "Community 24"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 25 - "Community 25"
Cohesion: 0.43
Nodes (5): AdminHome(), dynamic, PROVINCES, DeskRefresh(), deltaPill()

### Community 26 - "Community 26"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 27 - "Community 27"
Cohesion: 0.40
Nodes (4): Convex production qualified-anteater-360, onebodytemple.co.za, Vercel project obt, submit

### Community 29 - "Community 29"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 266 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 11` to `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 12`, `Community 16`, `Community 17`, `Community 20`, `Community 22`, `Community 23`, `Community 24`, `Community 25`, `Community 26`?**
  _High betweenness centrality (0.265) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0596078431372549 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 7` to `Community 32`, `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 9`, `Community 11`, `Community 12`, `Community 13`, `Community 16`, `Community 17`, `Community 25`?**
  _High betweenness centrality (0.204) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08897959183673469 - nodes in this community are weakly interconnected._
- **Why does `pngjs` connect `Community 12` to `Community 0`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.058673469387755105 - nodes in this community are weakly interconnected._