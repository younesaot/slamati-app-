/**
 * OBD-II Dongle — Complete Build & Programming Guide
 * Shows how to build your own ELM327 WiFi dongle AND
 * how to buy a ready-made one and connect it.
 */
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Cpu,
  Wifi,
  Wrench,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  Zap,
  Code,
  Package,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";

function Section({ icon, title, color, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={{ marginBottom: 14 }}>
      <TouchableOpacity
        onPress={() => setOpen(!open)}
        style={{
          backgroundColor: "#fff",
          borderRadius: 16,
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          elevation: 2,
          shadowColor: "#000",
          shadowOpacity: 0.05,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: color + "22",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {icon}
        </View>
        <Text
          style={{ flex: 1, fontSize: 15, fontWeight: "700", color: "#111827" }}
        >
          {title}
        </Text>
        {open ? (
          <ChevronUp size={18} color="#6B7280" />
        ) : (
          <ChevronDown size={18} color="#6B7280" />
        )}
      </TouchableOpacity>
      {open && (
        <View
          style={{
            backgroundColor: "#F9FAFB",
            borderRadius: 16,
            padding: 16,
            marginTop: 4,
            borderWidth: 1,
            borderColor: "#E5E7EB",
          }}
        >
          {children}
        </View>
      )}
    </View>
  );
}

function Step({ num, text, color = "#EF4444" }) {
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 12,
        marginBottom: 10,
        alignItems: "flex-start",
      }}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: color,
          justifyContent: "center",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>
          {num}
        </Text>
      </View>
      <Text style={{ flex: 1, fontSize: 13, color: "#374151", lineHeight: 20 }}>
        {text}
      </Text>
    </View>
  );
}

function CodeBlock({ code }) {
  return (
    <View
      style={{
        backgroundColor: "#1E293B",
        borderRadius: 10,
        padding: 12,
        marginVertical: 8,
      }}
    >
      <Text
        style={{
          fontFamily: "monospace",
          fontSize: 11,
          color: "#94A3B8",
          lineHeight: 18,
        }}
      >
        {code}
      </Text>
    </View>
  );
}

function Tag({ text, color }) {
  return (
    <View
      style={{
        backgroundColor: color + "22",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 8,
        alignSelf: "flex-start",
        marginBottom: 6,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color }}>{text}</Text>
    </View>
  );
}

