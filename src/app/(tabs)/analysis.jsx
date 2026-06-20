import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Activity,
  Zap,
  Wind,
  Navigation,
  RefreshCw,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";
import { useTrackingStore } from "../../utils/trackingStore";

export default function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const { t, isRTL, language } = useLanguageStore();
  const {
    obdData,
    obdConnected,
    drivingEvents,
    safetyScore,
    resetDrivingSession,
  } = useTrackingStore();

  const scoreColor =
    safetyScore >= 90 ? "#10B981" : safetyScore >= 70 ? "#F59E0B" : "#EF4444";
  const scoreLabel =
    safetyScore >= 90 ? t.excellent : safetyScore >= 70 ? t.good : t.needsWork;
  const scoreBg =
    safetyScore >= 90 ? "#D1FAE5" : safetyScore >= 70 ? "#FEF3C7" : "#FEE2E2";
  const scoreTxt =
    safetyScore >= 90 ? "#065F46" : safetyScore >= 70 ? "#92400E" : "#991B1B";

  const sessionMins = drivingEvents.sessionStartedAt
    ? Math.round((Date.now() - drivingEvents.sessionStartedAt) / 60000)
    : 0;

  const handleReset = () => {
    Alert.alert(
      language === "ar" ? "إعادة الجلسة" : "Reset Session",
      language === "ar"
        ? "هل تريد إعادة تعيين إحصائيات القيادة؟"
        : "Reset all driving statistics for a new session?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: language === "ar" ? "إعادة تعيين" : "Reset",
          onPress: resetDrivingSession,
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F9FAFB" }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View
        style={{
          backgroundColor: "#EF4444",
          paddingTop: insets.top + 10,
          paddingBottom: 24,
          paddingHorizontal: 24,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          marginBottom: 20,
          flexDirection: isRTL ? "row-reverse" : "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 26,
              fontWeight: "800",
              color: "#fff",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {t.drivingAnalysis}
          </Text>
          <Text
            style={{
              color: "#FEE2E2",
              fontSize: 13,
              marginTop: 4,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {drivingEvents.sessionStartedAt
              ? language === "ar"
                ? `جلسة نشطة • ${sessionMins} دقيقة`
                : `Active session • ${sessionMins} min`
              : language === "ar"
                ? "ابدأ القيادة لتسجيل البيانات"
                : "Start driving to record data"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleReset}
          style={{
            backgroundColor: "rgba(255,255,255,0.2)",
            borderRadius: 12,
            padding: 10,
            marginLeft: isRTL ? 0 : 12,
            marginRight: isRTL ? 12 : 0,
          }}
        >
          <RefreshCw size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        {/* Score Card */}
        <View
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 28,
            padding: 28,
            alignItems: "center",
            elevation: 3,
            shadowColor: "#000",
            shadowOpacity: 0.06,
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: "600", color: "#6B7280" }}>
            {t.safetyScore}
          </Text>
          <Text
            style={{
              fontSize: 72,
              fontWeight: "900",
              color: scoreColor,
              marginVertical: 6,
            }}
          >
            {safetyScore}
          </Text>
          <View
            style={{
              backgroundColor: scoreBg,
              paddingHorizontal: 16,
              paddingVertical: 5,
              borderRadius: 20,
            }}
          >
            <Text
              style={{
                color: scoreTxt,
                fontWeight: "800",
                fontSize: 12,
                letterSpacing: 1,
              }}
            >
              {scoreLabel.toUpperCase()}
            </Text>
          </View>
          {drivingEvents.lastEventAt && (
            <Text style={{ color: "#9CA3AF", fontSize: 11, marginTop: 10 }}>
              {language === "ar" ? "آخر حدث: " : "Last event: "}
              {new Date(drivingEvents.lastEventAt).toLocaleTimeString()}
            </Text>
          )}
        </View>

        {/* OBD-II Live Data */}
        {obdConnected && (
          <View
            style={{
              backgroundColor: "#1E3A5F",
              borderRadius: 20,
              padding: 18,
              gap: 14,
            }}
          >
            <Text
              style={{
                color: "#93C5FD",
                fontWeight: "700",
                fontSize: 13,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {language === "ar"
                ? "بيانات OBD-II المباشرة 🚗"
                : "OBD-II Live Data 🚗"}
            </Text>
            <View
              style={{ flexDirection: "row", justifyContent: "space-around" }}
            >
              {[
                {
                  label: t.obdSpeed,
                  value: obdData.speed,
                  unit: t.obdKmh,
                  color: "#60A5FA",
                },
                {
                  label: t.obdRpm,
                  value: obdData.rpm,
                  unit: t.obdRpmUnit,
                  color: "#A78BFA",
                },
                {
                  label: t.obdFuel,
                  value: obdData.fuel,
                  unit: "%",
                  color: "#FB923C",
                },
                {
                  label: t.obdTemp,
                  value: obdData.temp,
                  unit: "°C",
                  color: "#F87171",
                },
              ].map((item, idx) => (
                <View key={idx} style={{ alignItems: "center" }}>
                  <Text
                    style={{
                      color: item.color,
                      fontSize: 11,
                      fontWeight: "600",
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{ color: "#fff", fontSize: 22, fontWeight: "900" }}
                  >
                    {item.value ?? "—"}
                  </Text>
                  <Text style={{ color: "#64748B", fontSize: 10 }}>
                    {item.unit}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Behavior Metrics — real sensor data */}
        <Text
          style={{
            fontSize: 18,
            fontWeight: "800",
            color: "#111827",
            textAlign: isRTL ? "right" : "left",
          }}
        >
          {t.behaviorMetrics}
        </Text>

        <View style={{ gap: 12 }}>
          <MetricCard
            icon={<Zap color="#F59E0B" size={22} />}
            title={t.hardBraking}
            value={`${drivingEvents.hardBrakingEvents} ${t.events}`}
            status={
              drivingEvents.hardBrakingEvents === 0
                ? t.low
                : drivingEvents.hardBrakingEvents <= 3
                  ? t.medium
                  : t.high
            }
            statusColor={
              drivingEvents.hardBrakingEvents === 0
                ? "#10B981"
                : drivingEvents.hardBrakingEvents <= 3
                  ? "#F59E0B"
                  : "#EF4444"
            }
            desc={
              language === "ar"
                ? "تباطؤ مفاجئ مكتشف بالمستشعر"
                : "Sudden decelerations detected by sensor"
            }
            isRTL={isRTL}
          />
          <MetricCard
            icon={<Wind color="#3B82F6" size={22} />}
            title={t.sharpTurns}
            value={`${drivingEvents.sharpTurnEvents} ${t.events}`}
            status={
              drivingEvents.sharpTurnEvents === 0
                ? t.low
                : drivingEvents.sharpTurnEvents <= 3
                  ? t.medium
                  : t.high
            }
            statusColor={
              drivingEvents.sharpTurnEvents === 0
                ? "#10B981"
                : drivingEvents.sharpTurnEvents <= 3
                  ? "#F59E0B"
                  : "#EF4444"
            }
            desc={
              language === "ar"
                ? "منعطفات بقوة جانبية عالية"
                : "High lateral G-force turns detected"
            }
            isRTL={isRTL}
          />
          <MetricCard
            icon={<Activity color="#EF4444" size={22} />}
            title={t.suddenAcceleration}
            value={`${drivingEvents.suddenAccelEvents} ${t.events}`}
            status={
              drivingEvents.suddenAccelEvents === 0
                ? t.low
                : drivingEvents.suddenAccelEvents <= 3
                  ? t.medium
                  : t.high
            }
            statusColor={
              drivingEvents.suddenAccelEvents === 0
                ? "#10B981"
                : drivingEvents.suddenAccelEvents <= 3
                  ? "#F59E0B"
                  : "#EF4444"
            }
            desc={
              language === "ar"
                ? "تسارع مفاجئ مكتشف"
                : "Sudden acceleration detected"
            }
            isRTL={isRTL}
          />
          <MetricCard
            icon={<Navigation color="#8B5CF6" size={22} />}
            title={language === "ar" ? "اكتشافات حوادث" : "Crash Detections"}
            value={`${drivingEvents.crashDetections} ${t.events}`}
            status={drivingEvents.crashDetections === 0 ? t.low : t.high}
            statusColor={
              drivingEvents.crashDetections === 0 ? "#10B981" : "#EF4444"
            }
            desc={
              language === "ar"
                ? "تجاوز عتبة صدمة عالية >2.5G"
                : "High-impact threshold exceeded >2.5G"
            }
            isRTL={isRTL}
          />
        </View>

        {/* Safety Tips */}
        <View
          style={{
            backgroundColor: "#111827",
            borderRadius: 24,
            padding: 22,
            gap: 14,
          }}
        >
          <Text
            style={{
              color: "#EF4444",
              fontSize: 15,
              fontWeight: "800",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            💡 {t.safetyTips}
          </Text>
          {[t.keepSafeDistance, t.avoidSuddenBrakes, t.checkTirePressure].map(
            (tip, idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  gap: 10,
                  alignItems: "flex-start",
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: "#EF4444",
                    marginTop: 6,
                  }}
                />
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 13,
                    flex: 1,
                    lineHeight: 20,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {tip}
                </Text>
              </View>
            ),
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function MetricCard({ icon, title, value, status, desc, statusColor, isRTL }) {
  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 18,
        elevation: 1,
        shadowColor: "#000",
        shadowOpacity: 0.03,
      }}
    >
      <View
        style={{
          flexDirection: isRTL ? "row-reverse" : "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <View
          style={{
            flexDirection: isRTL ? "row-reverse" : "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View
            style={{ backgroundColor: "#F3F4F6", padding: 8, borderRadius: 12 }}
          >
            {icon}
          </View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: "#111827",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {title}
          </Text>
        </View>
        <View
          style={{
            backgroundColor: statusColor + "22",
            paddingHorizontal: 10,
            paddingVertical: 3,
            borderRadius: 10,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: statusColor }}>
            {status}
          </Text>
        </View>
      </View>
      <View
        style={{
          flexDirection: isRTL ? "row-reverse" : "row",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: "#6B7280",
            flex: 1,
            textAlign: isRTL ? "right" : "left",
          }}
        >
          {desc}
        </Text>
        <Text
          style={{
            fontSize: 15,
            fontWeight: "800",
            color: "#111827",
            marginLeft: isRTL ? 0 : 8,
            marginRight: isRTL ? 8 : 0,
          }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
