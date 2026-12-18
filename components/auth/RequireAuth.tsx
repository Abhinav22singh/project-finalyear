"use client";

import type { User } from "firebase/auth";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { FIREBASE_NOT_CONFIGURED_MESSAGE } from "@/lib/firebase";

interface RequireAuthProps {
  /** Where to come back to after signing in, e.g. "/detect". */
  next: string;
  reason: string;
  children: (user: User) => ReactNode;
}

/** Renders `children(user)` when signed in; otherwise explains what to do. */
export function RequireAuth({ next, reason, children }: RequireAuthProps) {
  const { auth } = useAuth();

  switch (auth.status) {
    case "loading":
      return <Spinner label="Checking your account…" />;
    case "unconfigured":
      return (
        <Notice tone="warning" title="Sign-in isn't available">
          {FIREBASE_NOT_CONFIGURED_MESSAGE}
        </Notice>
      );
    case "signed-out":
      return (
        <Notice
          tone="info"
          title="Sign in to continue"
          action={
            <ButtonLink href={`/login?next=${encodeURIComponent(next)}`}>Sign in</ButtonLink>
          }
        >
          {reason}
        </Notice>
      );
    case "signed-in":
      return <>{children(auth.user)}</>;
  }
}
