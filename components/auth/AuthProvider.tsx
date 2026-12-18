"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";

export type AuthState =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: User };

interface AuthContextValue {
  auth: AuthState;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() =>
    isFirebaseConfigured() ? { status: "loading" } : { status: "unconfigured" },
  );

  useEffect(() => {
    const firebase = getFirebase();
    if (!firebase) return;
    return onAuthStateChanged(firebase.auth, (user) => {
      setAuth(user ? { status: "signed-in", user } : { status: "signed-out" });
    });
  }, []);

  const signOutUser = useCallback(async () => {
    const firebase = getFirebase();
    if (firebase) await signOut(firebase.auth);
  }, []);

  const value = useMemo(() => ({ auth, signOutUser }), [auth, signOutUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
