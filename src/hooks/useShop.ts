import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { authFetch } from "../api/auth";
import { apiFetch } from "../api/client";
import { openCheckout } from "../lib/paddle";

/*
 * Likes, cart and purchased courses for the logged-in user, saved on the server.
 *
 * - Changes show instantly (optimistic), then the server's answer replaces them.
 *   If the server call fails, the change is undone and `error` is set.
 * - It's a small global store, so any component can call useShop() without a provider.
 * - AuthProvider calls initShop(user) after login and resetShop() on logout.
 */

export type CartItem = {
  key: string; // course key (the video id)
  title: string;
  price: number;
  thumbnail?: string;
  folderName?: string;
  folderColor?: string;
};

export type OwnedCourse = CartItem & { purchasedAt?: string };

export type CheckoutResult =
  | { status: "done"; purchased: OwnedCourse[] }
  | { status: "pending" } // paid, but the server hasn't unlocked the courses yet
  | { status: "closed" }; // closed the checkout without paying

export type ShopData = {
  likes: string[];
  cart: CartItem[];
  courses: OwnedCourse[];
};

type State = ShopData & {
  cartOpen: boolean;
  likedOnly: boolean; // Explore's "Liked" filter (also set from the top-bar heart)
  error: string | null;
};

const EMPTY: State = {
  likes: [],
  cart: [],
  courses: [],
  cartOpen: false,
  likedOnly: false,
  error: null,
};

/* ---------- Store ---------- */

let state: State = EMPTY;
const listeners = new Set<() => void>();

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
const getSnapshot = () => state;

// Only the newest request may overwrite the state, so fast clicks don't flicker back.
// Login and logout count too, so a late reply can't put one user's cart in another's session.
let latest = 0;
let session = 0; // goes up on login and logout, so a running checkout knows to stop

/** Call after login / page load with the user from the server. */
export function initShop(data: Partial<ShopData>) {
  latest++;
  session++;
  setState({
    likes: data.likes ?? [],
    cart: data.cart ?? [],
    courses: data.courses ?? [],
    error: null,
  });
}

/** Call on logout. */
export function resetShop() {
  latest++;
  session++;
  state = EMPTY;
  listeners.forEach((l) => l());
}

/* ---------- Server calls ---------- */

async function call<T extends { shop: ShopData }>(
  path: string,
  body: unknown,
  optimistic: Partial<State>,
): Promise<T> {
  const before: ShopData = { likes: state.likes, cart: state.cart, courses: state.courses };
  const id = ++latest;
  setState({ ...optimistic, error: null });

  try {
    const res = await authFetch(`/api${path}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Couldn't save that. Please try again.");
    if (id === latest) setState(data.shop);
    return data as T;
  } catch (e) {
    const message =
      e instanceof TypeError
        ? "Can't reach the server. Check your connection and try again."
        : (e as Error).message;
    if (id === latest) setState({ ...before, error: message });
    throw new Error(message);
  }
}

// After paying, Paddle tells our server, and the server unlocks the courses.
// That takes a few seconds, so keep asking until they're there.
const UNLOCK_POLL_MS = 1500;
const UNLOCK_TRIES = 40; // about a minute

async function waitForCourses(keys: string[]): Promise<CheckoutResult> {
  const mine = session;
  for (let i = 0; i < UNLOCK_TRIES; i++) {
    const id = ++latest;
    try {
      const { shop } = await apiFetch<{ shop: ShopData }>("/api/me/shop");
      if (mine !== session) break; // logged out meanwhile
      if (id === latest) setState(shop);
      const purchased = shop.courses.filter((c) => keys.includes(c.key));
      if (purchased.length === keys.length) return { status: "done", purchased };
    } catch {
      // Server restarting or offline: try again
    }
    if (mine !== session) break;
    await new Promise((r) => setTimeout(r, UNLOCK_POLL_MS));
  }
  return { status: "pending" };
}

const quiet = (p: Promise<unknown>) => p.catch(() => {}); // error is already in state

const actions = {
  toggleLike(key: string) {
    const liked = !state.likes.includes(key);
    quiet(
      call("/me/likes", { key, liked }, {
        likes: liked ? [...state.likes, key] : state.likes.filter((k) => k !== key),
      }),
    );
  },

  addToCart(item: CartItem) {
    if (state.cart.some((i) => i.key === item.key)) return;
    if (state.courses.some((c) => c.key === item.key)) return;
    quiet(call("/me/cart/add", { item }, { cart: [...state.cart, item] }));
  },

  removeFromCart(key: string) {
    quiet(
      call("/me/cart/remove", { key }, { cart: state.cart.filter((i) => i.key !== key) }),
    );
  },

  /**
   * Opens Paddle's checkout for everything in the cart. `onPaid` runs once the
   * payment went through, while the courses are being unlocked. Throws on failure.
   */
  async checkout(email: string, onPaid?: () => void): Promise<CheckoutResult> {
    setState({ error: null });
    try {
      const { transactionId, keys } = await apiFetch<{
        transactionId: string;
        keys: string[];
      }>("/api/me/checkout", { method: "POST" });
      if ((await openCheckout(transactionId, email)) === "closed") {
        return { status: "closed" };
      }
      onPaid?.();
      return await waitForCourses(keys);
    } catch (e) {
      setState({ error: (e as Error).message });
      throw e;
    }
  },

  openCart: () => setState({ cartOpen: true }),
  closeCart: () => setState({ cartOpen: false }),
  setLikedOnly: (v: boolean) => setState({ likedOnly: v }),
  clearError: () => setState({ error: null }),
};

/* ---------- Hook ---------- */

export function useShop() {
  const s = useSyncExternalStore(subscribe, getSnapshot);

  return useMemo(() => {
    const liked = new Set(s.likes);
    const carted = new Set(s.cart.map((i) => i.key));
    const owned = new Set(s.courses.map((c) => c.key));
    return {
      ...s,
      ...actions,
      liked: s.likes,
      cartTotal: s.cart.reduce((sum, i) => sum + i.price, 0),
      isLiked: (key: string) => liked.has(key),
      inCart: (key: string) => carted.has(key),
      isOwned: (key: string) => owned.has(key),
    };
  }, [s]);
}

/** Not needed any more; kept so an existing <ShopProvider> wrapper still works. */
export function ShopProvider({ children }: { children: ReactNode }) {
  return children;
}
