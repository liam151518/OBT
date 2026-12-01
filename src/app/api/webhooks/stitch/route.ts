import { createHmac, timingSafeEqual } from "node:crypto";
import { fetchMutation } from "convex/nextjs";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";

export async function POST(request: Request) {
  const body = await request.text();
  const secret = process.env.STITCH_WEBHOOK_SECRET;
  if (secret) {
    const id = request.headers.get("svix-id") ?? "";
    const timestamp = request.headers.get("svix-timestamp") ?? "";
    const signature = request.headers.get("svix-signature") ?? "";
    const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
    const digest = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
    const given = signature.split(" ").map((part) => part.split(",")[1] ?? part);
    const ok = given.some((value) => {
      const a = Buffer.from(value);
      const b = Buffer.from(digest);
      return a.length === b.length && timingSafeEqual(a, b);
    });
    if (!ok) return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }
  const payload = JSON.parse(body) as { type?: string; data?: { externalReference?: string; amount?: { quantity?: string } } };
  if (payload.type === "PaymentInitiationRequestCompleted" && payload.data?.externalReference) {
    const cents = Math.round(Number(payload.data.amount?.quantity ?? 0) * 100);
    await fetchMutation(api.checkout.markPaid, {
      reference: payload.data.externalReference,
      paymentId: payload.data.externalReference,
      totalCents: cents,
    });
  }
  return NextResponse.json({ ok: true });
}
