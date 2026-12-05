/**
 * Self-check for Standard Webhooks signature verification.
 * Run: npx tsx scripts/check-webhook-signature.ts
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyStandardWebhook } from "../src/lib/webhook-signature";

const secret = "whsec_" + Buffer.from("obt-test-signing-key").toString("base64");
const rawKey = secret.replace(/^whsec_/, "");
const body = JSON.stringify({ type: "user.created", data: { id: "user_1" } });

function signed(overrides: { id?: string; timestamp?: string; signature?: string } = {}) {
  const id = overrides.id ?? "msg_1";
  const timestamp = overrides.timestamp ?? "1700000000";
  const digest = createHmac("sha256", Buffer.from(rawKey, "base64"))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new Request("https://onebodytemple.co.za/api/webhooks/clerk", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": overrides.signature ?? `v1,${digest}`,
    },
    body,
  });
}

assert.equal(verifyStandardWebhook(signed(), body, secret), true, "valid signature accepted");
assert.equal(
  verifyStandardWebhook(signed({ signature: "v1,AAAA" }), body, secret),
  false,
  "wrong signature rejected",
);
assert.equal(
  verifyStandardWebhook(signed(), `${body} `, secret),
  false,
  "tampered body rejected",
);
assert.equal(verifyStandardWebhook(signed(), body, undefined), false, "no secret fails closed");
assert.equal(
  verifyStandardWebhook(new Request("https://onebodytemple.co.za/x", { method: "POST", body }), body, secret),
  false,
  "missing svix headers rejected",
);
// Replay of a signature minted for a different message id: the digest is
// computed over `msg_1` but the header claims `msg_other`.
const swappedDigest = createHmac("sha256", Buffer.from(rawKey, "base64"))
  .update(`msg_1.1700000000.${body}`)
  .digest("base64");
assert.equal(
  verifyStandardWebhook(
    signed({ id: "msg_other", signature: `v1,${swappedDigest}` }),
    body,
    secret,
  ),
  false,
  "signature for another message id rejected",
);

console.log("webhook signature checks passed");
