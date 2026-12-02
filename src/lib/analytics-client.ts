"use client";

import posthog from "posthog-js";

const CAMPAIGN_KEY = "obt.campaign.v1";

export type CapturedCampaign = {
  source: string;
  medium: string;
  campaign: string;
  content: string;
  referrer: string;
  path: string;
};

function isLocalhost() {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" || h === "[::1]" || h.endsWith(".local");
}

export function captureLandingCampaign() {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const refCode = url.searchParams.get("ref") || url.searchParams.get("code");
    if (refCode && !window.sessionStorage.getItem("obt.promo")) {
      fetch(`/api/codes?code=${encodeURIComponent(refCode)}`)
        .then((r) => r.json())
        .then((data: { percent?: number; kind?: string }) => {
          if (data.percent && data.percent > 0) {
            window.sessionStorage.setItem(
              "obt.promo",
              JSON.stringify({ code: refCode.toUpperCase(), percent: data.percent, kind: data.kind ?? null }),
            );
          }
        })
        .catch(() => null);
    }

    const existing = window.sessionStorage.getItem(CAMPAIGN_KEY);
    const utmSource = url.searchParams.get("utm_source") || "";
    if (existing && !utmSource) return;

    const ref = document.referrer || "";
    let inferredSource = utmSource;
    if (!inferredSource && ref) {
      try {
        const refHost = new URL(ref).hostname.replace(/^www\./, "").toLowerCase();
        if (!refHost.includes("onebodytemple.co.za") && refHost !== "localhost") {
          inferredSource = refHost;
        }
      } catch {
        inferredSource = "";
      }
    }

    const payload: CapturedCampaign = {
      source: inferredSource || (refCode ? "affiliate" : "direct"),
      medium: url.searchParams.get("utm_medium") || (refCode ? refCode.toUpperCase() : "none"),
      campaign: url.searchParams.get("utm_campaign") || "",
      content: url.searchParams.get("utm_content") || "",
      referrer: ref,
      path: url.pathname,
    };
    window.sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage restrictions
  }
}

export function readCapturedCampaign(): CapturedCampaign | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.sessionStorage.getItem(CAMPAIGN_KEY);
    if (!raw) return undefined;
    return JSON.parse(raw) as CapturedCampaign;
  } catch {
    return undefined;
  }
}

export function trackShopEvent(event: string, properties?: Record<string, unknown>) {
  if (isLocalhost()) return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // ignore
  }
}
