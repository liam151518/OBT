import { orderedFunnel, type FunnelStep } from "@/lib/desk-metrics";

const TZ = "Africa/Johannesburg";
const CACHE_TTL_MS = 4 * 60 * 1000; // <5 min staleness guarantee

type CacheEntry<T> = { expiresAt: number; value: T };
const memoryCache = new Map<string, CacheEntry<unknown>>();

function readCache<T>(key: string): T | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return hit.value as T;
}

function writeCache<T>(key: string, value: T): T {
  memoryCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}

function dayKeysBack(days: number, now = Date.now()) {
  const keys: string[] = [];
  const DAY = 24 * 60 * 60 * 1000;
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(now - i * DAY)));
  }
  return keys;
}

function normalizeReferrerSource(raw: string): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || trimmed === "$direct" || trimmed === "direct") return "direct";
  try {
    const url = trimmed.startsWith("http") ? new URL(trimmed) : new URL(`https://${trimmed}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (
      !host ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.endsWith("onebodytemple.co.za") ||
      host.endsWith("obt-five.vercel.app")
    ) {
      return "direct";
    }
    if (host.includes("instagram")) return "instagram.com";
    if (host.includes("google")) return "google.com";
    if (host.includes("tiktok")) return "tiktok.com";
    if (host.includes("facebook") || host === "fb.com" || host === "l.facebook.com") return "facebook.com";
    if (host.includes("youtube") || host === "youtu.be") return "youtube.com";
    if (host === "t.co" || host.includes("twitter") || host.includes("x.com")) return "x.com";
    return host;
  } catch {
    const lower = trimmed.toLowerCase();
    if (lower.includes("localhost") || lower.includes("127.0.0.1")) return "direct";
    return lower.slice(0, 32) || "direct";
  }
}

export type ChannelRow = {
  source: string;
  people: number;
  sharePct: number;
  pageviews: number;
  productViews: number;
  cartAdds: number;
  orders: number;
};

export type RadarSeries = {
  source: string;
  people: number;
  axes: {
    pages: number;
    views: number;
    cart: number;
    orders: number;
    share: number;
  };
};

export type CountryRow = {
  code: string;
  name: string;
  visitors: number;
};

export type PageRow = {
  path: string;
  views: number;
  sharePct: number;
};

export type TrafficSnapshot = {
  available: boolean;
  notice?: string;
  visitors: number;
  previousVisitors: number | null;
  visitorsByDay: { day: string; visitors: number }[];
  funnel: FunnelStep[];
  channels: ChannelRow[];
  radar: RadarSeries[];
  countries: CountryRow[];
  pages: PageRow[];
};

export type ProductEngagement = {
  slug: string;
  views: number;
  dwellSeconds: number;
  cartAdds: number;
  cartRatePct: number;
  topColor: string | null;
  topPhotoIndex: number | null;
  avgScrollPct: number | null;
};

export type ProductInsightsSnapshot = {
  available: boolean;
  bySlug: Record<string, ProductEngagement>;
  interactionMix: {
    productViews: number;
    galleryMoves: number;
    variantPicks: number;
    packPicks: number;
    cartAdds: number;
  };
};

const HOST_FILTER = `
  properties.$host NOT IN ('localhost', '127.0.0.1', '0.0.0.0', '[::1]')
  AND toString(properties.$host) NOT LIKE '%.local'
`;

const SHOP_PATH_FILTER = `
  toString(properties.$pathname) NOT LIKE '/admin%'
  AND toString(properties.$pathname) NOT LIKE '/design-preview%'
  AND toString(properties.$pathname) NOT LIKE '/join%'
  AND toString(properties.$pathname) NOT LIKE '/sign-in%'
  AND toString(properties.$pathname) NOT LIKE '/sign-up%'
  AND toString(properties.$pathname) NOT LIKE '/sso-callback%'
  AND toString(properties.$pathname) NOT LIKE '/account%'
  AND toString(properties.$pathname) NOT LIKE '/affiliate%'
`;

async function runHogQL<T>(query: string): Promise<T[] | null> {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const host = process.env.POSTHOG_HOST ?? "https://eu.posthog.com";
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) return null;

  try {
    const response = await fetch(`${host}/api/projects/${project}/query/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { results?: T[] };
    return data.results ?? [];
  } catch {
    return null;
  }
}

