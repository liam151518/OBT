import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtected = createRouteMatcher(["/admin(.*)", "/account(.*)", "/checkout(.*)"]);

export default clerkMiddleware(
  async (auth, request) => {
    const host = request.headers.get("host") ?? "";
    if (host === "www.onebodytemple.co.za") {
      const url = request.nextUrl.clone();
      url.protocol = "https:";
      url.host = "onebodytemple.co.za";
      return NextResponse.redirect(url, 308);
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
