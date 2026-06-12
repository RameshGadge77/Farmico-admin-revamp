"use client";

import { setAuthTokenProvider } from "@/lib/api/client";
import type { AdminUser } from "@/lib/api/endpoints/auth";
import { SESSION_COOKIE_NAME } from "./cookies";

const TOKEN_KEY = "farmico_admin_token";
const USER_KEY = "farmico_admin_user";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getAuthToken() {
  if (!isBrowser()) {
    return undefined;
  }

  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredAdminUser(): AdminUser | undefined {
  if (!isBrowser()) {
    return undefined;
  }

  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return undefined;
  }
}

export function storeSession(token: string, user?: AdminUser) {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(TOKEN_KEY, token);
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  document.cookie = `${SESSION_COOKIE_NAME}=1; Path=/; SameSite=Lax; Max-Age=86400`;
}

export function clearSession() {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0`;
}

setAuthTokenProvider(getAuthToken);
