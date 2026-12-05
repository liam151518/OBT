/**
 * One-time backfill: every Clerk user becomes a `customers` row so the
 * admin Customers page lists people who signed up but never ordered.
 *
 *   npx tsx scripts/backfill-customers.ts --prod
 *   npx tsx scripts/backfill-customers.ts --prod --apply
 *
 * Without `--apply` it only prints what would change.
 *
 * Clerk's live secret key is on Vercel Production, not in a local env file,
 * so pass it in when you run this:
 *
 *   CLERK_SECRET_KEY=sk_live_... npx tsx scripts/backfill-customers.ts --prod --apply
 */
import { createClerkClient } from "@clerk/backend";
import { ConvexHttpClient } from "convex/browser";
import { readFileSync } from "node:fs";
import { api } from "../convex/_generated/api";

const apply = process.argv.includes("--apply");
const prod = process.argv.includes("--prod");
const envFile = prod ? ".env.production.local" : ".env.local";

function env(name: string) {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  try {
    const line = readFileSync(envFile, "utf8")
      .split("\n")
      .find((row) => row.startsWith(`${name}=`));
    return line?.slice(name.length + 1).trim();
  } catch {
    return undefined;
  }
}

const clerkKey = env("CLERK_SECRET_KEY");
const convexUrl = env("NEXT_PUBLIC_CONVEX_URL");
const convexSecret = env("CONVEX_SERVER_SECRET");

if (!clerkKey || !convexUrl || !convexSecret) {
  console.error(`Missing CLERK_SECRET_KEY, NEXT_PUBLIC_CONVEX_URL, or CONVEX_SERVER_SECRET in ${envFile}`);
  console.error("Pass the Clerk key in the environment: CLERK_SECRET_KEY=sk_live_... npx tsx scripts/backfill-customers.ts --prod --apply");
  process.exit(1);
}

// Reading production Clerk users with a development key would import test
// accounts as real customers, so refuse that pairing outright.
if (prod && clerkKey.startsWith("sk_test_")) {
  console.error("Refusing to run: --prod with a sk_test_ Clerk key would import development accounts as real customers.");
  process.exit(1);
}
if (!prod && clerkKey.startsWith("sk_live_")) {
  console.error("Refusing to run: a sk_live_ Clerk key without --prod would write live accounts into the development Convex deployment.");
  process.exit(1);
}

// `process.exit` is typed as `never` but narrowing does not cross into `main`,
// so bind the validated values before the closure.
const clerk = createClerkClient({ secretKey: clerkKey });
const convex = new ConvexHttpClient(convexUrl);
const secret = convexSecret;
const target = convexUrl;

async function main() {
  const existing = await convex.query(api.desk.listCustomers, { secret });
  const known = new Set(existing.map((row) => row.customer.userId));
  console.log(`${existing.length} customer rows already in ${target}`);

  let scanned = 0;
  let missing = 0;
  let written = 0;
  let offset = 0;
  const limit = 200;

  for (;;) {
    const page = await clerk.users.getUserList({ limit, offset, orderBy: "-created_at" });
    if (page.data.length === 0) break;

    for (const user of page.data) {
      scanned += 1;
      if (known.has(user.id)) continue;

      const email =
        user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress ??
        user.emailAddresses[0]?.emailAddress;
      if (!email) {
        console.log(`  skip ${user.id} — no email address`);
        continue;
      }

      missing += 1;
      const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
      console.log(`  ${apply ? "write" : "would write"} ${email}${name ? ` (${name})` : ""}`);

      if (apply) {
        await convex.mutation(api.desk.upsertFromClerk, {
          secret,
          userId: user.id,
          email: email.trim().toLowerCase(),
          name,
          createdAt: user.createdAt,
        });
        written += 1;
      }
    }

    if (page.data.length < limit) break;
    offset += limit;
  }

  console.log(
    `\nScanned ${scanned} Clerk users · ${missing} missing from customers · ${written} written` +
      (apply ? "" : "  (dry run — pass --apply to write)"),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
