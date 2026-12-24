import { useEffect, useSyncExternalStore } from "react";
import {
  fetchNotifications,
  saveNotificationsSeen,
} from "../api/notifications";
import type { NotificationData } from "../api/notifications";

/*
 * The logged-in user's notifications, kept in a small global store so any
 * component can call refreshNotifications() after creating or editing a module.
 */

const POLL_MS = 30_000;
const EMPTY: NotificationData = { notifications: [], seenAt: null };

let state = EMPTY;
let session = 0; // goes up on logout, so a late answer can't leak into the next login
const listeners = new Set<() => void>();

function setState(next: NotificationData) {
  state = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

// ISO dates sort as text
const later = (a: string | null, b: string | null) =>
  (a ?? "") > (b ?? "") ? a : b;

/** Call right after sending a module, so the bell updates without waiting for the next poll. */
export async function refreshNotifications() {
  const mine = session;
  try {
    const data = await fetchNotifications();
    if (mine !== session) return;
    setState({ ...data, seenAt: later(state.seenAt, data.seenAt) });
  } catch {
    // Offline or server restarting: keep what we have, the next poll tries again
  }
}

export function markNotificationsSeen() {
  const newest = state.notifications[0]?.at;
  if (!newest || newest <= (state.seenAt ?? "")) return;
  setState({ ...state, seenAt: newest });
  saveNotificationsSeen(newest).catch(() => {}); // at worst they show as unread after a reload
}

/** Used once, by the bell: loads the list and keeps it up to date while logged in. */
export function useNotifications() {
  const { notifications, seenAt } = useSyncExternalStore(
    subscribe,
    () => state,
  );

  useEffect(() => {
    refreshNotifications();
    const t = window.setInterval(refreshNotifications, POLL_MS);
    return () => {
      window.clearInterval(t);
      session++;
      setState(EMPTY);
    };
  }, []);

  const unread = notifications.filter((n) => n.at > (seenAt ?? "")).length;
  return { notifications, seenAt, unread };
}
