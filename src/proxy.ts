import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  DESK_MFA_WINDOW_MS,
  signDeskMfa,
  verifyDeskMfa,
} from "@/lib/desk-mfa-token";

const isProtected = createRouteMatcher(["/admin(.*)", "/account(.*)", "/checkout(.*)"]);
// The authenticator gate itself has to stay reachable without a verified code.
const isDeskGate = createRouteMatcher(["/admin/mfa(.*)"]);

export default clerkMiddleware(
  async (auth, request) => {
    const host = request.headers.get("host") ?? "";
    if (host === "www.onebodytemple.co.za") {
      const url = request.nextUrl.clone();
      url.protocol = "https:";
      url.host = "onebodytemple.co.za";
      return NextResponse.redirect(url, 308);
    }

    const pathname = request.nextUrl.pathname;
    if (pathname.startsWith("/admin") && !isDeskGate(request)) {
      const { userId, sessionId } = await auth();
      // Clerk already sends unauthenticated staff to /sign-in via the layout.
      if (userId) {
        const verified = verifyDeskMfa(
          request.cookies.get("desk_mfa")?.value,
          userId,
          sessionId,
        );
        if (!verified) {
          const gate = new URL("/admin/mfa", request.url);
          gate.searchParams.set("redirect_url", pathname + request.nextUrl.search);
          return NextResponse.redirect(gate);
        }
        // Sliding window: every desk request inside the window extends it.
        const response = NextResponse.next();
        response.cookies.set("desk_mfa", signDeskMfa(userId, sessionId!), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: DESK_MFA_WINDOW_MS / 1000,
        });
        return response;
      }
    }

    if (!isProtected(request)) return;
    const { userId } = await auth();
    if (userId) return;
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("redirect_url", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(signIn);
  },
  {
    frontendApiProxy: {
      enabled: (url) => url.hostname === "onebodytemple.co.za",
    },
  },
);

export const config = {
  matcher: [
    "/((?!_next|ink|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
