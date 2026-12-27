import type { ShopData } from "../hooks/useShop";

export type Role = "admin" | "user";

// Includes likes, cart and courses (purchased), straight from the server
export type User = ShopData & {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string; // "First Last"
  phone: string | null; // e.g. +972501234567; null for Google sign-ups
  role: Role;
};

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
};

// Your server's address, e.g. http://localhost:3000 in dev and the deployed URL on Vercel.
// If your other API calls already use a different env var, use that one here instead.
const API_URL = "https://ash-impact-server.onrender.com"; // (import.meta.env.VITE_API_URL as string | undefined) ?? "";

/* ---------- Token storage ---------- */

const TOKEN_KEY = "auth_token";

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* private mode etc.: user stays logged in until reload */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

let onSessionExpired = () => {};
/** AuthProvider uses this to log the user out when the server rejects their token. */
export function setSessionExpiredHandler(fn: () => void) {
  onSessionExpired = fn;
}

/**
 * fetch() that adds your API base URL and the login token.
 * Use it for any call to a route you protect with requireAuth on the server.
 */
export async function authFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  // Not for a wrong password (no token yet) or a late reply from an earlier login
  if (res.status === 401 && token && tokenStore.get() === token) {
    onSessionExpired();
  }
  return res;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await authFetch(`/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Can't reach the server. Check your connection and try again.",
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      data.error ?? "Something went wrong. Please try again.",
    );
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return data as T;
}

type AuthResponse = { token: string; user: User };

function saveSession({ token, user }: AuthResponse) {
  tokenStore.set(token);
  return user;
}

export const authApi = {
  /** The logged-in user, or null if there's no valid saved login. */
  async me(): Promise<User | null> {
    if (!tokenStore.get()) return null;
    try {
      return (await request<{ user: User }>("/auth/me")).user;
    } catch (e) {
      if ((e as { status?: number }).status === 401) {
        tokenStore.clear(); // expired or invalid
        return null;
      }
      throw e;
    }
  },
  async login(email: string, password: string) {
    return saveSession(
      await request<AuthResponse>("/auth/login", { email, password }),
    );
  },
  async signup(input: SignupInput) {
    return saveSession(await request<AuthResponse>("/auth/signup", input));
  },
  async google(accessToken: string) {
    return saveSession(
      await request<AuthResponse>("/auth/google", { accessToken }),
    );
  },
  logout() {
    tokenStore.clear();
  },
};
