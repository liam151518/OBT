/**
 * Proves the live endpoint accepts a request signed with the real Clerk
 * signing secret, and still rejects a tampered one.
 *
 *   CLERK_WEBHOOK_SIGNING_SECRET=whsec_... npx tsx scripts/check-clerk-webhook-live.ts
 *
 * The payload is a `user.updated` for a synthetic Clerk id that no real
 * account uses, so it creates at most one disposable customer row. Delete
 * it afterwards with the printed id.
 */
import { createHmac } from "node:crypto";

const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
const base = process.env.OBT_URL ?? "https://onebodytemple.co.za";

if (!secret) {
  console.error("Set CLERK_WEBHOOK_SIGNING_SECRET first.");
  process.exit(1);
}

const rawKey = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
const id = `msg_${Date.now()}`;
const timestamp = String(Math.floor(Date.now() / 1000));
const stamp = Date.now();

const body = JSON.stringify({
  object: "event",
  type: "user.updated",
  data: {
    id: `user_webhook_selftest_${stamp}`,
    first_name: "Webhook",
    last_name: "Self Test",
    primary_email_address_id: "idn_selftest",
    email_addresses: [
      { id: "idn_selftest", email_address: `webhook-selftest-${stamp}@example.invalid` },
    ],
    created_at: Math.floor(stamp / 1000),
  },
});

function sign(payload: string) {
  return createHmac("sha256", rawKey).update(`${id}.${timestamp}.${payload}`).digest("base64");
}

async function post(payload: string, signature: string) {
  const response = await fetch(`${base}/api/webhooks/clerk`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${signature}`,
    },
    body: payload,
  });
  return { status: response.status, text: await response.text() };
}

async function main() {
  const good = await post(body, sign(body));
  console.log(`valid signature   -> HTTP ${good.status} ${good.text.trim()}`);

  const tampered = await post(`${body} `, sign(body));
  console.log(`tampered body     -> HTTP ${tampered.status} ${tampered.text.trim()}`);

  const badMac = await post(body, "AAAA");
  console.log(`forged signature  -> HTTP ${badMac.status} ${badMac.text.trim()}`);

  if (good.status !== 200) {
    console.error("\nFAIL: the live endpoint did not accept a correctly signed request.");
    process.exit(1);
  }
  if (tampered.status !== 400 || badMac.status !== 400) {
    console.error("\nFAIL: a forged request was not rejected.");
    process.exit(1);
  }
  console.log("\nLive webhook accepts the real secret and rejects forgeries.");
  console.log(`Disposable customer userId: user_webhook_selftest_${stamp}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