export async function trafficSnapshot(days: 7 | 30 | 90 = 30): Promise<TrafficSnapshot> {
  const cacheKey = `traffic:${days}`;
  const cached = readCache<TrafficSnapshot>(cacheKey);
  if (cached) return cached;

  const dayKeys = dayKeysBack(days);
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;

  const emptyResult: TrafficSnapshot = {
    available: false,
    notice: "Analytics are not connected.",
    visitors: 0,
    previousVisitors: null,
    visitorsByDay: dayKeys.map((day) => ({ day, visitors: 0 })),
    funnel: [
      { key: "visited", label: "Visited", ordered: 0, raw: 0, previousOrdered: null },
      { key: "product", label: "Product", ordered: 0, raw: 0, previousOrdered: null },
      { key: "cart_add", label: "Cart add", ordered: 0, raw: 0, previousOrdered: null },
      { key: "cart_view", label: "Cart view", ordered: 0, raw: 0, previousOrdered: null },
      { key: "checkout", label: "Checkout", ordered: 0, raw: 0, previousOrdered: null },
      { key: "ordered", label: "Ordered", ordered: 0, raw: 0, previousOrdered: null },
      { key: "paid", label: "Paid", ordered: 0, raw: 0, previousOrdered: null },
    ],
    channels: [],
    radar: [],
    countries: [],
    pages: [],
  };

  if (!key || !project) return emptyResult;

  // 1) Daily visitors + previous window visitor total
  const dailyQuery = `
    SELECT
      toString(toDate(toTimeZone(timestamp, '${TZ}'))) AS day,
      count(DISTINCT person_id) AS people
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
      AND ${SHOP_PATH_FILTER}
    GROUP BY day
  `;

  const prevVisitorsQuery = `
    SELECT count(DISTINCT person_id)
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days * 2}
      AND toDate(toTimeZone(timestamp, '${TZ}')) < today() - ${days}
      AND ${HOST_FILTER}
      AND ${SHOP_PATH_FILTER}
  `;

  // 2) Per-person journey & landing referrer attribution (current + prior window)
  const personJourneyQuery = `
    SELECT
      toString(person_id) AS pid,
      argMinIf(
        toString(properties.$referrer),
        timestamp,
        event = '$pageview' AND ${SHOP_PATH_FILTER}
      ) AS landing_ref,
      countIf(event = '$pageview' AND ${SHOP_PATH_FILTER}) AS pageviews,
      countIf(event = 'product_viewed' OR (event = '$pageview' AND toString(properties.$pathname) LIKE '/product/%')) AS prod_views,
      countIf(event = 'add_to_cart') AS cart_adds,
      countIf(event = 'cart_viewed' OR (event = '$pageview' AND toString(properties.$pathname) = '/cart')) AS cart_views,
      countIf(event = 'checkout_started' OR (event = '$pageview' AND toString(properties.$pathname) = '/checkout')) AS checkouts,
      countIf(event = 'order_created') AS orders_created,
      countIf(event = 'order_paid' OR (event = '$pageview' AND toString(properties.$pathname) = '/checkout/return')) AS orders_paid
    FROM events
    WHERE toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
    GROUP BY pid
    LIMIT 10000
  `;

  const prevJourneyQuery = `
    SELECT
      toString(person_id) AS pid,
      countIf(event = '$pageview' AND ${SHOP_PATH_FILTER}) > 0 AS visited,
      countIf(event = 'product_viewed' OR (event = '$pageview' AND toString(properties.$pathname) LIKE '/product/%')) > 0 AS prod,
      countIf(event = 'add_to_cart') > 0 AS cart_add,
      countIf(event = 'cart_viewed' OR (event = '$pageview' AND toString(properties.$pathname) = '/cart')) > 0 AS cart_view,
      countIf(event = 'checkout_started' OR (event = '$pageview' AND toString(properties.$pathname) = '/checkout')) > 0 AS checkout,
      countIf(event = 'order_created') > 0 AS ordered,
      countIf(event = 'order_paid') > 0 AS paid
    FROM events
    WHERE toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days * 2}
      AND toDate(toTimeZone(timestamp, '${TZ}')) < today() - ${days}
      AND ${HOST_FILTER}
    GROUP BY pid
    LIMIT 10000
  `;

  // 3) Geo countries + Top shop pages
  const geoQuery = `
    SELECT
      toString(properties.$geoip_country_code) AS code,
      any(toString(properties.$geoip_country_name)) AS name,
      count(DISTINCT person_id) AS visitors
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
      AND ${SHOP_PATH_FILTER}
      AND toString(properties.$geoip_country_code) != ''
    GROUP BY code
    ORDER BY visitors DESC
    LIMIT 80
  `;

  const pagesQuery = `
    SELECT
      toString(properties.$pathname) AS path,
      count() AS views
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
      AND ${SHOP_PATH_FILTER}
      AND toString(properties.$pathname) != ''
    GROUP BY path
    ORDER BY views DESC
    LIMIT 12
  `;

  const [dailyRows, prevVisRows, journeyRows, prevJourneyRows, geoRows, pageRows] = await Promise.all([
    runHogQL<[string, number]>(dailyQuery),
    runHogQL<[number]>(prevVisitorsQuery),
    runHogQL<[string, string, number, number, number, number, number, number, number]>(personJourneyQuery),
    runHogQL<[string, number, number, number, number, number, number, number]>(prevJourneyQuery),
    runHogQL<[string, string, number]>(geoQuery),
    runHogQL<[string, number]>(pagesQuery),
  ]);

  if (!dailyRows || !journeyRows) return emptyResult;

  const dailyMap = new Map(dailyRows.map(([day, count]) => [day, Number(count) || 0]));
  const visitorsByDay = dayKeys.map((day) => ({ day, visitors: dailyMap.get(day) ?? 0 }));

  const stageSets = {
    visited: new Set<string>(),
    product: new Set<string>(),
    cart_add: new Set<string>(),
    cart_view: new Set<string>(),
    checkout: new Set<string>(),
    ordered: new Set<string>(),
    paid: new Set<string>(),
  };

  const prevStageSets = {
    visited: new Set<string>(),
    product: new Set<string>(),
    cart_add: new Set<string>(),
    cart_view: new Set<string>(),
    checkout: new Set<string>(),
    ordered: new Set<string>(),
    paid: new Set<string>(),
  };

  const hasPrev = Boolean(prevJourneyRows && prevJourneyRows.length > 0);
  if (prevJourneyRows) {
    for (const [pid, vis, prod, cAdd, cView, chk, ord, pd] of prevJourneyRows) {
      if (vis) prevStageSets.visited.add(pid);
      if (prod) prevStageSets.product.add(pid);
      if (cAdd) prevStageSets.cart_add.add(pid);
      if (cView) prevStageSets.cart_view.add(pid);
      if (chk) prevStageSets.checkout.add(pid);
      if (ord) prevStageSets.ordered.add(pid);
      if (pd) prevStageSets.paid.add(pid);
    }
  }

  const channelAgg = new Map<
    string,
    { people: number; pageviews: number; productViews: number; cartAdds: number; orders: number }
  >();

  for (const [pid, landingRef, pvs, prodV, cAdds, cViews, chks, ordC, ordP] of journeyRows) {
    const pvCount = Number(pvs) || 0;
    const prodCount = Number(prodV) || 0;
    const cartAddCount = Number(cAdds) || 0;
    const cartViewCount = Number(cViews) || 0;
    const checkoutCount = Number(chks) || 0;
    const orderCreatedCount = Number(ordC) || 0;
    const orderPaidCount = Number(ordP) || 0;

    if (pvCount > 0 || prodCount > 0 || cartAddCount > 0) {
      stageSets.visited.add(pid);
    }
    if (prodCount > 0) stageSets.product.add(pid);
    if (cartAddCount > 0) stageSets.cart_add.add(pid);
    if (cartViewCount > 0 || cartAddCount > 0 && checkoutCount > 0) stageSets.cart_view.add(pid);
    if (checkoutCount > 0) stageSets.checkout.add(pid);
    if (orderCreatedCount > 0 || orderPaidCount > 0) stageSets.ordered.add(pid);
    if (orderPaidCount > 0) stageSets.paid.add(pid);

    if (pvCount > 0 || prodCount > 0) {
      const src = normalizeReferrerSource(landingRef);
      const bucket = channelAgg.get(src) ?? {
        people: 0,
        pageviews: 0,
        productViews: 0,
        cartAdds: 0,
        orders: 0,
      };
      bucket.people += 1;
      bucket.pageviews += pvCount;
      bucket.productViews += prodCount;
      bucket.cartAdds += cartAddCount;
      bucket.orders += Math.max(orderCreatedCount, orderPaidCount);
      channelAgg.set(src, bucket);
    }
  }

  const funnel = orderedFunnel([
    { key: "visited", label: "Visited", people: stageSets.visited, previousPeople: hasPrev ? prevStageSets.visited : undefined },
    { key: "product", label: "Product", people: stageSets.product, previousPeople: hasPrev ? prevStageSets.product : undefined },
    { key: "cart_add", label: "Cart add", people: stageSets.cart_add, previousPeople: hasPrev ? prevStageSets.cart_add : undefined },
    { key: "cart_view", label: "Cart view", people: stageSets.cart_view, previousPeople: hasPrev ? prevStageSets.cart_view : undefined },
    { key: "checkout", label: "Checkout", people: stageSets.checkout, previousPeople: hasPrev ? prevStageSets.checkout : undefined },
    { key: "ordered", label: "Ordered", people: stageSets.ordered, previousPeople: hasPrev ? prevStageSets.ordered : undefined },
    { key: "paid", label: "Paid", people: stageSets.paid, previousPeople: hasPrev ? prevStageSets.paid : undefined },
  ]);

  const totalVisitors = stageSets.visited.size;
  const rawPrevVisitors = Number(prevVisRows?.[0]?.[0] ?? 0);
  const previousVisitors = rawPrevVisitors > 0 ? rawPrevVisitors : null;

  const sortedChannels = [...channelAgg.entries()]
    .sort((a, b) => b[1].people - a[1].people)
    .slice(0, 6);

  const channels: ChannelRow[] = sortedChannels.map(([source, row]) => ({
    source,
    people: row.people,
    sharePct: totalVisitors > 0 ? Math.round((row.people / totalVisitors) * 100) : 0,
    pageviews: row.pageviews,
    productViews: row.productViews,
    cartAdds: row.cartAdds,
    orders: row.orders,
  }));

  const topForRadar = channels.slice(0, 4);
  const maxPages = Math.max(...topForRadar.map((c) => c.pageviews), 1);
  const maxViews = Math.max(...topForRadar.map((c) => c.productViews), 1);
  const maxCart = Math.max(...topForRadar.map((c) => c.cartAdds), 1);
  const maxOrders = Math.max(...topForRadar.map((c) => c.orders), 1);
  const maxShare = Math.max(...topForRadar.map((c) => c.people), 1);

  const radar: RadarSeries[] = topForRadar.map((c) => ({
    source: c.source,
    people: c.people,
    axes: {
      pages: c.pageviews > 0 ? Math.round((c.pageviews / maxPages) * 100) : 0,
      views: c.productViews > 0 ? Math.round((c.productViews / maxViews) * 100) : 0,
      cart: c.cartAdds > 0 ? Math.round((c.cartAdds / maxCart) * 100) : 0,
      orders: c.orders > 0 ? Math.round((c.orders / maxOrders) * 100) : 0,
      share: c.people > 0 ? Math.round((c.people / maxShare) * 100) : 0,
    },
  }));

  const countries: CountryRow[] = (geoRows ?? []).map(([code, name, vis]) => ({
    code: String(code || "").toUpperCase(),
    name: String(name || code || "Unknown"),
    visitors: Number(vis) || 0,
  }));

  const rawPages = (pageRows ?? []).map(([path, views]) => ({
    path: String(path || "/"),
    views: Number(views) || 0,
  }));
  const totalPageViews = rawPages.reduce((sum, p) => sum + p.views, 0);
  const pages: PageRow[] = rawPages.slice(0, 8).map((p) => ({
    path: p.path,
    views: p.views,
    sharePct: totalPageViews > 0 ? Math.round((p.views / totalPageViews) * 100) : 0,
  }));

  const result: TrafficSnapshot = {
    available: true,
    visitors: totalVisitors,
    previousVisitors,
    visitorsByDay,
    funnel,
    channels,
    radar,
    countries,
    pages,
  };

  return writeCache(cacheKey, result);
}

