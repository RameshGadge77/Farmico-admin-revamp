"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import {
  clearSession,
  getAuthToken,
  getStoredAdminUser,
  storeSession,
} from "@/lib/auth/session";
import type { AdminUser } from "@/lib/api/endpoints/auth";

type AuthContextValue = {
  token?: string | null;
  user?: AdminUser;
  isAuthenticated: boolean;
  signIn(token: string, user?: AdminUser): void;
  signOut(): void;
};

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setToken] = React.useState<string | null>(null);
  const [user, setUser] = React.useState<AdminUser | undefined>();

  React.useEffect(() => {
    let isActive = true;

    queueMicrotask(() => {
      if (!isActive) {
        return;
      }

      setToken(getAuthToken() ?? null);
      setUser(getStoredAdminUser());
    });

    return () => {
      isActive = false;
    };
  }, []);

  const signIn = React.useCallback(
    (nextToken: string, nextUser?: AdminUser) => {
      storeSession(nextToken, nextUser);
      setToken(nextToken);
      setUser(nextUser);
      router.replace("/dashboard");
    },
    [router],
  );

  const signOut = React.useCallback(() => {
    clearSession();
    setToken(null);
    setUser(undefined);
    router.replace("/login");
  }, [router]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      signIn,
      signOut,
    }),
    [signIn, signOut, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = React.useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return value;
}
