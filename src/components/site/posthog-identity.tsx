"use client";

import { useUser } from "@clerk/nextjs";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";
import { captureLandingCampaign } from "@/lib/analytics-client";

export function PostHogIdentity() {
  const { isLoaded, isSignedIn, user } = useUser();
  const identified = useRef(false);

  useEffect(() => {
    captureLandingCampaign();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const host = location.hostname;
    if (host === "localhost" || host === "127.0.0.1") return;
    if (!process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN) return;
    if (isSignedIn && user) {
      posthog.identify(user.id, {
        email: user.primaryEmailAddress?.emailAddress,
        name: user.fullName ?? undefined,
      });
      identified.current = true;
      return;
    }
    if (identified.current) {
      posthog.reset();
      identified.current = false;
    }
  }, [isLoaded, isSignedIn, user]);

  return null;
}
