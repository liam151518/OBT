import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { readKeepOffer } from "@/lib/keep-offer";

export async function GET() {
  const { userId } = await auth();
  const jar = await cookies();
  const keepOfferActive = readKeepOffer(jar.get("obt_keep_offer")?.value) === "active";
  const stitchTestMode =
    !process.env.STITCH_CLIENT_ID ||
    !process.env.STITCH_CLIENT_SECRET ||
    process.env.STITCH_TEST_MODE === "true";

  if (!userId) {
    return NextResponse.json({
      keepOfferActive,
      creditCents: 0,
      profile: null,
      lastOrder: null,
      stitchTestMode,
    });
  }
  try {
    const [creditCents, profile, lastOrder] = await Promise.all([
      fetchQuery(api.checkout.creditForUser, { userId }),
      fetchQuery(api.desk.profile, { userId }),
      fetchQuery(api.checkout.lastOrderForUser, { userId }),
    ]);
    return NextResponse.json({
      keepOfferActive,
      creditCents,
      profile,
      lastOrder,
      stitchTestMode,
    });
  } catch {
    return NextResponse.json({
      keepOfferActive,
      creditCents: 0,
      profile: null,
      lastOrder: null,
      stitchTestMode,
    });
  }
}
