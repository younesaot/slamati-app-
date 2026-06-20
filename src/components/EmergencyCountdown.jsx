import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
} from "react-native";
import {
  AlertTriangle,
  X,
  Send,
  CheckCircle,
  Phone,
  Wifi,
} from "lucide-react-native";
import * as Location from "expo-location";
import { useLanguageStore } from "../utils/language";
import { authFetch } from "../utils/authStore";

// Import authFetch — falls back to regular fetch if authStore not ready
let authFetchFn = async (path, opts = {}) =>
  fetch(path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
try {
  authFetchFn = require("../utils/authStore").authFetch;
} catch (_) {}
const COUNTDOWN_SECONDS = 15;

async function fetchEmergencyContacts() {
  try {
    const res = await authFetch("/api/contacts");
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

async function saveEmergencyEvent(
  latitude,
  longitude,
  incident_type,
  g_force,
  obd_speed,
) {
  try {
    await authFetch("/api/emergency/alert", {
      method: "POST",
      body: JSON.stringify({
        latitude,
        longitude,
        incident_type: incident_type || "crash",
        g_force,
        obd_speed,
      }),
    });
  } catch (err) {
    console.error("Failed to save emergency event:", err);
    // Store offline for later sync
    try {
      const AsyncStorage = await import(
        "@react-native-async-storage/async-storage"
      );
      const queue = JSON.parse(
        (await AsyncStorage.default.getItem("offline_emergency_queue")) || "[]",
      );
      queue.push({
        latitude,
        longitude,
        incident_type: incident_type || "crash",
        g_force,
        obd_speed,
        timestamp: Date.now(),
      });
      await AsyncStorage.default.setItem(
        "offline_emergency_queue",
        JSON.stringify(queue),
      );
    } catch (_) {}
  }
}

// Build SMS URI for native SMS app (works without any extra package)
function buildSmsUri(phone, body) {
  const encoded = encodeURIComponent(body);
  return Platform.OS === "ios"
    ? `sms:${phone}&body=${encoded}`
    : `sms:${phone}?body=${encoded}`;
}

export default function EmergencyCountdown({ visible, onCancel, onTrigger }) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [status, setStatus] = useState("waiting"); // waiting|fetching|auto_sent|ready|error
  const [contacts, setContacts] = useState([]);
  const [smsMessage, setSmsMessage] = useState("");
  const [sentContacts, setSentContacts] = useState([]);
  const [autoSentCount, setAutoSentCount] = useState(0);
  const [twilioEnabled, setTwilioEnabled] = useState(false);
  const progress = useRef(new Animated.Value(1)).current;
  const timerRef = useRef(null);
  const triggeredRef = useRef(false);
  const { t, isRTL, language } = useLanguageStore();
  const ar = language === "ar";

  useEffect(() => {
    if (visible) {
      triggeredRef.current = false;
      setCountdown(COUNTDOWN_SECONDS);
      setStatus("waiting");
      setContacts([]);
      setSmsMessage("");
      setSentContacts([]);
      setAutoSentCount(0);
      setTwilioEnabled(false);
      progress.setValue(1);
      Animated.timing(progress, {
        toValue: 0,
        duration: COUNTDOWN_SECONDS * 1000,
        useNativeDriver: false,
      }).start();
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            if (!triggeredRef.current) {
              triggeredRef.current = true;
              handleTrigger();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      progress.stopAnimation();
    };
  }, [visible]);

  const handleTrigger = useCallback(async () => {
    setStatus("fetching");

    // 1. GPS
    let latitude = null,
      longitude = null;
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      latitude = loc.coords.latitude;
      longitude = loc.coords.longitude;
    } catch (err) {
      console.error("Location error:", err);
    }

    // 2. Fallback SMS message (used if Twilio not configured)
    const mapsLink =
      latitude && longitude
        ? `https://maps.google.com/?q=${latitude},${longitude}`
        : ar
          ? "الموقع غير متاح"
          : "Location unavailable";
    const msg = ar
      ? `🚨 طوارئ - سلامتي\nتم اكتشاف حادث محتمل. موقعي:\n${mapsLink}\nإذا لم تتلقَّ رداً خلال دقيقتين، اتصل بالطوارئ.`
      : `🚨 EMERGENCY - Salamati\nA possible accident detected. My location:\n${mapsLink}\nNo response in 2 min? Call emergency services.`;
    setSmsMessage(msg);

    // 3. Call backend — backend sends Twilio SMS automatically if configured
    let twilioSent = false,
      sentCount = 0;
    try {
      const { authFetch } = await import("../utils/authStore");
      const res = await authFetch("/api/emergency/alert", {
        method: "POST",
        body: JSON.stringify({
          latitude,
          longitude,
          incident_type: "crash",
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        twilioSent = data.twilioEnabled && data.smsSentCount > 0;
        sentCount = data.smsSentCount || 0;
        setTwilioEnabled(!!data.twilioEnabled);
        setAutoSentCount(sentCount);
      }
    } catch (err) {
      console.error("Emergency API error:", err);
    }

    // 4. Load contacts for display / manual fallback
    let loadedContacts = [];
    try {
      const { authFetch } = await import("../utils/authStore");
      const res = await authFetch("/api/contacts");
      if (res.ok) loadedContacts = await res.json();
    } catch (_) {}
    setContacts(loadedContacts);

    if (twilioSent) {
      // ✅ SMS auto-sent via Twilio — show confirmation
      setStatus("auto_sent");
    } else if (loadedContacts.length === 0) {
      setStatus("error");
    } else {
      // Manual SMS fallback
      setStatus("ready");
      const primary =
        loadedContacts.find((c) => c.is_primary) || loadedContacts[0];
      if (primary) {
        const uri = buildSmsUri(primary.phone, msg);
        if (await Linking.canOpenURL(uri)) {
          await Linking.openURL(uri);
          setSentContacts((prev) => [...prev, primary.id]);
        }
      }
    }
  }, [language, ar]);

  const handleSendToContact = useCallback(
    async (contact) => {
      const uri = buildSmsUri(contact.phone, smsMessage);
      try {
        if (await Linking.canOpenURL(uri)) {
          await Linking.openURL(uri);
          setSentContacts((prev) => [...prev, contact.id]);
        }
      } catch (err) {
        console.error("SMS error:", err);
      }
    },
    [smsMessage],
  );

  const handleCancel = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    triggeredRef.current = true;
    progress.stopAnimation();
    onCancel();
  }, [onCancel, progress]);

  if (!visible) return null;
  const isBusy = status === "fetching";
  const allSent = contacts.length > 0 && sentContacts.length >= contacts.length;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(185,28,28,0.97)",
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <ScrollView
          contentContainerStyle={{ alignItems: "center", paddingVertical: 20 }}
          showsVerticalScrollIndicator={false}
          style={{ width: "100%" }}
        >
          <View
            style={{
              width: 90,
              height: 90,
              borderRadius: 45,
              backgroundColor: "rgba(255,255,255,0.15)",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {status === "auto_sent" ? (
              <Wifi color="#6EE7B7" size={46} strokeWidth={2} />
            ) : status === "ready" || allSent ? (
              <Send color="#fff" size={44} strokeWidth={2} />
            ) : (
              <AlertTriangle color="#FFFFFF" size={50} strokeWidth={2.5} />
            )}
          </View>

          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 24,
              fontWeight: "900",
              marginTop: 20,
              textAlign: "center",
            }}
          >
            {t.emergencyDetected}
          </Text>
          <Text
            style={{
              color: "#FEE2E2",
              fontSize: 14,
              marginTop: 6,
              textAlign: "center",
            }}
          >
            {t.cancelIfSafe}
          </Text>

          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              backgroundColor: "#FFFFFF",
              justifyContent: "center",
              alignItems: "center",
              marginVertical: 28,
              borderWidth: 8,
              borderColor: "rgba(255,255,255,0.25)",
              elevation: 8,
            }}
          >
            {isBusy ? (
              <ActivityIndicator size="large" color="#B91C1C" />
            ) : status === "waiting" ? (
              <Text
                style={{ fontSize: 46, fontWeight: "900", color: "#B91C1C" }}
              >
                {countdown}
              </Text>
            ) : (
              <CheckCircle
                size={50}
                color={status === "auto_sent" ? "#6EE7B7" : "#10B981"}
                strokeWidth={2.5}
              />
            )}
          </View>

          {status === "waiting" && (
            <View
              style={{
                width: "100%",
                height: 8,
                backgroundColor: "rgba(255,255,255,0.2)",
                borderRadius: 4,
                marginBottom: 12,
                overflow: "hidden",
              }}
            >
              <Animated.View
                style={{
                  height: "100%",
                  backgroundColor: "#FFFFFF",
                  borderRadius: 4,
                  width: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                }}
              />
            </View>
          )}

          <Text
            style={{
              color: "#FEE2E2",
              fontSize: 13,
              marginBottom: 16,
              textAlign: "center",
              fontWeight: "600",
            }}
          >
            {isBusy
              ? ar
                ? "⏳ جارٍ تحديد الموقع وإرسال التنبيه..."
                : "⏳ Getting location & sending alert..."
              : status === "auto_sent"
                ? ar
                  ? `✅ تم الإرسال التلقائي لـ ${autoSentCount} جهة`
                  : `✅ Auto-sent to ${autoSentCount} contact(s)`
                : status === "error"
                  ? ar
                    ? "⚠️ لا توجد جهات طوارئ"
                    : "⚠️ No emergency contacts"
                  : status === "ready"
                    ? ar
                      ? "📱 اضغط لإرسال رسالة يدوياً"
                      : "📱 Tap to send SMS manually"
                    : ar
                      ? "سيتم الإرسال تلقائياً..."
                      : "Will send automatically..."}
          </Text>

          {/* ✅ AUTO-SENT via Twilio */}
          {status === "auto_sent" && (
            <View
              style={{
                width: "100%",
                backgroundColor: "rgba(16,185,129,0.18)",
                borderRadius: 16,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: "rgba(110,231,183,0.5)",
              }}
            >
              <View
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <Wifi size={22} color="#6EE7B7" />
                <Text
                  style={{ color: "#6EE7B7", fontWeight: "900", fontSize: 16 }}
                >
                  {ar
                    ? "🚀 تم الإرسال التلقائي!"
                    : "🚀 Auto-sent successfully!"}
                </Text>
              </View>
              <Text
                style={{
                  color: "#D1FAE5",
                  fontSize: 13,
                  lineHeight: 20,
                  textAlign: isRTL ? "right" : "left",
                  marginBottom: 10,
                }}
              >
                {ar
                  ? `تم إرسال رسالة SMS طوارئ مع موقعك تلقائياً لـ ${autoSentCount} جهة اتصال. لا حاجة لأي إجراء يدوي.`
                  : `Emergency SMS with your location was automatically sent to ${autoSentCount} contact(s). No manual action needed.`}
              </Text>
              {contacts.map((c) => (
                <View
                  key={c.id}
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    gap: 8,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    borderRadius: 10,
                    padding: 8,
                    marginBottom: 6,
                  }}
                >
                  <CheckCircle size={16} color="#6EE7B7" />
                  <Text
                    style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}
                  >
                    {c.name} — {c.phone}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* 📱 MANUAL SMS fallback */}
          {status === "ready" && contacts.length > 0 && (
            <View style={{ width: "100%", gap: 10, marginBottom: 16 }}>
              <View
                style={{
                  backgroundColor: "rgba(0,0,0,0.2)",
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 4,
                }}
              >
                <Text
                  style={{
                    color: "#FCD34D",
                    fontSize: 11,
                    textAlign: "center",
                    fontWeight: "700",
                  }}
                >
                  {ar
                    ? "⚡ Twilio غير مفعّل — إرسال يدوي مطلوب"
                    : "⚡ Twilio not configured — manual SMS required"}
                </Text>
              </View>
              {contacts.map((contact) => {
                const isSent = sentContacts.includes(contact.id);
                return (
                  <TouchableOpacity
                    key={contact.id}
                    onPress={() => handleSendToContact(contact)}
                    style={{
                      backgroundColor: isSent
                        ? "rgba(16,185,129,0.25)"
                        : "rgba(255,255,255,0.15)",
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      flexDirection: isRTL ? "row-reverse" : "row",
                      alignItems: "center",
                      gap: 12,
                      borderWidth: 1,
                      borderColor: isSent
                        ? "rgba(16,185,129,0.5)"
                        : "rgba(255,255,255,0.2)",
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: isSent ? "#10B981" : "#fff",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      {isSent ? (
                        <CheckCircle size={20} color="#fff" />
                      ) : (
                        <Phone size={18} color="#B91C1C" />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: "#fff",
                          fontWeight: "700",
                          fontSize: 14,
                          textAlign: isRTL ? "right" : "left",
                        }}
                      >
                        {contact.name}
                        {contact.is_primary
                          ? ar
                            ? " (رئيسية)"
                            : " (Primary)"
                          : ""}
                      </Text>
                      <Text
                        style={{
                          color: "#FEE2E2",
                          fontSize: 12,
                          textAlign: isRTL ? "right" : "left",
                        }}
                      >
                        {contact.phone}
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: isSent ? "#6EE7B7" : "#FEE2E2",
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      {isSent
                        ? ar
                          ? "✓ أُرسل"
                          : "✓ Sent"
                        : ar
                          ? "فتح"
                          : "Open"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {status === "error" && (
            <View
              style={{
                backgroundColor: "rgba(0,0,0,0.3)",
                borderRadius: 12,
                padding: 14,
                width: "100%",
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: "#FEE2E2",
                  fontSize: 13,
                  textAlign: "center",
                  lineHeight: 20,
                }}
              >
                {ar
                  ? "أضف جهات اتصال في شاشة جهات الاتصال."
                  : "Please add emergency contacts in the Contacts screen."}
              </Text>
            </View>
          )}

          <View style={{ width: "100%", gap: 10 }}>
            {(status === "ready" ||
              status === "error" ||
              status === "auto_sent") && (
              <TouchableOpacity
                onPress={onTrigger}
                style={{
                  backgroundColor: "#10B981",
                  paddingVertical: 16,
                  paddingHorizontal: 28,
                  borderRadius: 16,
                  alignItems: "center",
                  width: "100%",
                  flexDirection: isRTL ? "row-reverse" : "row",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <CheckCircle color="white" size={20} />
                <Text
                  style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}
                >
                  {ar ? "تم — إغلاق" : "Done — Close"}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleCancel}
              disabled={isBusy}
              style={{
                backgroundColor: isBusy ? "#374151" : "#111827",
                paddingVertical: 18,
                paddingHorizontal: 28,
                borderRadius: 16,
                alignItems: "center",
                width: "100%",
                flexDirection: isRTL ? "row-reverse" : "row",
                justifyContent: "center",
                gap: 10,
                opacity: isBusy ? 0.5 : 1,
              }}
            >
              <X color="white" size={22} />
              <Text
                style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}
              >
                {t.cancelAlert}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
