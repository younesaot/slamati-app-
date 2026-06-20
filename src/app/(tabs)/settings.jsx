import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Globe,
  Bell,
  MapPin,
  Car,
  ChevronRight,
  Wifi,
  WifiOff,
  Gauge,
  Flame,
  Thermometer,
  Zap,
  CheckCircle,
  Info,
  Shield,
  ExternalLink,
  Mail,
  AlertTriangle,
  Play,
  Lock,
  BookOpen,
  LogOut,
  User,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";
import { useTrackingStore } from "../../utils/trackingStore";
import { useAuthStore } from "../../utils/authStore";

const IS_DEV = process.env.NODE_ENV !== "production";

const SCENARIOS = [
  {
    id: "frontal",
    emoji: "💥",
    titleAr: "تصادم أمامي مباشر",
    titleEn: "Frontal Collision",
    descAr: "G-Force: 5.2G | السرعة: 80→0 كم/ساعة",
    descEn: "G-Force: 5.2G | Speed: 80→0 km/h",
    color: "#EF4444",
    bg: "#FEF2F2",
    scenario: {
      type: "crash",
      gForce: 5.2,
      speedBefore: 80,
      speedAfter: 0,
      notes: "Frontal collision",
    },
  },
  {
    id: "rollover",
    emoji: "🔄",
    titleAr: "انقلاب جانبي",
    titleEn: "Vehicle Rollover",
    descAr: "G-Force: 4.8G | X+Y محور",
    descEn: "G-Force: 4.8G | X+Y axis",
    color: "#8B5CF6",
    bg: "#F5F3FF",
    scenario: {
      type: "crash",
      gForce: 4.8,
      speedBefore: 60,
      speedAfter: 0,
      notes: "Rollover",
    },
  },
  {
    id: "rear",
    emoji: "🚗💨",
    titleAr: "اصطدام خلفي",
    titleEn: "Rear-End Crash",
    descAr: "G-Force: 3.5G | السرعة: 50→0 كم/ساعة",
    descEn: "G-Force: 3.5G | Speed: 50→0 km/h",
    color: "#F59E0B",
    bg: "#FFFBEB",
    scenario: {
      type: "crash",
      gForce: 3.5,
      speedBefore: 50,
      speedAfter: 0,
      notes: "Rear-end crash",
    },
  },
  {
    id: "hard_brake",
    emoji: "🛑",
    titleAr: "فرملة طارئة",
    titleEn: "Emergency Hard Brake",
    descAr: "G-Force: 1.8G | حدث فقط (بدون SMS)",
    descEn: "G-Force: 1.8G | No SMS (event only)",
    color: "#3B82F6",
    bg: "#EFF6FF",
    scenario: {
      type: "hard_brake",
      gForce: 1.8,
      speedBefore: 90,
      speedAfter: 5,
      notes: "Hard braking",
    },
  },
  {
    id: "airbag",
    emoji: "🪣",
    titleAr: "انفجار وسادة هوائية",
    titleEn: "Airbag Deployment",
    descAr: "G-Force: 6.0G | أشد حادث",
    descEn: "G-Force: 6.0G | Most severe",
    color: "#DC2626",
    bg: "#FFF1F2",
    scenario: {
      type: "crash",
      gForce: 6.0,
      speedBefore: 100,
      speedAfter: 0,
      notes: "Airbag deployment",
    },
  },
];

function SectionHeader({ title, isRTL }) {
  return (
    <Text
      style={{
        fontSize: 13,
        fontWeight: "700",
        color: "#EF4444",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 8,
        marginTop: 24,
        paddingHorizontal: 20,
        textAlign: isRTL ? "right" : "left",
      }}
    >
      {title}
    </Text>
  );
}

