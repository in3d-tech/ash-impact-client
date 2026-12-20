import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

/* ------------------------------------------------------------------
 * Shop state shared across the app: liked courses, the cart, owned courses.
 * It's a small module-level store, so any component can call useShop()
 * without a provider. Kept in localStorage so it survives reloads, and
 * synced between open tabs.
 * TODO: load/save these from the server per user.
 * ------------------------------------------------------------------ */

export type CartItem = {
  key: string;
  title: string;
  price: number;
  thumbnail?: string;
  folderName?: string;
  folderColor?: string;
};

type State = {
  liked: string[];
  cart: CartItem[];
  owned: string[];
  cartOpen: boolean;
  likedOnly: boolean; // "Liked" filter in the shop; the top-bar heart can switch it on
};

const STORAGE = {
  liked: "shop.liked",
  cart: "shop.cart",
  owned: "shop.owned",
} as const;

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: keep it in memory only */
  }
}

let state: State = {
  liked: load<string[]>(STORAGE.liked, []),
  cart: load<CartItem[]>(STORAGE.cart, []),
  owned: load<string[]>(STORAGE.owned, []),
  cartOpen: false,
  likedOnly: false,
};

const listeners = new Set<() => void>();

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  if (patch.liked) save(STORAGE.liked, patch.liked);
  if (patch.cart) save(STORAGE.cart, patch.cart);
  if (patch.owned) save(STORAGE.owned, patch.owned);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Keep other open tabs in step
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE.liked) setState({ liked: load(STORAGE.liked, []) });
    if (e.key === STORAGE.cart) setState({ cart: load(STORAGE.cart, []) });
    if (e.key === STORAGE.owned) setState({ owned: load(STORAGE.owned, []) });
  });
}

/* ---------- Actions (stable, can be called from anywhere) ---------- */

const actions = {
  toggleLike(key: string) {
    const { liked } = state;
    setState({
      liked: liked.includes(key)
        ? liked.filter((k) => k !== key)
        : [...liked, key],
    });
  },
  addToCart(item: CartItem) {
    if (state.cart.some((i) => i.key === item.key)) return;
    setState({ cart: [...state.cart, item] });
  },
  removeFromCart(key: string) {
    setState({ cart: state.cart.filter((i) => i.key !== key) });
  },
  async checkout(): Promise<CartItem[]> {
    // TODO: POST the cart to the server (payment), then reload owned courses from it.
    await new Promise((r) => setTimeout(r, 700));
    const bought = state.cart;
    setState({
      owned: [...new Set([...state.owned, ...bought.map((i) => i.key)])],
      cart: [],
    });
    return bought;
  },
  openCart() {
    setState({ cartOpen: true });
  },
  closeCart() {
    setState({ cartOpen: false });
  },
  setLikedOnly(on: boolean) {
    setState({ likedOnly: on });
  },
};

/* ---------- Hook ---------- */

export function useShop() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return useMemo(() => {
    const liked = new Set(s.liked);
    const owned = new Set(s.owned);
    const inCart = new Set(s.cart.map((i) => i.key));
    return {
      ...s,
      ...actions,
      cartTotal: s.cart.reduce((n, i) => n + i.price, 0),
      isLiked: (k: string) => liked.has(k),
      isOwned: (k: string) => owned.has(k),
      inCart: (k: string) => inCart.has(k),
    };
  }, [s]);
}

/** No longer needed. Kept so an existing <ShopProvider> wrapper doesn't break. */
export function ShopProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
