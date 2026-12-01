import { NextResponse } from "next/server";

const PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Mpumalanga",
  "Limpopo",
  "North West",
  "Northern Cape",
];

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (q.trim().length < 3) return NextResponse.json([]);
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=za&limit=5&q=${encodeURIComponent(q)}`,
    { headers: { "User-Agent": "OneBodyTemple/1.0 (hello@obtapparel.com)" } },
  );
  if (!response.ok) return NextResponse.json([]);
  const rows = (await response.json()) as Array<{ display_name: string; address?: Record<string, string> }>;
  return NextResponse.json(
    rows.map((row) => {
      const address = row.address ?? {};
      const province = PROVINCES.find((item) => (address.state ?? "").includes(item)) ?? address.state ?? "";
      return {
        label: row.display_name,
        line: [address.house_number, address.road].filter(Boolean).join(" ") || row.display_name.split(",")[0],
        city: address.city || address.town || address.suburb || "",
        province,
        postalCode: address.postcode ?? "",
      };
    }),
  );
}