function SettingRow({ icon, title, subtitle, right, isRTL, last }) {
  return (
    <View
      style={{
        flexDirection: isRTL ? "row-reverse" : "row",
        alignItems: "center",
        backgroundColor: "#fff",
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: "#F3F4F6",
        gap: 14,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: "#FEF2F2",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: "600",
            color: "#111827",
            textAlign: isRTL ? "right" : "left",
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontSize: 12,
              color: "#6B7280",
              marginTop: 2,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { language, isRTL, t, setLanguage } = useLanguageStore();
  const { user, logout } = useAuthStore();
  const ar = language === "ar";
  const fr = language === "fr";

  const {
    isTracking,
    setTracking,
    trackingInterval,
    setTrackingInterval,
    obdConnected,
    obdIp,
    obdPort,
    obdData,
    setObdIp,
    setObdPort,
    setObdConnected,
    setObdData,
    notificationsEnabled,
    setNotificationsEnabled,
    crashAlertsEnabled,
    setCrashAlertsEnabled,
    safetyTipsEnabled,
    setSafetyTipsEnabled,
    triggerSimulationScenario,
  } = useTrackingStore();

  const [obdConnecting, setObdConnecting] = useState(false);
  const [showObdDetails, setShowObdDetails] = useState(false);
  const [obdIpInput, setObdIpInput] = useState(obdIp);
  const [obdPortInput, setObdPortInput] = useState(obdPort);
  const [showIntervalPicker, setShowIntervalPicker] = useState(false);
  const [obdError, setObdError] = useState(null);
  const [activeSim, setActiveSim] = useState(null);
  const [versionTaps, setVersionTaps] = useState(0);
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  const versionTapTimer = useRef(null);
  const obdWsRef = useRef(null);
  const obdPollRef = useRef(null);

  const handleVersionTap = useCallback(() => {
    const next = versionTaps + 1;
    setVersionTaps(next);
    clearTimeout(versionTapTimer.current);
    versionTapTimer.current = setTimeout(() => setVersionTaps(0), 2000);
    if (next >= 5) {
      setDemoUnlocked(true);
      setVersionTaps(0);
    }
  }, [versionTaps]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      ar ? "تسجيل الخروج" : fr ? "Déconnexion" : "Sign Out",
      ar
        ? "هل تريد الخروج من حسابك؟"
        : fr
          ? "Voulez-vous vous déconnecter?"
          : "Are you sure you want to sign out?",
      [
        { text: ar ? "إلغاء" : fr ? "Annuler" : "Cancel", style: "cancel" },
        {
          text: ar ? "خروج" : fr ? "Déconnecter" : "Sign Out",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/login");
          },
        },
      ],
    );
  }, [ar, fr, logout, router]);

  const handleLaunchScenario = useCallback(
    (sim) => {
      const isCrash = sim.scenario.type === "crash";
      Alert.alert(
        `${sim.emoji} ${ar ? sim.titleAr : sim.titleEn}`,
        `${ar ? sim.descAr : sim.descEn}\n\n${isCrash ? (ar ? "⏱️ عدّ 10 ثواني + SMS" : "⏱️ 10s countdown + SMS") : ar ? "📊 حدث فقط" : "📊 Event only"}`,
        [
          { text: ar ? "إلغاء" : "Cancel", style: "cancel" },
          {
            text: ar ? "▶ ابدأ" : "▶ Start",
            style: "destructive",
            onPress: () => {
              setActiveSim(sim.id);
              router.navigate("/(tabs)");
              setTimeout(() => {
                triggerSimulationScenario(sim.scenario);
                setTimeout(() => setActiveSim(null), 2000);
              }, 500);
            },
          },
        ],
      );
    },
    [ar, router, triggerSimulationScenario],
  );

  const parseObdHex = useCallback((raw) => {
    const clean = raw.replace(/\s+/g, "").toUpperCase();
    const match = clean.match(/^41([0-9A-F]{2})([0-9A-F]+)/);
    if (!match) return null;
    const pid = match[1],
      data = match[2];
    const A = parseInt(data.substring(0, 2), 16);
    const B = data.length >= 4 ? parseInt(data.substring(2, 4), 16) : 0;
    if (pid === "0D") return { speed: A };
    if (pid === "0C") return { rpm: Math.round((A * 256 + B) / 4) };
    if (pid === "05") return { temp: A - 40 };
    if (pid === "2F") return { fuel: Math.round((A / 255) * 100) };
    return null;
  }, []);

  const sendCmd = useCallback((ws, cmd) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(cmd + "\r");
  }, []);
  const startPolling = useCallback((ws) => {
    const cmds = ["01 0D\r", "01 0C\r", "01 05\r", "01 2F\r"];
    let idx = 0;
    obdPollRef.current = setInterval(() => {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        clearInterval(obdPollRef.current);
        return;
      }
      ws.send(cmds[idx++ % cmds.length]);
    }, 800);
  }, []);

  const handleObdConnect = useCallback(async () => {
    setObdError(null);
    setObdIp(obdIpInput);
    setObdPort(obdPortInput);
    setObdConnecting(true);
    if (obdWsRef.current) {
      obdWsRef.current.close();
      obdWsRef.current = null;
    }
    if (obdPollRef.current) clearInterval(obdPollRef.current);
    try {
      const ws = new WebSocket(`ws://${obdIpInput}:${obdPortInput}`);
      obdWsRef.current = ws;
      const timeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          setObdConnecting(false);
          setObdConnected(false);
          setObdError(ar ? "انتهت مهلة الاتصال." : "Connection timed out.");
        }
      }, 5000);
      ws.onopen = () => {
        clearTimeout(timeout);
        setObdConnecting(false);
        setObdConnected(true);
        setObdError(null);
        sendCmd(ws, "ATZ");
        setTimeout(() => sendCmd(ws, "ATE0"), 500);
        setTimeout(() => sendCmd(ws, "ATL0"), 800);
        setTimeout(() => startPolling(ws), 1200);
      };
      ws.onmessage = (e) => {
        const p = parseObdHex(String(e.data || ""));
        if (p) setObdData(p);
      };
      ws.onerror = () => {
        clearTimeout(timeout);
        setObdConnecting(false);
        setObdConnected(false);
        setObdError(ar ? "فشل الاتصال." : "Connection failed.");
      };
      ws.onclose = () => {
        setObdConnected(false);
        setObdData({ speed: null, rpm: null, fuel: null, temp: null });
        if (obdPollRef.current) clearInterval(obdPollRef.current);
      };
    } catch (e) {
      setObdConnecting(false);
      setObdConnected(false);
      setObdError(e.message);
    }
  }, [obdIpInput, obdPortInput, ar, sendCmd, parseObdHex, startPolling]);

  const handleObdDisconnect = useCallback(() => {
    if (obdWsRef.current) {
      obdWsRef.current.close();
      obdWsRef.current = null;
    }
    if (obdPollRef.current) clearInterval(obdPollRef.current);
    setObdConnected(false);
    setObdData({ speed: null, rpm: null, fuel: null, temp: null });
    setObdError(null);
  }, []);

  const intervals = [
    { label: t.every5sec, value: 5000 },
    { label: t.every10sec, value: 10000 },
    { label: t.every30sec, value: 30000 },
  ];
  const currentIntervalLabel =
    intervals.find((i) => i.value === trackingInterval)?.label || t.every10sec;
  const tapRemaining = Math.max(0, 5 - versionTaps);
  const obdStats = [
    {
      icon: <Gauge size={16} color="#3B82F6" />,
      label: t.obdSpeed,
      value: obdData.speed,
      unit: t.obdKmh,
      color: "#3B82F6",
    },
    {
      icon: <Zap size={16} color="#8B5CF6" />,
      label: t.obdRpm,
      value: obdData.rpm,
      unit: t.obdRpmUnit,
      color: "#8B5CF6",
    },
    {
      icon: <Flame size={16} color="#F97316" />,
      label: t.obdFuel,
      value: obdData.fuel,
      unit: "%",
      color: "#F97316",
    },
    {
      icon: <Thermometer size={16} color="#EF4444" />,
      label: t.obdTemp,
      value: obdData.temp,
      unit: "°C",
      color: "#EF4444",
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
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
          }}
        >
          <Text
            style={{
              fontSize: 28,
              fontWeight: "800",
              color: "#fff",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {t.settingsTitle}
          </Text>
          <Text
            style={{
              color: "#FEE2E2",
              fontSize: 13,
              marginTop: 4,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {t.appDesc}
          </Text>
        </View>

        {/* User Profile */}
        {user && (
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 16,
              backgroundColor: "#fff",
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
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: "#FEE2E2",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <User size={26} color="#EF4444" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "800",
                  color: "#111827",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {user.name || (ar ? "مستخدم سلامتي" : "Salamati User")}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: "#6B7280",
                  marginTop: 2,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {user.phone}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleLogout}
              style={{
                backgroundColor: "#FEF2F2",
                borderRadius: 12,
                padding: 10,
              }}
            >
              <LogOut size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        )}

        {/* Language — 3 options */}
        <SectionHeader title={t.language} isRTL={isRTL} />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <SettingRow
            isRTL={isRTL}
            icon={<Globe size={20} color="#EF4444" />}
            title={t.language}
            subtitle={t.languageDesc}
            last
            right={
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: "#FEF2F2",
                  borderRadius: 24,
                  padding: 3,
                  gap: 2,
                }}
              >
                {[
                  { code: "ar", label: "ع" },
                  { code: "fr", label: "FR" },
                  { code: "en", label: "EN" },
                ].map(({ code, label }) => (
                  <TouchableOpacity
                    key={code}
                    onPress={() => setLanguage(code)}
                  >
                    <View
                      style={{
                        paddingHorizontal: 11,
                        paddingVertical: 6,
                        borderRadius: 20,
                        backgroundColor:
                          language === code ? "#EF4444" : "transparent",
                      }}
                    >
                      <Text
                        style={{
                          color: language === code ? "#fff" : "#6B7280",
                          fontWeight: "700",
                          fontSize: 12,
                        }}
                      >
                        {label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            }
          />
        </View>

        {/* Notifications */}
        <SectionHeader title={t.notifications} isRTL={isRTL} />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <SettingRow
            isRTL={isRTL}
            icon={<Bell size={20} color="#EF4444" />}
            title={t.enableNotifications}
            subtitle={t.notificationsDesc}
            right={
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
                thumbColor={notificationsEnabled ? "#EF4444" : "#9CA3AF"}
              />
            }
          />
          {notificationsEnabled && (
            <>
              <SettingRow
                isRTL={isRTL}
                icon={<Shield size={20} color="#EF4444" />}
                title={t.crashAlerts}
                subtitle={t.crashAlertsDesc}
                right={
                  <Switch
                    value={crashAlertsEnabled}
                    onValueChange={setCrashAlertsEnabled}
                    trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
                    thumbColor={crashAlertsEnabled ? "#EF4444" : "#9CA3AF"}
                  />
                }
              />
              <SettingRow
                isRTL={isRTL}
                icon={<Info size={20} color="#EF4444" />}
                title={t.safetyTipsNotif}
                subtitle={t.safetyTipsDesc}
                last
                right={
                  <Switch
                    value={safetyTipsEnabled}
                    onValueChange={setSafetyTipsEnabled}
                    trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
                    thumbColor={safetyTipsEnabled ? "#EF4444" : "#9CA3AF"}
                  />
                }
              />
            </>
          )}
        </View>

        {/* Tracking */}
        <SectionHeader title={t.tracking} isRTL={isRTL} />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <SettingRow
            isRTL={isRTL}
            icon={<MapPin size={20} color="#EF4444" />}
            title={t.enableTracking}
            subtitle={t.trackingDesc}
            right={
              <Switch
                value={isTracking}
                onValueChange={setTracking}
                trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
                thumbColor={isTracking ? "#EF4444" : "#9CA3AF"}
              />
            }
          />
          {isTracking && (
            <TouchableOpacity
              onPress={() => setShowIntervalPicker(!showIntervalPicker)}
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                paddingHorizontal: 20,
                paddingVertical: 14,
                borderTopWidth: 1,
                borderTopColor: "#F3F4F6",
                gap: 14,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: "#FEF2F2",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Zap size={20} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: "#111827",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {t.trackingInterval}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {currentIntervalLabel}
                </Text>
              </View>
              <ChevronRight
                size={18}
                color="#9CA3AF"
                style={{
                  transform: [
                    { rotate: showIntervalPicker ? "90deg" : "0deg" },
                  ],
                }}
              />
            </TouchableOpacity>
          )}
          {isTracking && showIntervalPicker && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
              {intervals.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => {
                    setTrackingInterval(item.value);
                    setShowIntervalPicker(false);
                  }}
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: 10,
                    backgroundColor:
                      trackingInterval === item.value
                        ? "#FEF2F2"
                        : "transparent",
                    marginBottom: 4,
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color:
                        trackingInterval === item.value ? "#EF4444" : "#374151",
                      fontWeight:
                        trackingInterval === item.value ? "700" : "400",
                    }}
                  >
                    {item.label}
                  </Text>
                  {trackingInterval === item.value && (
                    <CheckCircle size={18} color="#EF4444" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* OBD-II */}
        <SectionHeader title={t.obdTitle} isRTL={isRTL} />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              backgroundColor: "#EFF6FF",
              margin: 12,
              borderRadius: 14,
              padding: 14,
              gap: 6,
            }}
          >
            <Text
              style={{
                fontWeight: "800",
                fontSize: 13,
                color: "#1E40AF",
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {ar
                ? "🧠 كيف يعمل الدونجل مع التطبيق؟"
                : fr
                  ? "🧠 Comment fonctionne le dongle?"
                  : "🧠 How does the dongle work?"}
            </Text>
            {[
              {
                icon: "🔌",
                text: ar
                  ? "الدونجل = جسر (Gateway) — لا نبرمجه"
                  : fr
                    ? "Dongle = passerelle uniquement"
                    : "Dongle = Bridge only (Gateway)",
              },
              {
                icon: "📲",
                text: ar
                  ? "التطبيق يبعث أوامر AT عبر WiFi"
                  : fr
                    ? "L'app envoie des commandes AT via WiFi"
                    : "App sends AT commands via WiFi",
              },
              {
                icon: "⚡",
                text: ar
                  ? "OBD + مستشعر = كشف الحوادث"
                  : fr
                    ? "OBD + capteur = détection d'accidents"
                    : "OBD + sensor = crash detection",
              },
            ].map((item, i) => (
              <View
                key={i}
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  gap: 8,
                  alignItems: "flex-start",
                }}
              >
                <Text style={{ fontSize: 14 }}>{item.icon}</Text>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 12,
                    color: "#1E3A8A",
                    lineHeight: 18,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {item.text}
                </Text>
              </View>
            ))}
          </View>

          <SettingRow
            isRTL={isRTL}
            icon={<Car size={20} color="#EF4444" />}
            title={t.obdTitle}
            subtitle={obdConnected ? t.obdConnected : t.obdDisconnected}
            right={
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: obdConnected ? "#10B981" : "#D1D5DB",
                  }}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: obdConnected ? "#10B981" : "#6B7280",
                  }}
                >
                  {obdConnected ? t.obdConnected : t.obdDisconnected}
                </Text>
              </View>
            }
          />

          <TouchableOpacity
            onPress={() => setShowObdDetails(!showObdDetails)}
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: "#F3F4F6",
            }}
          >
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              {obdConnected ? (
                <Wifi size={16} color="#10B981" />
              ) : (
                <WifiOff size={16} color="#9CA3AF" />
              )}
              <Text
                style={{ fontSize: 14, color: "#EF4444", fontWeight: "600" }}
              >
                {showObdDetails
                  ? ar
                    ? "إخفاء"
                    : fr
                      ? "Masquer"
                      : "Hide"
                  : ar
                    ? "إعداد الاتصال"
                    : fr
                      ? "Config connexion"
                      : "Setup Connection"}
              </Text>
            </View>
            <ChevronRight
              size={16}
              color="#EF4444"
              style={{
                transform: [{ rotate: showObdDetails ? "90deg" : "0deg" }],
              }}
            />
          </TouchableOpacity>

          {showObdDetails && (
            <View style={{ padding: 16, gap: 12 }}>
              <View
                style={{
                  backgroundColor: "#FEF2F2",
                  borderRadius: 12,
                  padding: 12,
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    fontWeight: "700",
                    color: "#991B1B",
                    fontSize: 12,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {t.obdInstructions}
                </Text>
                {[t.obdStep1, t.obdStep2, t.obdStep3, t.obdStep4].map(
                  (step, i) => (
                    <Text
                      key={i}
                      style={{
                        fontSize: 11,
                        color: "#7F1D1D",
                        lineHeight: 17,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {step}
                    </Text>
                  ),
                )}
              </View>
              {[
                {
                  label: t.obdIp,
                  value: obdIpInput,
                  set: setObdIpInput,
                  ph: "192.168.0.10",
                },
                {
                  label: t.obdPort,
                  value: obdPortInput,
                  set: setObdPortInput,
                  ph: "35000",
                },
              ].map((f) => (
                <View key={f.label}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: "#374151",
                      marginBottom: 4,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {f.label}
                  </Text>
                  <TextInput
                    value={f.value}
                    onChangeText={f.set}
                    placeholder={f.ph}
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    style={{
                      backgroundColor: "#F9FAFB",
                      borderWidth: 1,
                      borderColor: "#E5E7EB",
                      borderRadius: 10,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      fontSize: 14,
                      color: "#111827",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  />
                </View>
              ))}
              <TouchableOpacity
                onPress={obdConnected ? handleObdDisconnect : handleObdConnect}
                disabled={obdConnecting}
                style={{
                  backgroundColor: obdConnected ? "#F3F4F6" : "#EF4444",
                  borderRadius: 12,
                  paddingVertical: 13,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {obdConnecting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : obdConnected ? (
                  <WifiOff size={18} color="#EF4444" />
                ) : (
                  <Wifi size={18} color="#fff" />
                )}
                <Text
                  style={{
                    color: obdConnected ? "#EF4444" : "#fff",
                    fontWeight: "800",
                    fontSize: 15,
                  }}
                >
                  {obdConnecting
                    ? t.obdConnecting
                    : obdConnected
                      ? t.obdDisconnect
                      : t.obdConnect}
                </Text>
              </TouchableOpacity>
              {obdError && (
                <View
                  style={{
                    backgroundColor: "#FEF2F2",
                    borderRadius: 10,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: "#FECACA",
                  }}
                >
                  <Text style={{ fontSize: 11, color: "#DC2626" }}>
                    ⚠️ {obdError}
                  </Text>
                </View>
              )}
              {obdConnected && (
                <View
                  style={{
                    backgroundColor: "#F0FDF4",
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                  }}
                >
                  <Text
                    style={{
                      fontWeight: "700",
                      color: "#166534",
                      fontSize: 13,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar
                      ? "بيانات السيارة المباشرة 🚗"
                      : fr
                        ? "Données en direct 🚗"
                        : "Live Vehicle Data 🚗"}
                  </Text>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}
                  >
                    {obdStats.map((item, i) => (
                      <View
                        key={i}
                        style={{
                          width: "47%",
                          backgroundColor: "#fff",
                          borderRadius: 12,
                          padding: 10,
                          gap: 4,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          {item.icon}
                          <Text
                            style={{
                              fontSize: 10,
                              color: "#6B7280",
                              fontWeight: "600",
                            }}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          style={{
                            fontSize: 20,
                            fontWeight: "800",
                            color: item.color,
                          }}
                        >
                          {item.value ?? "—"}
                          <Text style={{ fontSize: 11, color: "#9CA3AF" }}>
                            {" "}
                            {item.unit}
                          </Text>
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Privacy */}
        <SectionHeader
          title={ar ? "الخصوصية" : fr ? "Confidentialité" : "Privacy"}
          isRTL={isRTL}
        />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <TouchableOpacity
            onPress={() =>
              Linking.openURL("https://salamati.vercel.app/privacy")
            }
          >
            <SettingRow
              isRTL={isRTL}
              icon={<Shield size={20} color="#EF4444" />}
              title={
                ar
                  ? "سياسة الخصوصية"
                  : fr
                    ? "Politique de confidentialité"
                    : "Privacy Policy"
              }
              subtitle="salamati.vercel.app"
              last
              right={<ExternalLink size={18} color="#9CA3AF" />}
            />
          </TouchableOpacity>
        </View>

        {/* Support */}
        <SectionHeader
          title={ar ? "الدعم" : fr ? "Support" : "Support"}
          isRTL={isRTL}
        />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            overflow: "hidden",
          }}
        >
          <TouchableOpacity
            onPress={() =>
              Linking.openURL(
                "mailto:support.salamati@gmail.com?subject=Salamati Support",
              )
            }
          >
            <SettingRow
              isRTL={isRTL}
              icon={<Mail size={20} color="#EF4444" />}
              title={
                ar ? "اتصل بنا" : fr ? "Nous contacter" : "Contact Support"
              }
              subtitle="support.salamati@gmail.com"
              last
              right={<ExternalLink size={18} color="#9CA3AF" />}
            />
          </TouchableOpacity>
        </View>

        {/* Disclaimer */}
        <SectionHeader
          title={ar ? "إخلاء المسؤولية" : fr ? "Avertissement" : "Disclaimer"}
          isRTL={isRTL}
        />
        <View
          style={{
            backgroundColor: "#FEF2F2",
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: "#FECACA",
          }}
        >
          <View
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <AlertTriangle size={18} color="#DC2626" />
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#DC2626" }}>
              {ar ? "تنبيه هام" : fr ? "Avis important" : "Important Notice"}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 11,
              color: "#7F1D1D",
              lineHeight: 18,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {ar
              ? "سلامتي أداة مساعدة ولا تُغني عن الطوارئ الرسمية. اتصل دائماً بـ 14 أو 17 أو 1021."
              : fr
                ? "Salamati est un outil d'aide. Appelez toujours le 14, 17 ou 1021 en cas d'accident réel."
                : "Salamati is a supplementary tool. Always call emergency services (14, 17, 1021) in real accidents."}
          </Text>
        </View>

        {/* About — 5-tap unlock */}
        <SectionHeader title={t.about} isRTL={isRTL} />
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 20,
            alignItems: "center",
            gap: 8,
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: "#EF4444",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Shield size={32} color="#fff" />
          </View>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#111827" }}>
            {t.appName}
          </Text>
          <Text style={{ fontSize: 13, color: "#6B7280", textAlign: "center" }}>
            {t.appDesc}
          </Text>
          <TouchableOpacity onPress={handleVersionTap} activeOpacity={0.7}>
            <View
              style={{
                alignItems: "center",
                paddingVertical: 8,
                paddingHorizontal: 24,
                borderRadius: 12,
                backgroundColor: demoUnlocked ? "#DCFCE7" : "#F9FAFB",
                borderWidth: 1,
                borderColor: demoUnlocked ? "#86EFAC" : "#E5E7EB",
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: demoUnlocked ? "#15803D" : "#9CA3AF",
                  fontWeight: demoUnlocked ? "800" : "500",
                }}
              >
                {demoUnlocked
                  ? `🔓 ${ar ? "وضع المطور مفعّل" : "Developer Mode"}`
                  : `${t.version} 1.0.0`}
              </Text>
              {versionTaps > 0 && !demoUnlocked && (
                <Text
                  style={{
                    fontSize: 11,
                    color: "#F59E0B",
                    fontWeight: "700",
                    marginTop: 2,
                  }}
                >
                  {ar
                    ? `${tapRemaining} نقرات للفتح`
                    : `${tapRemaining} more tap${tapRemaining !== 1 ? "s" : ""}`}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Developer Panel — only in dev/staging builds */}
        {IS_DEV && demoUnlocked && (
          <View style={{ marginTop: 8 }}>
            <SectionHeader
              title={ar ? "🔓 لوحة المطور" : "🔓 Dev Panel — Simulation"}
              isRTL={isRTL}
            />
            <View style={{ marginHorizontal: 16, gap: 10 }}>
              <View
                style={{
                  backgroundColor: "#1C1C1E",
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1.5,
                  borderColor: "#EF4444",
                }}
              >
                <Text
                  style={{
                    color: "#fff",
                    fontWeight: "900",
                    fontSize: 15,
                    marginBottom: 4,
                  }}
                >
                  🎭{" "}
                  {ar ? "اختر سيناريو المحاكاة" : "Choose Simulation Scenario"}
                </Text>
                <Text
                  style={{ color: "#9CA3AF", fontSize: 11, lineHeight: 16 }}
                >
                  {ar
                    ? "للعرض أمام لجنة التحكيم فقط. مخفي في الإنتاج."
                    : "For judge demo only. Hidden in production builds."}
                </Text>
              </View>

              {SCENARIOS.map((sim) => (
                <View
                  key={sim.id}
                  style={{
                    backgroundColor: sim.bg,
                    borderRadius: 18,
                    padding: 16,
                    borderWidth: 1.5,
                    borderColor: sim.color + "40",
                  }}
                >
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      alignItems: "center",
                      gap: 12,
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        backgroundColor: sim.color + "20",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ fontSize: 24 }}>{sim.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "900",
                          color: "#111827",
                          textAlign: isRTL ? "right" : "left",
                        }}
                      >
                        {ar ? sim.titleAr : sim.titleEn}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          color: sim.color,
                          fontWeight: "600",
                          marginTop: 2,
                          textAlign: isRTL ? "right" : "left",
                        }}
                      >
                        {ar ? sim.descAr : sim.descEn}
                      </Text>
                    </View>
                  </View>
                  <View style={{ gap: 4, marginBottom: 10 }}>
                    {[
                      {
                        icon: "⚡",
                        text: ar
                          ? `G-Force: ${sim.scenario.gForce}G`
                          : `G-Force: ${sim.scenario.gForce}G`,
                      },
                      {
                        icon: "🚗",
                        text: ar
                          ? `السرعة: ${sim.scenario.speedBefore}→${sim.scenario.speedAfter} كم/س`
                          : `Speed: ${sim.scenario.speedBefore}→${sim.scenario.speedAfter} km/h`,
                      },
                      {
                        icon: sim.scenario.type === "crash" ? "⏱️" : "📊",
                        text:
                          sim.scenario.type === "crash"
                            ? ar
                              ? "عدّ 10 ثواني + SMS"
                              : "10s countdown + SMS"
                            : ar
                              ? "حدث فقط (بدون SMS)"
                              : "Event only (no SMS)",
                      },
                    ].map((item, i) => (
                      <View
                        key={i}
                        style={{
                          flexDirection: isRTL ? "row-reverse" : "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Text style={{ fontSize: 12 }}>{item.icon}</Text>
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#374151",
                            flex: 1,
                            textAlign: isRTL ? "right" : "left",
                          }}
                        >
                          {item.text}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <TouchableOpacity
                    onPress={() => handleLaunchScenario(sim)}
                    disabled={activeSim !== null}
                    style={{
                      backgroundColor: sim.color,
                      borderRadius: 12,
                      paddingVertical: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      opacity: activeSim && activeSim !== sim.id ? 0.4 : 1,
                    }}
                  >
                    {activeSim === sim.id ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Play size={16} color="#fff" fill="#fff" />
                    )}
                    <Text
                      style={{ color: "#fff", fontWeight: "900", fontSize: 14 }}
                    >
                      {activeSim === sim.id
                        ? ar
                          ? "جارٍ التشغيل..."
                          : "Running..."
                        : ar
                          ? `▶ ابدأ: ${sim.titleAr}`
                          : `▶ ${sim.titleEn}`}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}

              <TouchableOpacity
                onPress={() => router.navigate("/(tabs)/obd-guide")}
                style={{
                  backgroundColor: "#EFF6FF",
                  borderRadius: 16,
                  padding: 14,
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 12,
                  borderWidth: 1,
                  borderColor: "#BFDBFE",
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "#DBEAFE",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <BookOpen size={20} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontWeight: "800",
                      fontSize: 14,
                      color: "#1E40AF",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "📦 دليل دونجل OBD-II" : "📦 OBD-II Dongle Guide"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      color: "#3B82F6",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar
                      ? "خطوات التوصيل التفصيلية"
                      : "Detailed connection steps"}
                  </Text>
                </View>
                <ChevronRight size={16} color="#3B82F6" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setDemoUnlocked(false);
                  setVersionTaps(0);
                  setActiveSim(null);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 14,
                }}
              >
                <Lock size={14} color="#9CA3AF" />
                <Text style={{ color: "#9CA3AF", fontSize: 12 }}>
                  {ar ? "إغلاق لوحة المطور" : "Lock Developer Panel"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
