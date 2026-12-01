const TZ = "Africa/Johannesburg";

export type TrafficSnapshot = {
  available: boolean;
  notice?: string;
  channels: { source: string; people: number }[];
  pages: { path: string; views: number }[];
};

export async function trafficSnapshot(): Promise<TrafficSnapshot> {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const host = process.env.POSTHOG_HOST ?? "https://us.posthog.com";
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) {
    return { available: false, notice: "Analytics are not connected.", channels: [], pages: [] };
  }
  const query = `
    SELECT
      if(properties.$referrer = '' OR properties.$referrer = '$direct', 'direct', toString(properties.$referrer)) AS source,
      count(DISTINCT person_id) AS people
    FROM events
    WHERE event = '$pageview'
      AND toDate(toTimeZone(timestamp, '${TZ}')) >= today() - 30
      AND properties.$host NOT IN ('localhost', '127.0.0.1', '0.0.0.0', '[::1]')
      AND properties.$pathname NOT LIKE '/admin%'
      AND properties.$pathname NOT IN ('/design-preview', '/account', '/sign-in', '/sign-up', '/affiliate')
    GROUP BY source
    ORDER BY people DESC
    LIMIT 8
  `;
  const response = await fetch(`${host}/api/projects/${project}/query/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
    cache: "no-store",
  });
  if (!response.ok) return { available: false, notice: "Analytics are not connected.", channels: [], pages: [] };
  const data = (await response.json()) as { results?: [string, number][] };
  return {
    available: true,
    channels: (data.results ?? []).map(([source, people]) => ({ source, people })),
    pages: [],
  };
}
