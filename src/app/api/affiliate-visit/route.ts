import { fetchMutation } from "convex/nextjs";
import { NextResponse } from "next/server";
import { api } from "../../../../convex/_generated/api";

/**
 * Records a referred landing so the partner dashboard can count visits.
 * Public by design: a shopper is not signed in when they arrive on a
 * partner link. Only the code, path, and a session-scoped id are stored.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    path?: string;
    distinctId?: string;
  } | null;

  const code = body?.code?.trim().toUpperCase();
  const distinctId = body?.distinctId?.trim();
  if (!code || !distinctId) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await fetchMutation(api.desk.recordEvent, {
    name: "affiliate_visit",
    distinctId: distinctId.slice(0, 80),
    path: body?.path?.slice(0, 200),
    referrer: request.headers.get("referer")?.slice(0, 300) ?? undefined,
    host: request.headers.get("host") ?? undefined,
    affiliateCode: code,
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
