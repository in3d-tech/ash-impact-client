import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

// Keep in sync with the close animation in dashboard.css ("Soft dialog")
const CLOSE_MS = 200;

/**
 * A dialog whose backdrop dims/blurs in gently and whose panel rises into place.
 * Closes with Escape, the ✕ button, or a click outside, playing a short exit animation.
 */
export default function SoftModal({
  labelledBy,
  header,
  children,
  onClose,
  className = "",
}: {
  labelledBy: string; // id of the heading inside `header`
  header: ReactNode;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const [closing, setClosing] = useState(false);
  const requestClose = useCallback(() => setClosing(true), []);

  // Play the close animation, then unmount. Skipped if the user prefers reduced motion.
  useEffect(() => {
    if (!closing) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const t = window.setTimeout(onClose, reduce ? 0 : CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing, onClose]);

  // Close on Escape and lock background scrolling while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [requestClose]);

  return (
    <div
      className={`modal-backdrop soft-modal-backdrop${closing ? " is-closing" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        className={`modal soft-modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        <header className="modal-head">
          {header}
          <button
            className="btn btn-ghost btn-sm"
            onClick={requestClose}
            aria-label="Close"
            autoFocus
          >
            ✕
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
