import { fetchMutation, fetchQuery } from "convex/nextjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { getAllProducts } from "@/data/products";
import { readKeepOffer } from "@/lib/keep-offer";
import { orderSummary, type DeliveryMethod, type SummaryLine } from "@/lib/order-summary";

function settlePacks(
  lines: SummaryLine[],
  live: Array<{
    slug: string;
    name: string;
    category?: string;
    price: number;
    salePrice?: number;
    onSale: boolean;
    packEligible: boolean;
    variants: Array<{ name: string }>;
  }> | null,
) {
  const local = getAllProducts();
  return lines.map((line) => {
    const product = local.find((item) => item.slug === line.slug);
    const row = live?.find((item) => item.slug === line.slug);
    const packEligible = row ? row.packEligible : Boolean(product?.packEligible);

    // Enforce live server shelf price & unit cost so browser cannot invent prices
    const liveMajorPrice =
      row && row.price > 0
        ? row.onSale && row.salePrice && row.salePrice > 0
          ? row.salePrice
          : row.price
        : (product?.price ?? line.unitShelfCents / 100);
    const unitShelfCents = Math.round(liveMajorPrice * 100);
    const unitCostCents = product ? Math.round(product.cost * 100) : line.unitCostCents;

    const names = (
      row?.variants.map((item) => item.name) ??
      product?.variants.map((item) => item.colorName) ??
      []
    ).filter(Boolean);
    const sent = line.founderColors ?? [];
    const socks = product?.category === "Socks" || row?.category === "Socks";
    const founder =
      Boolean(line.founderPack) &&
      packEligible &&
      !socks &&
      names.length > 1 &&
      sent.length === names.length &&
      names.every((name) => sent.includes(name));

    if (!founder) {
      const packSize =
        packEligible && (line.packSize === 1 || line.packSize === 3 || line.packSize === 5)
          ? line.packSize
          : 1;
      return {
        ...line,
        name: row?.name || product?.name || line.name,
        unitShelfCents,
        unitCostCents,
        packEligible,
        founderPack: false,
        founderColors: undefined,
        packSize,
      };
    }

    return {
      ...line,
      name: row?.name || product?.name || line.name,
      unitShelfCents,
      unitCostCents,
      packEligible: true,
      founderPack: true,
      founderColors: names,
      packSize: names.length,
    };
  });
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    lines: SummaryLine[];
    method: DeliveryMethod;
    address: { name: string; phone: string; line: string; city: string; province: string; postalCode: string };
    email?: string;
    userId?: string;
    code?: string;
    campaign?: Record<string, string>;
  };

  if (!body.lines || body.lines.length === 0) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
  }

  const jar = await cookies();
  const keepOfferActive = readKeepOffer(jar.get("obt_keep_offer")?.value) === "active";
  const code = body.code ? await fetchQuery(api.desk.codePercent, { code: body.code }).catch(() => null) : null;
  const creditCents = body.userId
    ? await fetchQuery(api.checkout.creditForUser, { userId: body.userId }).catch(() => 0)
    : 0;
  const live = await fetchQuery(api.catalog.listRange, {}).catch(() => null);

  const summary = orderSummary({
    lines: settlePacks(body.lines, live),
    deliveryMethod: body.method,
    codePercent: code?.percent ?? 0,
    codeKind: code?.kind ?? null,
    keepOfferActive,
    creditCents,
  });

  const reference = `OBT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  try {
  await fetchMutation(api.checkout.place, {
    userId: body.userId,
    email: body.email || "guest@onebodytemple.co.za",
    name: body.address.name,
    phone: body.address.phone,
    address: {
      line: body.address.line,
      city: body.address.city,
      province: body.address.province,
      postalCode: body.address.postalCode,
    },
    reference,
    goodsCents: summary.goodsCents - summary.discountCents,
    shelfGoodsCents: summary.shelfGoodsCents,
    packSavingsCents: summary.packSavingsCents,
    discountCents: summary.discountCents,
    discountKind: summary.discountKind ?? undefined,
    creditSpentCents: summary.creditSpentCents,
    earnedCreditCents: summary.earnedCreditCents,
    deliveryMethod: body.method,
    shippingCents: summary.shippingCents,
    totalCents: summary.totalCents,
    affiliateId: code?.kind === "affiliate" ? code.affiliateId : undefined,
    affiliateCode:
      code?.kind === "affiliate" || code?.kind === "broadcast"
        ? body.code?.trim().toUpperCase()
        : undefined,
    campaign: body.campaign,
    lines: summary.lines.map((line) => ({
      slug: line.slug,
      name: line.name,
      color: line.color,
      size: line.size,
      qty: line.qty,
      packSize: line.packSize,
      founderPack: line.founderPack,
      founderColors: line.founderColors,
      unitPrice: line.unitShelfCents,
      unitCost: line.unitCostCents,
      lineTotalCents: line.lineTotalCents,
      image: line.image,
    })),
  });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "That piece is sold out";
    const clean = message.replace(/^Uncaught Error:\s*/, "");
    return NextResponse.json({ error: clean }, { status: 409 });
  }

  const clientId = process.env.STITCH_CLIENT_ID;
  const secret = process.env.STITCH_CLIENT_SECRET;
  if (!clientId || !secret || process.env.STITCH_TEST_MODE === "true") {
    const response = NextResponse.json({
      url: `/checkout/return?status=complete&externalReference=${reference}&id=test`,
      test: true,
      reference,
    });
    if (summary.discountKind === "keep_offer") {
      response.cookies.set("obt_keep_offer", "", { httpOnly: true, path: "/", maxAge: 0 });
    }
    return response;
  }

  const tokenResponse = await fetch("https://secure.stitch.money/connect/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: secret,
      scope: "client_paymentrequest",
      audience: "https://secure.stitch.money/connect/token",
    }),
  });
  const token = (await tokenResponse.json()) as { access_token?: string };
  const graphql = await fetch("https://api.stitch.money/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token.access_token}` },
    body: JSON.stringify({
      query: `mutation Create($amount: MoneyInput!, $externalReference: String!) {
        clientPaymentInitiationRequestCreate(input: {
          amount: $amount
          payerReference: $externalReference
          beneficiaryReference: $externalReference
          externalReference: $externalReference
        }) { paymentInitiationRequest { id url } }
      }`,
      variables: {
        amount: { quantity: (summary.totalCents / 100).toFixed(2), currency: "ZAR" },
        externalReference: reference,
      },
    }),
  });
  const created = (await graphql.json()) as {
    data?: { clientPaymentInitiationRequestCreate?: { paymentInitiationRequest?: { url?: string } } };
  };
  const url = created.data?.clientPaymentInitiationRequestCreate?.paymentInitiationRequest?.url;
  return NextResponse.json({
    url: url ?? `/checkout/return?status=failed&externalReference=${reference}`,
    reference,
  });
}
