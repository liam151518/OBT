import { fetchMutation } from "convex/nextjs";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { verifyStandardWebhook } from "@/lib/webhook-signature";

type ClerkUser = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  primary_email_address_id: string | null;
  email_addresses: Array<{ id: string; email_address: string }>;
  created_at: number;
};

function primaryEmail(user: ClerkUser) {
  const match = user.email_addresses.find((item) => item.id === user.primary_email_address_id);
  return (match ?? user.email_addresses[0])?.email_address?.trim().toLowerCase() ?? "";
}

/** Clerk sends Unix seconds; Convex stores milliseconds. */
function toMillis(value: number) {
  return value > 0 && value < 1e12 ? value * 1000 : value;
}

export async function POST(request: Request) {
  const body = await request.text();
  if (!verifyStandardWebhook(request, body, process.env.CLERK_WEBHOOK_SIGNING_SECRET)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(body) as { type?: string; data?: ClerkUser };
  if (event.type !== "user.created" && event.type !== "user.updated") {
    return NextResponse.json({ ok: true, skipped: event.type ?? "unknown" });
  }

  const user = event.data;
  const email = user ? primaryEmail(user) : "";
  if (!user?.id || !email) {
    // No usable email, so there is no customer row worth creating.
    return NextResponse.json({ ok: true, skipped: "no email" });
  }

  await fetchMutation(api.desk.upsertFromClerk, {
    secret: process.env.CONVEX_SERVER_SECRET ?? "",
    userId: user.id,
    email,
    name: [user.first_name, user.last_name].filter(Boolean).join(" ").trim(),
    createdAt: toMillis(user.created_at),
  });

  return NextResponse.json({ ok: true });
}
