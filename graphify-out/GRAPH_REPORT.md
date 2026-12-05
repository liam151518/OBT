# Graph Report - obt-apparel  (2026-12-05)

## Corpus Check
- 192 files · ~135,500 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .css 2, .mdc 1)

## Summary
- 1142 nodes · 2922 edges · 64 communities (51 shown, 13 thin omitted)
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
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 62

## God Nodes (most connected - your core abstractions)
1. `next` - 79 edges
2. `staffClient` - 61 edges
3. `formatCents()` - 56 edges
4. `react` - 55 edges
5. `convex` - 54 edges
6. `assertStaffOrMachine()` - 49 edges
7. `api` - 38 edges
8. `OverviewBoard()` - 33 edges
9. `getAllProducts()` - 28 edges
10. `formatShortDate()` - 28 edges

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

## Communities (64 total, 13 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (109): AffiliateCardActions(), AffiliateDetail(), saveRates(), dynamic, AffiliatesPage(), addAffiliate(), removeAffiliate(), toggleStatus() (+101 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (65): react, ACTIVE_STATUS, dynamic, PAID_STATUS, AccountPreviewHarness(), BASE_MS, AccountOrderTimeline(), AccountStatusBadge() (+57 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (50): otpauth@^9.6.0, otpauth, body, main(), post(), rawKey, sign(), stamp (+42 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (50): markPaid, recognisedCount, codePercent, CONSENT_IDS, counts, decidePayout, deleteAffiliate, deleteBanner (+42 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (18): main(), path_from_contour(), render_descriptor(), svg_doc(), trace_mask(), collect(), color_name(), emit() (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (34): devDependencies, pngjs@^7.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/d3-geo@^3.1.1, @types/d3-scale@^4.0.9, @types/d3-shape@^3.2.0 (+26 more)

