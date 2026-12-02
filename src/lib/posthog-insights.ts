const TZ = "Africa/Johannesburg";

export type TrafficSnapshot = {
  available: boolean;
  notice?: string;
  visitors: number;
  channels: { source: string; people: number }[];
  pages: { path: string; views: number }[];
};

export async function trafficSnapshot(days: 7 | 30 | 90 = 30): Promise<TrafficSnapshot> {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const host = process.env.POSTHOG_HOST ?? "https://eu.posthog.com";
  const project = process.env.POSTHOG_PROJECT_ID;
  const empty = { available: false, notice: "Analytics are not connected.", visitors: 0, channels: [], pages: [] };
  if (!key || !project) return empty;
  const query = `
    SELECT count(DISTINCT distinct_id) AS people
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - ${days}
      AND properties.$host NOT IN ('localhost', '127.0.0.1', '0.0.0.0', '[::1]')
      AND properties.$pathname NOT LIKE '/admin%'
      AND properties.$pathname NOT IN ('/design-preview', '/account', '/sign-in', '/sign-up', '/affiliate')
  `;
  const response = await fetch(`${host}/api/projects/${project}/query/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
    cache: "no-store",
  });
  if (!response.ok) return empty;
  const data = (await response.json()) as { results?: [number][] };
  return {
    available: true,
    visitors: data.results?.[0]?.[0] ?? 0,
    channels: [],
    pages: [],
  };
}
