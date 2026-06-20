/**
 * Offline Event Queue — Salamati
 * Saves emergency events locally when offline.
 * Syncs to backend when connection is restored.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authFetch } from "./authStore";

const QUEUE_KEY = "salamati_offline_emergency_queue";

/**
 * Add an event to the local offline queue
 */
export async function enqueueOfflineEvent(event) {
  try {
    const existing = await getQueue();
    const newQueue = [...existing, { ...event, id: Date.now(), synced: false }];
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(newQueue));
    console.log("[OfflineQueue] Event queued:", event.incident_type);
    return true;
  } catch (err) {
    console.error("[OfflineQueue] Failed to queue event:", err);
    return false;
  }
}

/**
 * Get all pending (unsynced) events from queue
 */
export async function getQueue() {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Sync all pending events to backend.
 * Call this when the app comes back online.
 */
export async function syncOfflineQueue() {
  let queue = await getQueue();
  const pending = queue.filter((e) => !e.synced);

  if (!pending.length) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;

  for (const event of pending) {
    try {
      const res = await authFetch("/api/incidents", {
        method: "POST",
        body: JSON.stringify({
          incident_type: event.incident_type || "crash",
          g_force: event.g_force,
          speed_before: event.speed_before,
          speed_after: event.speed_after,
          obd_speed: event.obd_speed,
          latitude: event.latitude,
          longitude: event.longitude,
          sms_sent: event.sms_sent || false,
          notes: `[OFFLINE-SYNC] Original time: ${new Date(event.timestamp || event.id).toISOString()}`,
        }),
      });

      if (res.ok) {
        // Mark as synced in queue
        queue = queue.map((e) =>
          e.id === event.id ? { ...e, synced: true, syncedAt: Date.now() } : e,
        );
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  // Save updated queue (keep synced events for 7 days, then auto-clean)
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const cleaned = queue.filter(
    (e) => !e.synced || (e.syncedAt && e.syncedAt > weekAgo),
  );
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(cleaned));

  console.log(
    `[OfflineQueue] Sync complete: ${synced} synced, ${failed} failed`,
  );
  return { synced, failed };
}

/**
 * Clear all events from the queue (for testing / logout)
 */
export async function clearOfflineQueue() {
  await AsyncStorage.removeItem(QUEUE_KEY);
}