### Community 6 - "Community 6"
Cohesion: 0.13
Nodes (10): api, components, internal, convex, next, dynamic, dynamic, dynamic (+2 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (26): accentFor(), COLOR_ACCENTS, CSV_PATH, CsvRow, __dirname, discoverDiskMockups(), DISK_FOLDER_ALIASES, DiskMockup (+18 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (15): @clerk/nextjs, SignInForm(), SignInPage(), SignUpForm(), SignUpPage(), Callback(), SSOCallbackPage(), display (+7 more)

### Community 9 - "Community 9"
Cohesion: 0.17
Nodes (21): AdminHome(), dynamic, DeskRefresh(), DeltaChip(), formatSparkPoint(), OverviewBoard(), OverviewCampaignRow, OverviewMetricCell (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (23): dependencies, @clerk/nextjs@^7.10.11, convex@^1.42.0, d3-geo@^3.1.2, d3-scale@^4.0.3, d3-shape@^3.2.1, next@16.2.9, qrcode@^1.5.4 (+15 more)

### Community 11 - "Community 11"
Cohesion: 0.16
Nodes (15): AccountLayout(), ACTIVE_STATUS, RECOGNISED, AuthLayout(), BuyingLayout(), StorefrontLayout(), AccountIcon(), AccountMenu() (+7 more)

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (18): ComingSoon(), ContactCard(), Field(), activeGenderFromPath(), GenderPill(), GenderPillProps, SEGMENTS, Glass() (+10 more)

### Community 13 - "Community 13"
Cohesion: 0.14
Nodes (19): LandingExperience(), planeScaleForViewport(), PolishedShader(), PolishedShaderProps, ShaderMaterialRef, ShaderPlane(), ShaderPlaneProps, WaveShaderMaterial (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.15
Nodes (16): InternalReview, ProductReviews(), ratingWord(), SquareStars(), Accordion(), GalleryTile, PRODUCT_COPY, ProductView() (+8 more)

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (19): seedDefaultStock, address, ALLOWED_TRANSITIONS, creditForUser, creditLedgerForUser, getByReferenceForUser, getForDesk, getMine (+11 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (19): addProductPhoto, applyShelfPrices, deleteProductPhoto, deleteVariant, generateUploadUrl, getBySlug, getForDesk, listForDesk (+11 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (16): list, action, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+8 more)

### Community 18 - "Community 18"
Cohesion: 0.19
Nodes (14): OBT storefront, ReceiptPage(), HomePage(), generateStaticParams(), ProductPage(), Props, Props, ShopPage() (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.18
Nodes (15): posthog-js@^1.456.5, posthog-js, CheckoutPage(), pay(), Field(), PROVINCES, ShippingIcon(), Suggestion (+7 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 21 - "Community 21"
Cohesion: 0.19
Nodes (12): GenderShopPage(), Props, ProductCard(), productImages(), FILTERS, ShopView(), WomensComingSoon(), BY_SLUG (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.23
Nodes (16): BagDrawer(), onKey(), CartLine, closeBagDrawer(), drawerListeners, emit(), emitDrawer(), EMPTY (+8 more)

### Community 23 - "Community 23"
Cohesion: 0.18
Nodes (16): orderedFunnel(), CacheEntry, ChannelRow, CountryRow, dayKeysBack(), memoryCache, normalizeReferrerSource(), PageRow (+8 more)

### Community 24 - "Community 24"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 25 - "Community 25"
Cohesion: 0.19
Nodes (15): AccountNav(), badgeForSection(), buildSectionHref(), COMMUNITY_SECTIONS, LOCKER_SECTIONS, MemberPassCard(), MOBILE_PRIMARY, PARTNER_SECTIONS (+7 more)

### Community 26 - "Community 26"
Cohesion: 0.21
Nodes (12): PartnerOnboarding(), Stepper(), Band(), Empty(), Figure(), PartnerRoom(), Pill(), Row() (+4 more)

### Community 27 - "Community 27"
Cohesion: 0.17
Nodes (12): NUMERIC_TO_ISO2, DonutSlice, DualAxisPoint, GeoCountryFeature, ProvinceSeries, RADAR_AXES, RevenueBandChart(), RevenueConversionLine() (+4 more)

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (11): metadata, Content(), PageHeader(), Pill(), PoliciesView(), PolicySectionView(), SectionPillRow(), useActiveSection() (+3 more)

### Community 29 - "Community 29"
Cohesion: 0.15
Nodes (14): BODYSUITS_ROWS, BOTTOMS_ROWS, BRAS_ROWS, COLUMNS, INTRO, labelForCategory(), NOTE, SIZE_ORDER (+6 more)

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (12): Convex production qualified-anteater-360, Guest cart session, onebodytemple.co.za, Vercel project obt, add, clear, current, removeLine (+4 more)

### Community 31 - "Community 31"
Cohesion: 0.19
Nodes (9): __dirname, DST_BASE, findSource(), main(), Pick, PICKS, ROOT, slug() (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.22
Nodes (12): buildEmptyModel(), buildOutOfOrderModel(), buildRichModel(), CALENDAR_182, DAYS_30, DesignPreviewPage(), isoDayOffset(), RICH_ORDERS (+4 more)

### Community 33 - "Community 33"
Cohesion: 0.29
Nodes (10): POST(), settlePacks(), bundlePieces(), DELIVERY_COPY, DeliveryMethod, orderSummary, OrderSummaryInput, packRate() (+2 more)

### Community 34 - "Community 34"
Cohesion: 0.27
Nodes (8): dynamic, ReturnPage(), ReturnEffects(), BuyingHeader(), STEPS, clearCart(), LABELS, orderStatusLabel()

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (10): BagCount(), CartIcon(), glassStyle(), NAV, SearchIcon(), SearchPanel(), SiteFooter(), SiteShell() (+2 more)

### Community 36 - "Community 36"
Cohesion: 0.18
Nodes (7): apply, clerk, clerkKey, convex, convexSecret, convexUrl, prod

### Community 37 - "Community 37"
Cohesion: 0.25
Nodes (8): buildDisplacementPNG(), dispBuf, displacementMagnitudes(), heightAt(), normalAt(), { png: dispPng, maxMag }, specBuf, specPng

### Community 39 - "Community 39"
Cohesion: 0.38
Nodes (9): GET(), GET(), POST(), write(), keepExpiry(), KeepState, readKeepOffer(), secret() (+1 more)

### Community 40 - "Community 40"
Cohesion: 0.20
Nodes (7): Bone, Ember, Ink, One Body Temple, OBT wordmark, OBT favicon, LINES

### Community 41 - "Community 41"
Cohesion: 0.42
Nodes (8): daysBack(), johannesburgDay(), johannesburgHour(), medianOf(), orderRevenueCents(), PROVINCES, sales, support

### Community 42 - "Community 42"
Cohesion: 0.28
Nodes (4): getOptionalUser(), requireUser(), Ctx, RECOGNISED

### Community 43 - "Community 43"
Cohesion: 0.36
Nodes (6): CartPage(), onRemove(), Milestone(), Row(), removeCartLine(), pieceCount()

### Community 44 - "Community 44"
Cohesion: 0.31
Nodes (5): Chevron(), ProductGallery(), onKeyDown(), onPointerUp(), scrollTo()

### Community 45 - "Community 45"
Cohesion: 0.32
Nodes (8): markOnboardingStep(), onboardingFor(), partnerPortalForUser, requestAffiliatePayout, saveAffiliateBankDetails, savePartnerOnboarding, signAffiliateAgreement, requirePartner()

### Community 46 - "Community 46"
Cohesion: 0.43
Nodes (6): ProductDetail(), Props, usableVariants(), generateId(), readSessionId(), useCartSessionId()

### Community 47 - "Community 47"
Cohesion: 0.29
Nodes (5): ActionCtx, DatabaseReader, DatabaseWriter, MutationCtx, QueryCtx

### Community 48 - "Community 48"
Cohesion: 0.29
Nodes (5): DeltaBadge, FunnelStep, normalizeOrderedSteps(), RECOGNISED_STATUSES, steepestDropOff()

### Community 49 - "Community 49"
Cohesion: 0.33
Nodes (4): DataModel, Doc, Id, TableNames

### Community 50 - "Community 50"
Cohesion: 0.47
Nodes (3): ContactPage(), metadata, ContactForm()

### Community 51 - "Community 51"
Cohesion: 0.50
Nodes (4): scripts, build, dev, start

## Knowledge Gaps
- **6 isolated node(s):** `graphify-mcp`, `Ink`, `Bone`, `Ember`, `OBT favicon` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 370 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Community 6` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 15`, `Community 16`, `Community 17`, `Community 18`, `Community 30`, `Community 33`, `Community 34`, `Community 35`, `Community 36`, `Community 41`, `Community 46`, `Community 47`, `Community 49`, `Community 50`?**
  _High betweenness centrality (0.285) - this node is a cross-community bridge._
- **What connects `graphify-mcp`, `Ink`, `Bone` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05177304964539007 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 6` to `Community 0`, `Community 1`, `Community 2`, `Community 5`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 18`, `Community 19`, `Community 21`, `Community 22`, `Community 25`, `Community 26`, `Community 33`, `Community 34`, `Community 35`, `Community 39`, `Community 43`, `Community 44`, `Community 46`, `Community 53`, `Community 55`, `Community 59`, `Community 60`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05935938877461064 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 1` to `Community 0`, `Community 2`, `Community 5`, `Community 6`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 19`, `Community 22`, `Community 25`, `Community 26`, `Community 27`, `Community 28`, `Community 34`, `Community 35`, `Community 43`, `Community 44`, `Community 46`, `Community 50`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05267778753292362 - nodes in this community are weakly interconnected._