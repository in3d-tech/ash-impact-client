import { useCallback, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import "./topbar-menus.css";

// TODO: give each item something to open
const ITEMS = ["Settings", "Language", "Help & support"];

/** The user's initial. Opens on hover, and on click or tap for keyboards and touch screens. */
export default function UserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const hovering = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(root, open, close);

  // Touch also fires enter/leave around a tap; only a mouse really hovers
  const onHover = (e: PointerEvent, inside: boolean) => {
    if (e.pointerType !== "mouse") return;
    hovering.current = inside;
    setOpen(inside);
  };

  return (
    <div
      className="topbar-menu"
      ref={root}
      onPointerEnter={(e) => onHover(e, true)}
      onPointerLeave={(e) => onHover(e, false)}
    >
      <button
        type="button"
        className="avatar-btn"
        aria-label="Account menu"
        aria-expanded={open}
        // Hovering already opened it, so a mouse click shouldn't close it again
        onClick={() => setOpen(hovering.current || !open)}
      >
        <span className="avatar" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
      </button>

      {open && (
        <div className="topbar-panel">
          <ul className="topbar-card user-menu">
            {ITEMS.map((label) => (
              <li key={label}>
                <button type="button" className="user-menu-item">
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