export async function productInsights(days: 7 | 30 | 90 = 30): Promise<ProductInsightsSnapshot> {
  const cacheKey = `products:${days}`;
  const cached = readCache<ProductInsightsSnapshot>(cacheKey);
  if (cached) return cached;

  const empty: ProductInsightsSnapshot = {
    available: false,
    bySlug: {},
    interactionMix: {
      productViews: 0,
      galleryMoves: 0,
      variantPicks: 0,
      packPicks: 0,
      cartAdds: 0,
    },
  };

  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) return empty;

  const productQuery = `
    SELECT
      coalesce(
        nullIf(toString(properties.slug), ''),
        replaceRegexpOne(toString(properties.$pathname), '^/product/([^/?#]+).*$', '\\\\1')
      ) AS slug,
      countIf(event = 'product_viewed' OR (event = '$pageview' AND toString(properties.$pathname) LIKE '/product/%')) AS views,
      avgIf(toFloat(properties.dwellSeconds), event = 'product_engaged' AND toFloat(properties.dwellSeconds) > 0) AS avg_dwell,
      countIf(event = 'add_to_cart') AS cart_adds,
      topKIf(1)(toString(properties.color), (event = 'variant_selected' OR event = 'add_to_cart') AND toString(properties.color) != '') AS top_colors,
      avgIf(toFloat(properties.maxScrollPct), event = 'product_engaged' AND toFloat(properties.maxScrollPct) > 0) AS avg_scroll,
      topKIf(1)(toInt(properties.photoIndex), event = 'gallery_navigated') AS top_photos
    FROM events
    WHERE toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
      AND (
        event IN ('product_viewed', 'product_engaged', 'add_to_cart', 'variant_selected', 'pack_selected', 'gallery_navigated')
        OR (event = '$pageview' AND toString(properties.$pathname) LIKE '/product/%')
      )
    GROUP BY slug
    LIMIT 50
  `;

  const mixQuery = `
    SELECT
      countIf(event = 'product_viewed' OR (event = '$pageview' AND toString(properties.$pathname) LIKE '/product/%')) AS pviews,
      countIf(event = 'gallery_navigated') AS gmoves,
      countIf(event = 'variant_selected') AS vpicks,
      countIf(event = 'pack_selected') AS ppicks,
      countIf(event = 'add_to_cart') AS cadds
    FROM events
    WHERE toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND ${HOST_FILTER}
  `;

  const [rows, mixRows] = await Promise.all([
    runHogQL<[string, number, number | null, number, string[] | null, number | null, number[] | null]>(productQuery),
    runHogQL<[number, number, number, number, number]>(mixQuery),
  ]);

  if (!rows) return empty;

  const bySlug: Record<string, ProductEngagement> = {};
  for (const [rawSlug, views, dwell, cartAdds, topColors, avgScroll, topPhotos] of rows) {
    const slug = String(rawSlug ?? "").trim().toLowerCase();
    if (!slug || slug.startsWith("/")) continue;
    const vCount = Number(views) || 0;
    const cCount = Number(cartAdds) || 0;
    bySlug[slug] = {
      slug,
      views: vCount,
      dwellSeconds: dwell ? Math.round(Number(dwell)) : 0,
      cartAdds: cCount,
      cartRatePct: vCount > 0 ? Math.round((cCount / vCount) * 100) : 0,
      topColor: Array.isArray(topColors) && topColors[0] ? String(topColors[0]) : null,
      topPhotoIndex:
        Array.isArray(topPhotos) && typeof topPhotos[0] === "number" ? topPhotos[0] + 1 : null,
      avgScrollPct: avgScroll ? Math.round(Number(avgScroll)) : null,
    };
  }

  const mix = mixRows?.[0] ?? [0, 0, 0, 0, 0];
  const result: ProductInsightsSnapshot = {
    available: true,
    bySlug,
    interactionMix: {
      productViews: Number(mix[0]) || 0,
      galleryMoves: Number(mix[1]) || 0,
      variantPicks: Number(mix[2]) || 0,
      packPicks: Number(mix[3]) || 0,
      cartAdds: Number(mix[4]) || 0,
    },
  };

  return writeCache(cacheKey, result);
}
