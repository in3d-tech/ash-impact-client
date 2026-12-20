import { useCallback, useEffect, useState } from "react";
import { useShop } from "../hooks/useShop";
import type { CartItem } from "../hooks/useShop";
import { fmtMoney } from "./shop/courseData";
import { CartIcon, CheckIcon } from "./shop/ShopBits";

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
  const { cart, cartTotal, removeFromCart, checkout, closeCart, error } =
    useShop();
  const [closing, setClosing] = useState(false);
  const [status, setStatus] = useState<"idle" | "paying" | "done">("idle");
  const [bought, setBought] = useState<CartItem[]>([]);
  const requestClose = useCallback(() => setClosing(true), []);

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
      setBought(await checkout());
      setStatus("done");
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
          {status !== "done" && <span className="count">{cart.length}</span>}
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
              {cart.map((item: any) => (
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
                    {fmtMoney(item.price)}
                  </span>
                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => removeFromCart(item.key)}
                    aria-label={`Remove ${item.title} from cart`}
                    disabled={status === "paying"}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {status !== "done" && error && (
          <p className="error" role="alert" style={{ margin: "0 20px 12px" }}>
            {error}
          </p>
        )}

        {status !== "done" && cart.length > 0 && (
          <footer className="drawer-foot">
            <div className="cart-total">
              <span>Total</span>
              <strong>{fmtMoney(cartTotal)}</strong>
            </div>
            <button
              className="btn"
              onClick={pay}
              disabled={status === "paying"}
            >
              {status === "paying" ? "Processing…" : "Checkout"}
            </button>
            <p className="cart-note">
              Sample checkout: no payment is taken yet.
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
}
