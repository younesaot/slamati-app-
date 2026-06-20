import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ShieldAlert,
  MapPin,
  Activity,
  AlertCircle,
  Navigation,
  Radio,
  Zap,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import CrashDetection from "../../components/CrashDetection";
import EmergencyCountdown from "../../components/EmergencyCountdown";
import { useLanguageStore } from "../../utils/language";
import { useTrackingStore } from "../../utils/trackingStore";
import {
  registerForNotifications,
  sendCrashDetectedNotification,
  sendTrackingNotification,
} from "../../utils/notifications";

// Calculate distance in km between two lat/lng points (Haversine formula)
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t, isRTL, language } = useLanguageStore();
  const {
    isTracking,
    trackingInterval,
    addLocation,
    obdConnected,
    obdData,
    notificationsEnabled,
    crashAlertsEnabled,
    safetyScore,
    drivingEvents,
    simulationPending,
    simulationScenario,
    clearSimulation,
  } = useTrackingStore();

  const [location, setLocation] = useState(null);
  const [isEmergencyVisible, setIsEmergencyVisible] = useState(false);
  const [safetyStatus, setSafetyStatus] = useState(null);
  const [nearestKm, setNearestKm] = useState(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const watcherRef = useRef(null);

  // Score color
  const scoreColor =
    safetyScore >= 90 ? "#10B981" : safetyScore >= 70 ? "#F59E0B" : "#EF4444";

  // Total events count
  const totalEvents =
    drivingEvents.hardBrakingEvents +
    drivingEvents.suddenAccelEvents +
    drivingEvents.sharpTurnEvents +
    drivingEvents.crashDetections;

  // Pulse animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Request location & fetch nearest help
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setSafetyStatus(t.locationPermRequired);
        return;
      }
      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(loc);
      setSafetyStatus(t.monitoringActive);
      // Fetch nearest gas station / mechanic from real API
      fetchNearestHelp(loc.coords.latitude, loc.coords.longitude);
    })();
    registerForNotifications();
  }, []);

  const fetchNearestHelp = useCallback(async (lat, lng) => {
    try {
      const res = await fetch(
        `/api/places?lat=${lat}&lng=${lng}&category=gas&radius=5000`,
      );
      const data = await res.json();
      if (data.places && data.places.length > 0) {
        const closest = data.places.reduce((best, p) => {
          const d = haversineKm(lat, lng, p.latitude, p.longitude);
          return d < haversineKm(lat, lng, best.latitude, best.longitude)
            ? p
            : best;
        });
        const dist = haversineKm(lat, lng, closest.latitude, closest.longitude);
        setNearestKm(dist.toFixed(1));
      }
    } catch (e) {
      // silently fail — not critical
    }
  }, []);

  // Real GPS watcher
  useEffect(() => {
    let watcher = null;
    const startWatching = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      sendTrackingNotification(t);
      watcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5,
          timeInterval: trackingInterval,
        },
        (loc) => {
          setLocation(loc);
          addLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            timestamp: loc.timestamp,
          });
        },
      );
      watcherRef.current = watcher;
    };
    if (isTracking) startWatching();
    return () => {
      if (watcherRef.current) {
        watcherRef.current.remove();
        watcherRef.current = null;
      }
    };
  }, [isTracking, trackingInterval]);

  const triggerEmergency = useCallback(async () => {
    setIsEmergencyVisible(true);
    if (notificationsEnabled && crashAlertsEnabled) {
      await sendCrashDetectedNotification(t);
    }
  }, [notificationsEnabled, crashAlertsEnabled, t]);

  const handleSOS = () => {
    Alert.alert(t.manualSOS, t.sosTriggerQuestion, [
      { text: t.cancel, style: "cancel" },
      { text: t.yesHelp, onPress: triggerEmergency, style: "destructive" },
    ]);
  };

  const statusText = safetyStatus || t.monitoringActive;

  // ── Watch simulation flag (set from Settings › Dev Panel) ──
  useEffect(() => {
    if (simulationPending && !isEmergencyVisible) {
      clearSimulation();
      // Only show emergency countdown for crash-type scenarios
      const isCrash =
        !simulationScenario ||
        simulationScenario.type === "crash" ||
        (simulationScenario.gForce != null && simulationScenario.gForce >= 3.0);
      if (isCrash) triggerEmergency();
      // non-crash events (hard_brake etc.) are already logged in the store
    }
  }, [simulationPending]);

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#EF4444", "#B91C1C"]}
          style={{
            padding: 24,
            paddingTop: insets.top + 10,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
          }}
        >
          <View
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <View>
              <Text
                style={{
                  color: "#FEE2E2",
                  fontSize: 14,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {t.welcomeBack}
              </Text>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 24,
                  fontWeight: "800",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {t.safeDriver}
              </Text>
            </View>
            <View
              style={{ gap: 6, alignItems: isRTL ? "flex-start" : "flex-end" }}
            >
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: isTracking
                    ? "rgba(16,185,129,0.25)"
                    : "rgba(255,255,255,0.15)",
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 20,
                  gap: 5,
                  alignItems: "center",
                }}
              >
                <Navigation
                  size={12}
                  color={isTracking ? "#6EE7B7" : "#FEE2E2"}
                />
                <Text
                  style={{
                    color: isTracking ? "#6EE7B7" : "#FEE2E2",
                    fontSize: 11,
                    fontWeight: "700",
                  }}
                >
                  {isTracking ? t.trackingActive : t.trackingInactive}
                </Text>
              </View>
              {obdConnected && (
                <View
                  style={{
                    flexDirection: "row",
                    backgroundColor: "rgba(59,130,246,0.25)",
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 20,
                    gap: 5,
                    alignItems: "center",
                  }}
                >
                  <Radio size={12} color="#93C5FD" />
                  <Text
                    style={{
                      color: "#93C5FD",
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    OBD-II ✓
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View
            style={{
              backgroundColor: "rgba(255,255,255,0.15)",
              borderRadius: 20,
              padding: 20,
              alignItems: "center",
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: "#FFFFFF",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <ShieldAlert color="#EF4444" size={32} />
            </View>
            <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "700" }}>
              {statusText}
            </Text>
            <Text style={{ color: "#FEE2E2", fontSize: 12, marginTop: 4 }}>
              {t.sensorsWatching}
            </Text>
          </View>
        </LinearGradient>

        {/* OBD Live Strip */}
        {obdConnected && (
          <View
            style={{
              marginHorizontal: 20,
              marginTop: 16,
              backgroundColor: "#EFF6FF",
              borderRadius: 16,
              padding: 14,
              flexDirection: isRTL ? "row-reverse" : "row",
              justifyContent: "space-around",
              borderWidth: 1,
              borderColor: "#BFDBFE",
            }}
          >
            {[
              {
                label: t.obdSpeed,
                value: obdData.speed,
                unit: t.obdKmh,
                color: "#1D4ED8",
              },
              {
                label: t.obdRpm,
                value: obdData.rpm,
                unit: t.obdRpmUnit,
                color: "#6D28D9",
              },
              {
                label: t.obdFuel,
                value: obdData.fuel,
                unit: "%",
                color: "#EA580C",
              },
              {
                label: t.obdTemp,
                value: obdData.temp,
                unit: "°C",
                color: "#DC2626",
              },
            ].map((item, i) => (
              <View key={i} style={{ alignItems: "center" }}>
                <Text
                  style={{ fontSize: 10, color: item.color, fontWeight: "600" }}
                >
                  {item.label}
                </Text>
                <Text
                  style={{ fontSize: 18, fontWeight: "800", color: item.color }}
                >
                  {item.value ?? "—"}
                </Text>
                <Text style={{ fontSize: 10, color: "#93C5FD" }}>
                  {item.unit}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* SOS Button */}
        <View style={{ padding: 24, alignItems: "center" }}>
          <Animated.View
            style={{
              width: 200,
              height: 200,
              borderRadius: 100,
              borderWidth: 14,
              borderColor: "#FEE2E2",
              justifyContent: "center",
              alignItems: "center",
              transform: [{ scale: pulseAnim }],
            }}
          >
            <TouchableOpacity
              onPress={handleSOS}
              style={{
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: "#EF4444",
                justifyContent: "center",
                alignItems: "center",
                elevation: 10,
                shadowColor: "#EF4444",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.4,
                shadowRadius: 16,
              }}
            >
              <Text
                style={{ color: "#FFFFFF", fontSize: 36, fontWeight: "900" }}
              >
                {t.sosButton}
              </Text>
              <Text
                style={{
                  color: "#FEE2E2",
                  fontSize: 11,
                  fontWeight: "600",
                  marginTop: 2,
                }}
              >
                {t.pushToAlert}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Real Stats Cards */}
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "700",
              color: "#111827",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {t.quickActions}
          </Text>

          <View
            style={{ flexDirection: isRTL ? "row-reverse" : "row", gap: 12 }}
          >
            {/* Real safety score */}
            <View
              style={{
                flex: 1,
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                padding: 16,
                alignItems: "center",
                elevation: 2,
                shadowColor: "#000",
                shadowOpacity: 0.05,
              }}
            >
              <Activity
                color={scoreColor}
                size={24}
                style={{ marginBottom: 8 }}
              />
              <Text
                style={{ fontSize: 12, fontWeight: "600", color: "#4B5563" }}
              >
                {t.safeScore}
              </Text>
              <Text
                style={{ fontSize: 22, fontWeight: "900", color: scoreColor }}
              >
                {safetyScore}
              </Text>
              <Text style={{ fontSize: 10, color: "#9CA3AF", marginTop: 2 }}>
                / 100
              </Text>
            </View>

            {/* Real nearest help */}
            <View
              style={{
                flex: 1,
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                padding: 16,
                alignItems: "center",
                elevation: 2,
                shadowColor: "#000",
                shadowOpacity: 0.05,
              }}
            >
              <MapPin color="#3B82F6" size={24} style={{ marginBottom: 8 }} />
              <Text
                style={{ fontSize: 12, fontWeight: "600", color: "#4B5563" }}
              >
                {t.nearestHelp}
              </Text>
              <Text
                style={{ fontSize: 22, fontWeight: "900", color: "#1D4ED8" }}
              >
                {nearestKm ? `${nearestKm}` : "—"}
              </Text>
              <Text style={{ fontSize: 10, color: "#9CA3AF", marginTop: 2 }}>
                {nearestKm
                  ? "km"
                  : language === "ar"
                    ? "جارٍ البحث"
                    : "searching"}
              </Text>
            </View>
          </View>

          {/* Real driving events summary */}
          {totalEvents > 0 && (
            <View
              style={{
                backgroundColor: "#FEF2F2",
                borderRadius: 16,
                padding: 14,
                borderWidth: 1,
                borderColor: "#FECACA",
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View
                style={{
                  backgroundColor: "#FEE2E2",
                  padding: 10,
                  borderRadius: 12,
                }}
              >
                <Zap size={20} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: "#991B1B",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {language === "ar"
                    ? `${totalEvents} أحداث قيادة مسجّلة`
                    : `${totalEvents} driving events recorded`}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: "#EF4444",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {language === "ar"
                    ? "اضغط على الإحصاء لمزيد من التفاصيل"
                    : "Tap Stats tab for full details"}
                </Text>
              </View>
            </View>
          )}

          {/* GPS Location card */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              padding: 18,
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: 14,
              elevation: 2,
              shadowColor: "#000",
              shadowOpacity: 0.05,
            }}
          >
            <View
              style={{
                backgroundColor: isTracking ? "#ECFDF5" : "#F3F4F6",
                padding: 12,
                borderRadius: 14,
              }}
            >
              <Navigation
                color={isTracking ? "#10B981" : "#6B7280"}
                size={22}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111827",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {isTracking ? t.trackingActive : t.trackingInactive}
              </Text>
              {location ? (
                <Text
                  style={{
                    fontSize: 11,
                    color: "#6B7280",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {location.coords.latitude.toFixed(5)},{" "}
                  {location.coords.longitude.toFixed(5)}
                  {location.coords.speed != null && location.coords.speed > 0
                    ? `  •  ${(location.coords.speed * 3.6).toFixed(0)} km/h`
                    : ""}
                </Text>
              ) : (
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {t.locationPermRequired}
                </Text>
              )}
            </View>
          </View>

          {isTracking && (
            <View
              style={{
                backgroundColor: "#EFF6FF",
                borderRadius: 16,
                padding: 14,
                borderWidth: 1,
                borderColor: "#BFDBFE",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: "#1E40AF",
                  lineHeight: 18,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {isRTL
                  ? "يتم استخدام التتبع المستمر للموقع لتوفير ميزات الاستجابة للطوارئ. موقعك يُشارك فقط مع جهات الطوارئ عند تفعيل التنبيه."
                  : "Continuous location tracking provides emergency response features. Your location is only shared with your emergency contacts when an alert is triggered."}
              </Text>
            </View>
          )}

          {/* No incidents / incidents card */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              padding: 18,
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: 14,
              elevation: 2,
              shadowColor: "#000",
              shadowOpacity: 0.05,
            }}
          >
            <View
              style={{
                backgroundColor:
                  drivingEvents.crashDetections > 0 ? "#FEE2E2" : "#F3F4F6",
                padding: 12,
                borderRadius: 14,
              }}
            >
              <AlertCircle
                color={
                  drivingEvents.crashDetections > 0 ? "#EF4444" : "#6B7280"
                }
                size={22}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111827",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {drivingEvents.crashDetections > 0
                  ? language === "ar"
                    ? `⚠️ ${drivingEvents.crashDetections} حادث مكتشف`
                    : `⚠️ ${drivingEvents.crashDetections} crash(es) detected`
                  : t.noRecentIncidents}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: "#6B7280",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {drivingEvents.crashDetections > 0
                  ? language === "ar"
                    ? "تحقق من شاشة التحليل"
                    : "Check the Stats screen"
                  : t.everythingLooksSafe}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <CrashDetection onCrashDetected={triggerEmergency} />
      <EmergencyCountdown
        visible={isEmergencyVisible}
        onCancel={() => setIsEmergencyVisible(false)}
        onTrigger={() => setIsEmergencyVisible(false)}
      />
    </View>
  );
}
