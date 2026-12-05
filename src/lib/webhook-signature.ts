/**
 * Standard Webhooks (Svix) signature check. Clerk and Stitch both sign
 * with `svix-id`, `svix-timestamp`, and `svix-signature`.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Fails closed: with no configured secret every request is rejected, so a
 * missing env var can never leave a webhook endpoint open.
 */
export function verifyStandardWebhook(
  request: Request,
  body: string,
  secret: string | undefined,
) {
  if (!secret) return false;
  const id = request.headers.get("svix-id") ?? "";
  const timestamp = request.headers.get("svix-timestamp") ?? "";
  const signature = request.headers.get("svix-signature") ?? "";
  if (!id || !timestamp || !signature) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const digest = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");

  return signature
    .split(" ")
    .map((part) => part.split(",")[1] ?? part)
    .some((value) => {
      const a = Buffer.from(value);
      const b = Buffer.from(digest);
      return a.length === b.length && timingSafeEqual(a, b);
    });
}
