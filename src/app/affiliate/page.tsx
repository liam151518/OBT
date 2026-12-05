import { redirect } from "next/navigation";

/**
 * The partner portal now lives inside the member account at
 * /account?section=partner. This route only forwards old links and
 * bookmarks so a partner never lands on a separate sign-in wall.
 */
export default function AffiliateRedirect() {
  redirect("/account?section=partner");
}
