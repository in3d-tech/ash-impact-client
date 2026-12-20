import { authFetch } from "./auth";

export const API = "https://ash-impact-server.onrender.com"; // "http://localhost:3000"; // "https://ash-impact-server.onrender.com";

/**
 * Calls our server with the login token (via authFetch in auth.ts) and returns the JSON.
 * Throws the server's own error message, e.g. "Not signed in." or "Admins only."
 */
export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await authFetch(path, init);
  } catch {
    throw new Error(
      "Can't reach the server. Check your connection and try again.",
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Request failed (${res.status})`,
    );
  }
  return data as T;
}
