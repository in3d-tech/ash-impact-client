import { useCallback, useEffect, useRef, useState } from "react";
import type { AppNotification } from "../../api/notifications";
import { useDismiss } from "../../hooks/useDismiss";
import {
  markNotificationsSeen,
  refreshNotifications,
  useNotifications,
} from "../../hooks/useNotifications";
import "./topbar-menus.css";

const MESSAGES: Record<AppNotification["status"], string> = {
  pending:
    "We're working on your module. You will receive a notification when your module is complete.",
  succeeded: "Your module is complete.",
  failed: "Something went wrong with your module. Please try again.",
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function NotificationBell() {
  const { notifications, seenAt, unread } = useNotifications();
  const [open, setOpen] = useState(false);
  // What was unread when the panel opened stays highlighted until it closes
  const [seenBefore, setSeenBefore] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(root, open, close);

  const toggle = () => {
    if (!open) {
      setSeenBefore(seenAt);
      refreshNotifications();
    }
    setOpen(!open);
  };

  // Everything visible in the open panel counts as read
  useEffect(() => {
    if (open) markNotificationsSeen();
  }, [open, notifications]);

  return (
    <div className="topbar-menu" ref={root}>
      <button
        type="button"
        className="icon-btn"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}
        title="Notifications"
      >
        <svg
          viewBox="0 0 24 24"
          width={20}
          height={20}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9Z" />
          <path d="M10.3 20.5a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="icon-badge" aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="topbar-panel">
          <section
            className="topbar-card notif-card"
            aria-labelledby="notif-title"
          >
            <h2 id="notif-title" className="notif-heading">
              Notifications
            </h2>
            {notifications.length ? (
              <ul className="notif-list">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`notif${n.at > (seenBefore ?? "") ? " is-unread" : ""}`}
                  >
                    <span
                      className={`notif-dot is-${n.status}`}
                      aria-hidden="true"
                    />
                    <div className="notif-text">
                      <p className="notif-title" dir="auto">
                        {n.title || "New module"}
                      </p>
                      <p>{MESSAGES[n.status]}</p>
                      <time dateTime={n.at}>{fmtTime(n.at)}</time>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="notif-empty">No notifications yet.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
