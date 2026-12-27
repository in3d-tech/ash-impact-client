import { useCallback, useEffect, useState } from "react";
import { useShop } from "../../hooks/useShop";
import type { CartItem } from "../../hooks/useShop";
import { useUser } from "../../context/AuthContext";
import { usePrices } from "../../context/PricesContext";
import { CartIcon, CheckIcon } from "./ShopBits";

// Keep in sync with the drawer close animation in dashboard.css ("Cart drawer")
const CLOSE_MS = 200;

/**
 * Slide-in cart. Render it once inside .app-shell (e.g. in App.tsx);
 * it shows itself whenever something calls `openCart()`.
 */
export default function CartDrawer() {
  const { cartOpen } = useShop();
  return cartOpen ? <Drawer /> : null;
}

function Drawer() {
  const user = useUser();
  const { cart, removeFromCart, checkout, closeCart, error } = useShop();
  const { priceLabel, fetchTotal } = usePrices();
  const [closing, setClosing] = useState(false);
  // paying: Paddle's checkout is open. unlocking: paid, waiting for the courses.
  // pending: paid, but unlocking is taking longer than usual.
  const [status, setStatus] = useState<
    "idle" | "paying" | "unlocking" | "pending" | "done"
  >("idle");
  const busy = status === "paying" || status === "unlocking";
  const paid = status === "pending" || status === "done";
  const [bought, setBought] = useState<CartItem[]>([]);
  const requestClose = useCallback(() => setClosing(true), []);

  // Total for the cart; the key changes whenever the cart does
  const cartKeys = cart.map((i) => i.key).join(",");
  const [total, setTotal] = useState<{ for: string; text: string } | null>(
    null,
  );
  useEffect(() => {
    if (!cartKeys) return;
    let cancelled = false;
    fetchTotal(cartKeys.split(","))
      .then((text) => {
        if (!cancelled) setTotal({ for: cartKeys, text });
      })
      .catch((e) => {
        console.error("Could not load the cart total:", e);
        if (!cancelled) setTotal({ for: cartKeys, text: "Shown at checkout" });
      });
    return () => {
      cancelled = true;
    };
  }, [cartKeys, fetchTotal]);

  // Play the close animation, then unmount
  useEffect(() => {
    if (!closing) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const t = window.setTimeout(closeCart, reduce ? 0 : CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing, closeCart]);

  // Escape closes; lock page scroll; give focus back to whatever opened it
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [requestClose]);

  const pay = async () => {
    setStatus("paying");
    try {
      const result = await checkout(user.email, () => setStatus("unlocking"));
      if (result.status === "done") setBought(result.purchased);
      setStatus(result.status === "closed" ? "idle" : result.status);
    } catch {
      setStatus("idle");
    }
  };

  return (
    <div
      className={`drawer-backdrop${closing ? " is-closing" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <header className="drawer-head">
          <h2 id="cart-title">Your cart</h2>
          {!paid && <span className="count">{cart.length}</span>}
          <button
            className="btn btn-ghost btn-sm"
            onClick={requestClose}
            aria-label="Close cart"
            autoFocus
          >
            ✕
          </button>
        </header>

        <div className="drawer-body">
          {status === "done" ? (
            <div className="cart-empty">
              <span className="cart-empty-icon is-done">
                <CheckIcon size={26} />
              </span>
              <h3>You're all set</h3>
              <p>
                {bought.length === 1
                  ? `“${bought[0].title}” is now yours.`
                  : `${bought.length} courses are now yours.`}
              </p>
              <button className="btn btn-sm" onClick={requestClose}>
                Keep browsing
              </button>
            </div>
          ) : status === "pending" ? (
            <div className="cart-empty" role="status">
              <h3>Payment received</h3>
              <p>
                We're still unlocking your courses. Reload this page in a minute
                or two. You won't be charged again.
              </p>
            </div>
          ) : status === "unlocking" ? (
            <div className="cart-empty" role="status">
              <h3>Payment received</h3>
              <p>Unlocking your courses…</p>
            </div>
          ) : cart.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-icon">
                <CartIcon size={24} />
              </span>
              <h3>Your cart is empty</h3>
              <p>Courses you add will show up here.</p>
              <button className="btn btn-ghost btn-sm" onClick={requestClose}>
                Browse courses
              </button>
            </div>
          ) : (
            <ul className="cart-items">
              {cart.map((item) => (
                <li key={item.key} className="cart-item">
                  <span className="shop-related-thumb">
                    {item.thumbnail && <img src={item.thumbnail} alt="" />}
                  </span>
                  <span className="cart-item-info">
                    <span className="cart-item-title" dir="auto">
                      {item.title}
                    </span>
                    {item.folderName && (
                      <span className="cart-item-sub" dir="auto">
                        <span
                          className="folder-dot"
                          style={{ background: item.folderColor }}
                          aria-hidden="true"
                        />
                        {item.folderName}
                      </span>
                    )}
                  </span>
                  <span className="cart-item-price">
                    {priceLabel(item.key)}
                  </span>
                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => removeFromCart(item.key)}
                    aria-label={`Remove ${item.title} from cart`}
                    disabled={busy}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!paid && error && (
          <p className="error" role="alert" style={{ margin: "0 20px 12px" }}>
            {error}
          </p>
        )}

        {!paid && status !== "unlocking" && cart.length > 0 && (
          <footer className="drawer-foot">
            <div className="cart-total">
              <span>Total</span>
              <strong>{total?.for === cartKeys ? total.text : "…"}</strong>
            </div>
            <button
              className="btn"
              onClick={pay}
              disabled={busy}
            >
              {status === "paying" ? "Processing…" : "Checkout"}
            </button>
            <p className="cart-note">
              Secure payment by Paddle. Any tax is included in the total.
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
}
