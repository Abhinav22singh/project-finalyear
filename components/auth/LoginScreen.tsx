"use client";

import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card, Heading } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { FIREBASE_NOT_CONFIGURED_MESSAGE, requireFirebase } from "@/lib/firebase";

type Mode = "sign-in" | "sign-up";

function authErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That email and password don't match. Check them, or reset your password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in instead.";
    case "auth/weak-password":
      return "Your password is too weak. Use at least 6 characters.";
    case "auth/invalid-email":
      return "That email address doesn't look right. Check it and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes, then try again.";
    case "auth/network-request-failed":
      return "You're offline. Reconnect, then try again.";
    default:
      return "Something went wrong signing you in. Try again.";
  }
}

/** Only allow same-site paths as the post-login destination. */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/detect";
}

export default function LoginScreen() {
  const router = useRouter();
  const { auth } = useAuth();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (auth.status === "signed-in") router.replace(safeNext());
  }, [auth.status, router]);

  if (auth.status === "unconfigured") {
    return (
      <Notice tone="warning" title="Sign-in isn't available">
        {FIREBASE_NOT_CONFIGURED_MESSAGE}
      </Notice>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const { auth: firebaseAuth } = requireFirebase();
      if (mode === "sign-in") await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      else await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("Enter your email above, then tap “Forgot password” again.");
      return;
    }
    try {
      await sendPasswordResetEmail(requireFirebase().auth, email.trim());
      setInfo("Check your inbox for a link to reset your password.");
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  const isSignIn = mode === "sign-in";

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2 pt-2">
        <Heading as="h1" eyebrow="Account">
          {isSignIn ? "Sign in" : "Create an account"}
        </Heading>
        <p className="text-sm text-white/55">
          {isSignIn ? "Sign in to save the potholes you find." : "Create an account to start reporting."}
        </p>
      </div>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-white/75">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-xl border border-white/12 bg-ink-950/60 px-3.5 text-base font-normal text-white placeholder:text-white/30 focus:border-accent focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-white/75">
            Password
            <input
              type="password"
              autoComplete={isSignIn ? "current-password" : "new-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 rounded-xl border border-white/12 bg-ink-950/60 px-3.5 text-base font-normal text-white placeholder:text-white/30 focus:border-accent focus:outline-none"
            />
          </label>
          {error && <Notice>{error}</Notice>}
          {info && <Notice tone="info">{info}</Notice>}
          <Button type="submit" className="mt-1" disabled={busy}>
            {busy ? "Please wait…" : isSignIn ? "Sign in" : "Create account"}
          </Button>
          {isSignIn && (
            <Button variant="ghost" onClick={() => void resetPassword()}>
              Forgot password
            </Button>
          )}
        </form>
      </Card>
      <Button
        variant="ghost"
        onClick={() => {
          setMode(isSignIn ? "sign-up" : "sign-in");
          setError(null);
          setInfo(null);
        }}
      >
        {isSignIn ? "New here? Create an account" : "Already have an account? Sign in"}
      </Button>
    </div>
  );
}
