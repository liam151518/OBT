import { fetchQuery } from "convex/nextjs";
import { NextResponse } from "next/server";
import { api } from "../../../../convex/_generated/api";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!code) return NextResponse.json({ percent: 0 });
  try {
    const match = await fetchQuery(api.desk.codePercent, { code });
    if (!match) return NextResponse.json({ percent: 0 });
    return NextResponse.json({ percent: match.percent, kind: match.kind });
  } catch {
    return NextResponse.json({ percent: 0 });
  }
}
