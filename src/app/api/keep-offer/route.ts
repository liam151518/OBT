import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { keepExpiry, readKeepOffer, signKeepOffer, type KeepState } from "@/lib/keep-offer";

function write(state: KeepState) {
  const response = NextResponse.json({ state, active: state === "active" });
  response.cookies.set("obt_keep_offer", signKeepOffer(state, keepExpiry()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 2,
  });
  return response;
}

export async function GET() {
  const jar = await cookies();
  const state = readKeepOffer(jar.get("obt_keep_offer")?.value);
  return NextResponse.json({ state, active: state === "active" });
}

export async function POST(request: Request) {
  const body = (await request.json()) as { action?: "offer" | "clear" | "spent" };
  const jar = await cookies();
  const current = readKeepOffer(jar.get("obt_keep_offer")?.value);
  if (body.action === "clear") return write("none");
  if (body.action === "spent") return write("spent");
  if (current === "none") return write("active");
  return NextResponse.json({ state: current, active: current === "active" });
}
