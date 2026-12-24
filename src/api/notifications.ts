import { apiFetch } from "./client";

/** One per module you created or edited. It changes from "pending" when the module is done. */
export type AppNotification = {
  id: string;
  title: string; // e.g. "Fire safety" or "Edit: Fire safety"
  status: "pending" | "succeeded" | "failed";
  at: string; // ISO date of the last change
};

export type NotificationData = {
  notifications: AppNotification[]; // newest first
  seenAt: string | null; // anything later than this is unread
};

export async function fetchNotifications(): Promise<NotificationData> {
  return (await apiFetch("/api/notifications")) as NotificationData;
}

export async function saveNotificationsSeen(seenAt: string): Promise<void> {
  await apiFetch("/api/notifications/seen", {
    method: "POST",
    body: JSON.stringify({ seenAt }),
  });
}
