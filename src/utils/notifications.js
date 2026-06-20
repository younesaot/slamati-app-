import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForNotifications() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("salamati-default", {
      name: "Salamati Safety Alerts",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#EF4444",
    });
    await Notifications.setNotificationChannelAsync("salamati-crash", {
      name: "Crash Detection",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 200, 500],
      lightColor: "#EF4444",
      sound: true,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

export async function sendCrashDetectedNotification(t) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "⚠️ " + (t?.emergencyDetected || "Emergency Detected!"),
      body: t?.cancelIfSafe || "Cancel if you are safe",
      sound: true,
      priority: "max",
      color: "#EF4444",
      channelId: "salamati-crash",
    },
    trigger: null,
  });
}

export async function sendTrackingNotification(t) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📍 " + (t?.trackingActive || "Live Tracking Active"),
      body: t?.trackingDesc || "Your location is being monitored for safety",
      sound: false,
      channelId: "salamati-default",
    },
    trigger: null,
  });
}

export async function sendSafetyTipNotification(t) {
  const tips = t
    ? [t.keepSafeDistance, t.avoidSuddenBrakes, t.checkTirePressure]
    : [
        "Keep a safe distance from the vehicle ahead",
        "Avoid sudden brakes and acceleration",
        "Check tire pressure regularly",
      ];
  const tip = tips[Math.floor(Math.random() * tips.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🛡️ " + (t?.safetyTipsNotif || "Safety Tip"),
      body: tip,
      sound: false,
      channelId: "salamati-default",
    },
    trigger: null,
  });
}

export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