export default function ObdGuideScreen() {
  const insets = useSafeAreaInsets();
  const { isRTL, language } = useLanguageStore();
  const ar = language === "ar";

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={{
            backgroundColor: "#1E3A5F",
            paddingTop: insets.top + 10,
            paddingBottom: 28,
            paddingHorizontal: 24,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: "#3B82F6",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 14,
            }}
          >
            <Cpu size={30} color="#fff" />
          </View>
          <Text
            style={{
              fontSize: 26,
              fontWeight: "900",
              color: "#fff",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {ar ? "دليل دنجل OBD-II" : "OBD-II Dongle Guide"}
          </Text>
          <Text
            style={{
              color: "#93C5FD",
              fontSize: 13,
              marginTop: 6,
              lineHeight: 20,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {ar
              ? "اصنع دنجلك الخاص أو اشترِ جاهزاً — خطوة بخطوة"
              : "Build your own or buy ready-made — step by step"}
          </Text>
        </View>

        <View style={{ padding: 16 }}>
          {/* ─── Architecture Card ─── */}
          <View
            style={{
              backgroundColor: "#1E3A5F",
              borderRadius: 20,
              padding: 18,
              marginBottom: 18,
              gap: 10,
            }}
          >
            <Text
              style={{
                color: "#93C5FD",
                fontWeight: "900",
                fontSize: 15,
                marginBottom: 4,
              }}
            >
              🧠 {ar ? "المبدأ التقني الأساسي" : "Core Technical Principle"}
            </Text>
            {[
              {
                icon: "🔌",
                title: ar
                  ? "الدونجل = جسر فقط (Gateway)"
                  : "Dongle = Bridge only (Gateway)",
                desc: ar
                  ? "الدونجل لا نبرمجه ولا نعدّل فيه. يُباع جاهزاً من المصنع بـ Firmware مقفول ونعمل معه كما هو."
                  : "We never program or modify the dongle. It's sold factory-ready with locked firmware — we use it as-is.",
              },
              {
                icon: "📲",
                title: ar
                  ? "التطبيق = العقل والذكاء"
                  : "App = All the Intelligence",
                desc: ar
                  ? "التطبيق يبعث أوامر AT/PID قياسية للدونجل عبر WiFi، يستقبل الردود بصيغة Hex، ويحوّلها لأرقام (سرعة، RPM، حرارة...)."
                  : "The app sends standard AT/PID commands to the dongle via WiFi, receives Hex responses, and converts them to speed, RPM, temp...",
              },
              {
                icon: "⚡",
                title: ar
                  ? "الكشف عن الحوادث = تطبيقنا فقط"
                  : "Crash Detection = Our App Only",
                desc: ar
                  ? "الكود تاعنا يربط بيانات OBD (السرعة من الدونجل) مع حساس التسارع (Accelerometer) في الهاتف. إذا G-Force تجاوز 3G والسرعة طاحت لـ 0 = كراش."
                  : "Our code combines OBD speed data (from dongle) + phone Accelerometer. If G-Force > 3G AND speed drops to 0 = crash detected.",
              },
              {
                icon: "✅",
                title: ar
                  ? "أي دونجل ELM327 يتوافق"
                  : "Any ELM327 dongle works",
                desc: ar
                  ? "الزبون يشري دونجل عادي بأقل من 10 دولار من أي سوق — والتطبيق يخدم معه مباشرة."
                  : "Customers buy any standard dongle for under $10 from any market — the app works with it directly.",
              },
            ].map((item, i) => (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  gap: 10,
                  alignItems: "flex-start",
                }}
              >
                <Text style={{ fontSize: 18, marginTop: 1 }}>{item.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: "800",
                      fontSize: 12,
                      marginBottom: 2,
                    }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={{ color: "#93C5FD", fontSize: 11, lineHeight: 16 }}
                  >
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* ─── OPTION A: Buy Ready-Made ─── */}
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: "#111827",
              marginBottom: 10,
              marginTop: 8,
            }}
          >
            {ar
              ? "⚡ الطريقة الأسهل — شراء جاهز"
              : "⚡ Easiest — Buy Ready-Made"}
          </Text>

          <Section
            icon={<ShoppingCart size={20} color="#10B981" />}
            title={
              ar
                ? "شراء دنجل ELM327 WiFi جاهز"
                : "Buy a ready ELM327 WiFi dongle"
            }
            color="#10B981"
            defaultOpen
          >
            <Tag
              text={ar ? "موصى به للمبتدئين" : "Recommended for beginners"}
              color="#10B981"
            />
            <Text
              style={{
                fontSize: 13,
                color: "#374151",
                lineHeight: 20,
                marginBottom: 10,
              }}
            >
              {ar
                ? "أفضل دنجل للاستخدام مع هذا التطبيق هو ELM327 WiFi (v1.5 أو أعلى). يتصل بمنفذ OBD-II في السيارة ويرسل البيانات عبر WiFi."
                : "The best dongle for this app is an ELM327 WiFi (v1.5 or higher). It plugs into your car's OBD-II port and broadcasts data over WiFi."}
            </Text>

            <View style={{ gap: 8, marginBottom: 14 }}>
              {[
                {
                  site: "Amazon",
                  q: "ELM327 WiFi OBD2 scanner v1.5",
                  color: "#F59E0B",
                },
                {
                  site: "AliExpress",
                  q: "ELM327 WiFi OBD2 v1.5",
                  color: "#EF4444",
                },
              ].map((item) => (
                <TouchableOpacity
                  key={item.site}
                  onPress={() =>
                    Linking.openURL(
                      `https://www.${item.site.toLowerCase()}.com/s?k=${encodeURIComponent(item.q)}`,
                    )
                  }
                  style={{
                    backgroundColor: item.color + "11",
                    borderRadius: 10,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    borderWidth: 1,
                    borderColor: item.color + "33",
                  }}
                >
                  <ShoppingCart size={16} color={item.color} />
                  <Text
                    style={{
                      flex: 1,
                      color: item.color,
                      fontWeight: "700",
                      fontSize: 13,
                    }}
                  >
                    {ar ? `ابحث على ${item.site}` : `Search on ${item.site}`}
                  </Text>
                  <ExternalLink size={14} color={item.color} />
                </TouchableOpacity>
              ))}
            </View>

            <View
              style={{
                backgroundColor: "#ECFDF5",
                borderRadius: 12,
                padding: 12,
              }}
            >
              <Text
                style={{
                  fontWeight: "700",
                  color: "#166534",
                  fontSize: 13,
                  marginBottom: 6,
                }}
              >
                {ar ? "✅ تأكد من المواصفات:" : "✅ Check these specs:"}
              </Text>
              {[
                ar
                  ? "ELM327 v1.5 أو أعلى (تجنب v2.1 المقلّد)"
                  : "ELM327 v1.5 or higher (avoid fake v2.1)",
                ar
                  ? "WiFi وليس Bluetooth (للتوافق مع iOS)"
                  : "WiFi not Bluetooth (for iOS compatibility)",
                ar
                  ? "البروتوكول: WebSocket أو TCP على بورت 35000"
                  : "Protocol: WebSocket or TCP on port 35000",
                ar ? "السعر المعقول: 5–15 دولار" : "Reasonable price: $5–15",
              ].map((item, i) => (
                <View
                  key={i}
                  style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}
                >
                  <CheckCircle
                    size={14}
                    color="#10B981"
                    style={{ marginTop: 2 }}
                  />
                  <Text style={{ fontSize: 12, color: "#374151", flex: 1 }}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </Section>

          <Section
            icon={<Wifi size={20} color="#3B82F6" />}
            title={
              ar
                ? "كيفية الاتصال بالدنجل الجاهز"
                : "How to connect the ready dongle"
            }
            color="#3B82F6"
          >
            <Step
              num="1"
              text={
                ar
                  ? "أدخل الدنجل في منفذ OBD-II في السيارة (عادةً أسفل لوح الأجهزة على يسار السائق)"
                  : "Plug the dongle into the OBD-II port (usually under the dashboard on driver's left)"
              }
            />
            <Step
              num="2"
              text={
                ar
                  ? "أشعل السيارة (وضع ON أو تشغيل المحرك)"
                  : "Turn on the car (ON position or start the engine)"
              }
            />
            <Step
              num="3"
              text={
                ar
                  ? "انتظر 10 ثوانٍ حتى يضيء مؤشر الدنجل"
                  : "Wait 10 seconds for the dongle LED to light up"
              }
            />
            <Step
              num="4"
              text={
                ar
                  ? "في هاتفك: الإعدادات ← WiFi ← اتصل بشبكة الدنجل (مثل: WIFI_OBD2 أو OBDLink)"
                  : 'On your phone: Settings → WiFi → connect to dongle network (e.g. "WIFI_OBD2" or "OBDLink")'
              }
            />
            <Step
              num="5"
              text={
                ar
                  ? "في تطبيق سلامتي: الإعدادات ← OBD-II ← أدخل IP الدنجل (عادةً 192.168.0.10) والمنفذ 35000 ← اضغط ربط"
                  : "In Salamati app: Settings → OBD-II → Enter dongle IP (usually 192.168.0.10) and port 35000 → tap Connect"
              }
            />

            <View
              style={{
                backgroundColor: "#FEF3C7",
                borderRadius: 10,
                padding: 10,
                marginTop: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: "#92400E" }}>
                {ar
                  ? "⚠️ ملاحظة: بعد الاتصال بـ WiFi الدنجل، لن يكون لديك إنترنت. هذا طبيعي — التطبيق يعمل محلياً مع الدنجل."
                  : "⚠️ Note: After connecting to the dongle WiFi, you won't have internet. This is normal — the app communicates locally with the dongle."}
              </Text>
            </View>
          </Section>

          {/* ─── OPTION B: Build Your Own ─── */}
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: "#111827",
              marginBottom: 10,
              marginTop: 16,
            }}
          >
            {ar
              ? "🔧 الطريقة المتقدمة — اصنع دنجلك"
              : "🔧 Advanced — Build Your Own Dongle"}
          </Text>

          <Section
            icon={<Package size={20} color="#8B5CF6" />}
            title={
              ar ? "قطع الإلكترونيات المطلوبة" : "Required Electronic Parts"
            }
            color="#8B5CF6"
          >
            <Tag
              text={
                ar
                  ? "سعر المشروع الكلي: ~20-30 دولار"
                  : "Total project cost: ~$20-30"
              }
              color="#8B5CF6"
            />
            <View style={{ gap: 8, marginTop: 6 }}>
              {[
                {
                  part: "ESP32 DevKit",
                  desc: ar
                    ? "المتحكم الرئيسي + WiFi مدمج"
                    : "Main controller + built-in WiFi",
                  price: "~$4",
                },
                {
                  part: "ELM327 IC chip",
                  desc: ar
                    ? "رقاقة OBD-II للتواصل مع السيارة"
                    : "OBD-II chip for car communication",
                  price: "~$3",
                },
                {
                  part: "MCP2515 + TJA1050",
                  desc: ar
                    ? "متحكم CAN Bus + مستقبل إشارة"
                    : "CAN Bus controller + transceiver",
                  price: "~$3",
                },
                {
                  part: ar
                    ? "موصل OBD-II أنثى 16-دبوس"
                    : "OBD-II female 16-pin connector",
                  desc: ar
                    ? "للتوصيل بمنفذ السيارة"
                    : "To plug into the car port",
                  price: "~$2",
                },
                {
                  part: ar
                    ? "لوحة PCB صغيرة + لحام"
                    : "Small PCB board + soldering",
                  desc: ar ? "لتثبيت الدوائر" : "To mount the circuits",
                  price: "~$5",
                },
                {
                  part: ar
                    ? "مثبت جهد 5V → 3.3V"
                    : "5V → 3.3V voltage regulator",
                  desc: "AMS1117-3.3",
                  price: "~$1",
                },
              ].map((item, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: 10,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontWeight: "700",
                        fontSize: 13,
                        color: "#111827",
                      }}
                    >
                      {item.part}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#6B7280" }}>
                      {item.desc}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: "700",
                      color: "#8B5CF6",
                      fontSize: 13,
                    }}
                  >
                    {item.price}
                  </Text>
                </View>
              ))}
            </View>
          </Section>

          <Section
            icon={<Zap size={20} color="#F59E0B" />}
            title={ar ? "مخطط التوصيل (Wiring)" : "Wiring Diagram"}
            color="#F59E0B"
          >
            <Text
              style={{
                fontSize: 13,
                color: "#374151",
                marginBottom: 10,
                lineHeight: 20,
              }}
            >
              {ar
                ? "اربط القطع كما يلي:"
                : "Connect the components as follows:"}
            </Text>

            <CodeBlock
              code={`OBD-II Connector (16-pin):
  Pin 4  → GND (Ground)
  Pin 16 → +12V Battery

MCP2515 → ESP32:
  VCC  → 3.3V
  GND  → GND
  CS   → GPIO5
  SCK  → GPIO18
  MOSI → GPIO23
  MISO → GPIO19
  INT  → GPIO4

MCP2515 → TJA1050:
  TX → RXD
  RX → TXD

TJA1050 → OBD-II:
  CANH → Pin 6 (CAN High)
  CANL → Pin 14 (CAN Low)

Voltage Regulator:
  IN  → 12V from OBD Pin 16
  OUT → 3.3V → ESP32 3V3 pin
  GND → Common GND`}
            />

            <View
              style={{
                backgroundColor: "#FEF3C7",
                borderRadius: 10,
                padding: 10,
              }}
            >
              <Text style={{ fontSize: 12, color: "#92400E" }}>
                {ar
                  ? "⚠️ احرص على فصل الكهرباء قبل التوصيل. تأكد من القطبية الصحيحة."
                  : "⚠️ Disconnect power before wiring. Verify correct polarity."}
              </Text>
            </View>
          </Section>

          <Section
            icon={<Code size={20} color="#EF4444" />}
            title={
              ar
                ? "كود البرمجة (Arduino/ESP32)"
                : "Programming Code (Arduino/ESP32)"
            }
            color="#EF4444"
          >
            <Text
              style={{
                fontSize: 13,
                color: "#374151",
                marginBottom: 8,
                lineHeight: 20,
              }}
            >
              {ar
                ? "ثبّت Arduino IDE، أضف ESP32 board support، ثم ارفع هذا الكود:"
                : "Install Arduino IDE, add ESP32 board support, then upload this code:"}
            </Text>

            <TouchableOpacity
              onPress={() =>
                Linking.openURL("https://www.arduino.cc/en/software")
              }
              style={{
                backgroundColor: "#EFF6FF",
                borderRadius: 10,
                padding: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: "#BFDBFE",
              }}
            >
              <ExternalLink size={14} color="#3B82F6" />
              <Text
                style={{ color: "#3B82F6", fontWeight: "700", fontSize: 13 }}
              >
                {ar ? "تحميل Arduino IDE" : "Download Arduino IDE"}
              </Text>
            </TouchableOpacity>

            <CodeBlock
              code={`#include <WiFi.h>
#include <WebSocketsServer.h>
#include <SPI.h>
#include <mcp2515.h>

// WiFi hotspot settings
const char* SSID     = "OBD-SALAMATI";
const char* PASSWORD = "12345678";
const int   WS_PORT  = 35000;

WebSocketsServer webSocket(WS_PORT);
MCP2515 mcp2515(5); // CS pin = GPIO5

struct can_frame canMsg;

void setup() {
  Serial.begin(115200);

  // Start WiFi hotspot
  WiFi.softAP(SSID, PASSWORD);
  Serial.println("WiFi started: " + String(SSID));
  Serial.println("IP: " + WiFi.softAPIP().toString());

  // Start WebSocket server
  webSocket.begin();
  webSocket.onEvent(onWebSocketEvent);
  Serial.println("WebSocket on port " + String(WS_PORT));

  // Init CAN bus at 500Kbps (standard OBD-II)
  mcp2515.reset();
  mcp2515.setBitrate(CAN_500KBPS, MCP_8MHZ);
  mcp2515.setNormalMode();
  Serial.println("CAN bus ready");
}

void loop() {
  webSocket.loop();

  // Read incoming CAN frames (OBD responses)
  if (mcp2515.readMessage(&canMsg) == MCP2515::ERROR_OK) {
    if (canMsg.can_id == 0x7E8) { // ECU response ID
      parseAndBroadcast(canMsg);
    }
  }
}

// Send OBD-II PID request via CAN
void sendPID(uint8_t pid) {
  struct can_frame req;
  req.can_id  = 0x7DF; // Broadcast to all ECUs
  req.can_dlc = 8;
  req.data[0] = 0x02;  // 2 data bytes
  req.data[1] = 0x01;  // Mode 01 (live data)
  req.data[2] = pid;   // PID number
  for (int i = 3; i < 8; i++) req.data[i] = 0x55;
  mcp2515.sendMessage(&req);
}

// Parse ECU response and broadcast as ELM327 format
void parseAndBroadcast(struct can_frame& f) {
  if (f.data[1] != 0x41) return; // Not a mode 01 response
  uint8_t pid = f.data[2];
  uint8_t A   = f.data[3];
  uint8_t B   = f.data[4];

  char buf[32];
  // Format: "41 XX YY ZZ" (ELM327 compatible)
  sprintf(buf, "41 %02X %02X %02X\\r", pid, A, B);
  webSocket.broadcastTXT(buf);
}

// Poll PIDs every 200ms per PID
unsigned long lastPoll = 0;
uint8_t pidIdx = 0;
uint8_t pids[] = {0x0D, 0x0C, 0x05, 0x2F};

void onWebSocketEvent(uint8_t num, WStype_t type,
                      uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    Serial.printf("Client #%u connected\\n", num);
    // Start polling loop
    if (millis() - lastPoll > 200) {
      sendPID(pids[pidIdx % 4]);
      pidIdx++;
      lastPoll = millis();
    }
  }
  if (type == WStype_TEXT) {
    // Handle AT commands from app
    String cmd = String((char*)payload);
    cmd.trim();
    if (cmd == "ATZ")  webSocket.sendTXT(num, "ELM327 v1.5\\r\\r>");
    if (cmd == "ATE0") webSocket.sendTXT(num, "OK\\r\\r>");
    if (cmd == "ATL0") webSocket.sendTXT(num, "OK\\r\\r>");
  }
}`}
            />

            <Text
              style={{
                fontSize: 12,
                color: "#6B7280",
                marginTop: 6,
                lineHeight: 18,
              }}
            >
              {ar
                ? "المكتبات المطلوبة: WebSockets (Markus Sattler) + arduino-mcp2515. ثبّتهما من Library Manager."
                : "Required libraries: WebSockets (Markus Sattler) + arduino-mcp2515. Install via Library Manager."}
            </Text>

            <View
              style={{
                backgroundColor: "#ECFDF5",
                borderRadius: 10,
                padding: 10,
                marginTop: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: "#166534", lineHeight: 18 }}>
                {ar
                  ? "✅ بعد الرفع: شبكة WiFi اسمها 'OBD-SALAMATI' ستظهر في هاتفك. اتصل بها ثم في تطبيق سلامتي أدخل IP: 192.168.4.1 والمنفذ: 35000"
                  : "✅ After upload: A WiFi network 'OBD-SALAMATI' will appear on your phone. Connect to it, then in Salamati app enter IP: 192.168.4.1 Port: 35000"}
              </Text>
            </View>
          </Section>

          <Section
            icon={<Wrench size={20} color="#6366F1" />}
            title={
              ar
                ? "PIDs المدعومة — بيانات السيارة"
                : "Supported PIDs — Vehicle Data"
            }
            color="#6366F1"
          >
            <View style={{ gap: 8 }}>
              {[
                {
                  pid: "0x0D",
                  name: ar ? "السرعة" : "Vehicle Speed",
                  formula: "A km/h",
                  example: "60 km/h",
                },
                {
                  pid: "0x0C",
                  name: ar ? "دورات المحرك" : "Engine RPM",
                  formula: "(A×256+B)/4 RPM",
                  example: "2000 RPM",
                },
                {
                  pid: "0x05",
                  name: ar ? "حرارة المحرك" : "Engine Temp",
                  formula: "A - 40 °C",
                  example: "90 °C",
                },
                {
                  pid: "0x2F",
                  name: ar ? "مستوى الوقود" : "Fuel Level",
                  formula: "(A/255)×100 %",
                  example: "75 %",
                },
                {
                  pid: "0x04",
                  name: ar ? "حمل المحرك" : "Engine Load",
                  formula: "(A/255)×100 %",
                  example: "40 %",
                },
                {
                  pid: "0x0F",
                  name: ar ? "حرارة الهواء" : "Intake Temp",
                  formula: "A - 40 °C",
                  example: "25 °C",
                },
                {
                  pid: "0x11",
                  name: ar ? "موضع الخانق" : "Throttle",
                  formula: "(A/255)×100 %",
                  example: "20 %",
                },
              ].map((item) => (
                <View
                  key={item.pid}
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: 10,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "monospace",
                        fontSize: 12,
                        fontWeight: "700",
                        color: "#6366F1",
                        backgroundColor: "#EEF2FF",
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 4,
                      }}
                    >
                      {item.pid}
                    </Text>
                    <Text
                      style={{
                        fontWeight: "700",
                        fontSize: 13,
                        color: "#111827",
                      }}
                    >
                      {item.name}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: "#6B7280" }}>
                    Formula: {item.formula} • Ex: {item.example}
                  </Text>
                </View>
              ))}
            </View>
          </Section>

          <Section
            icon={<AlertTriangle size={20} color="#F59E0B" />}
            title={ar ? "حل المشاكل الشائعة" : "Common Troubleshooting"}
            color="#F59E0B"
          >
            {[
              {
                problem: ar ? "لا يتصل التطبيق" : "App won't connect",
                solution: ar
                  ? "تأكد أن الهاتف على WiFi الدنجل وليس شبكتك العادية. الـ IP قد يكون 192.168.0.10 أو 192.168.4.1 حسب الدنجل."
                  : "Ensure phone is on dongle WiFi, not your regular network. IP may be 192.168.0.10 or 192.168.4.1 depending on dongle.",
              },
              {
                problem: ar ? "البيانات لا تظهر" : "No data showing",
                solution: ar
                  ? "بعض السيارات تحتاج وقت تهيئة. انتظر 30 ثانية بعد تشغيل المحرك قبل الاتصال."
                  : "Some cars need init time. Wait 30 seconds after engine start before connecting.",
              },
              {
                problem: ar ? "الدنجل غير متوافق" : "Dongle incompatible",
                solution: ar
                  ? "تجنب دنجلات ELM327 v2.1 الصينية المقلدة — اشتري v1.5 من بائع موثوق."
                  : "Avoid cheap Chinese ELM327 v2.1 fakes — buy v1.5 from a reputable seller.",
              },
              {
                problem: ar ? "سيارة كهربائية أو هجينة" : "Electric/hybrid car",
                solution: ar
                  ? "بعض السيارات الكهربائية لا تدعم OBD-II القياسي. تحقق من دليل السيارة."
                  : "Some EVs don't support standard OBD-II. Check your car's manual.",
              },
            ].map((item, i) => (
              <View key={i} style={{ marginBottom: 12 }}>
                <Text
                  style={{
                    fontWeight: "700",
                    color: "#92400E",
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  ❓ {item.problem}
                </Text>
                <Text
                  style={{ fontSize: 12, color: "#374151", lineHeight: 18 }}
                >
                  → {item.solution}
                </Text>
              </View>
            ))}
          </Section>
        </View>
      </ScrollView>
    </View>
  );
}
