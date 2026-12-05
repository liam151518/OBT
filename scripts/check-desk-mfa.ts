/**
 * Self-check for the Desk MFA sliding window. Run: npx tsx scripts/check-desk-mfa.ts
 */
import assert from "node:assert/strict";
import { DESK_MFA_WINDOW_MS, signDeskMfa, verifyDeskMfa } from "../src/lib/desk-mfa-token";

const user = "user_abc";
const session = "sess_123";
const now = 1_700_000_000_000;

const fresh = signDeskMfa(user, session, now);
assert.equal(verifyDeskMfa(fresh, user, session, now), true, "fresh cookie verifies");
assert.equal(
  verifyDeskMfa(fresh, user, session, now + DESK_MFA_WINDOW_MS - 1),
  true,
  "still valid just inside the window",
);
assert.equal(
  verifyDeskMfa(fresh, user, session, now + DESK_MFA_WINDOW_MS),
  false,
  "expired exactly at the window",
);
assert.equal(
  verifyDeskMfa(fresh, user, session, now + DESK_MFA_WINDOW_MS + 60_000),
  false,
  "expired past the window",
);

// Sliding: re-arming from inside the window buys a full new window.
const rearmed = signDeskMfa(user, session, now + DESK_MFA_WINDOW_MS - 1);
assert.equal(
  verifyDeskMfa(rearmed, user, session, now + 2 * DESK_MFA_WINDOW_MS - 2),
  true,
  "re-armed cookie extends the window",
);

// Tampering and cross-session reuse.
assert.equal(verifyDeskMfa(fresh, user, "sess_other", now), false, "other session rejected");
assert.equal(verifyDeskMfa(fresh, "user_other", session, now), false, "other user rejected");
assert.equal(verifyDeskMfa(now + ".deadbeef", user, session, now), false, "bad mac rejected");
assert.equal(verifyDeskMfa("not-a-token", user, session, now), false, "malformed rejected");
assert.equal(verifyDeskMfa(undefined, user, session, now), false, "missing cookie rejected");
assert.equal(verifyDeskMfa(fresh, user, null, now), false, "no session rejected");

// Clock skew: a cookie stamped in the future is not trusted.
assert.equal(
  verifyDeskMfa(signDeskMfa(user, session, now + 10 * 60_000), user, session, now),
  false,
  "far-future stamp rejected",
);

// The pre-upgrade cookie format (bare hex, no timestamp) must not pass.
assert.equal(verifyDeskMfa("a".repeat(64), user, session, now), false, "legacy format rejected");

console.log("desk-mfa window checks passed");
