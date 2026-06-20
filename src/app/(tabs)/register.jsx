/**
 * Register as Service Provider — Salamati Mobile
 * Mirrors the web /register page for mechanics, gas stations, tow trucks
 * This page exists on the web but was missing on mobile
 */
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Wrench,
  Fuel,
  Truck,
  CheckCircle,
  ChevronRight,
  MapPin,
  Phone,
  User,
  AlignLeft,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";
import { authFetch } from "../../utils/authStore";

const CATEGORIES = [
  {
    id: "mechanic",
    icon: Wrench,
    color: "#3B82F6",
    labelAr: "ورشة ميكانيك",
    labelEn: "Mechanic",
  },
  {
    id: "gas",
    icon: Fuel,
    color: "#F59E0B",
    labelAr: "محطة وقود",
    labelEn: "Gas Station",
  },
  {
    id: "tow",
    icon: Truck,
    color: "#6366F1",
    labelAr: "سطحة",
    labelEn: "Tow Truck",
  },
];

const PLANS = [
  {
    id: "free",
    labelAr: "مجاني",
    labelEn: "Free",
    price: "0 دج",
    color: "#6B7280",
    features: ["ظهور في الخريطة", "3 مراجعات"],
  },
  {
    id: "basic",
    labelAr: "أساسي",
    labelEn: "Basic",
    price: "2000 دج/شهر",
    color: "#3B82F6",
    features: ["أولوية في البحث", "شارة موثّق", "10 مراجعات"],
  },
  {
    id: "premium",
    labelAr: "مميّز",
    labelEn: "Premium",
    price: "5000 دج/شهر",
    color: "#EF4444",
    features: ["صدارة الخريطة", "إعلان على التطبيق", "مراجعات غير محدودة"],
  },
];

export default function RegisterProviderScreen() {
  const insets = useSafeAreaInsets();
  const { language, isRTL } = useLanguageStore();
  const ar = language === "ar";

  const [category, setCategory] = useState(null);
  const [plan, setPlan] = useState("free");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!category) {
      setError(ar ? "اختر نوع الخدمة" : "Select a category");
      return;
    }
    if (!name || !phone) {
      setError(ar ? "أدخل الاسم ورقم الهاتف" : "Enter name and phone");
      return;
    }
    if (plan !== "free" && !paymentRef) {
      setError(ar ? "أدخل رقم عملية التحويل" : "Enter payment transaction ID");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/providers", {
        method: "POST",
        body: JSON.stringify({
          name,
          phone,
          category,
          address,
          description,
          subscription_plan: plan,
          payment_notes: paymentRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F0FDF4",
          justifyContent: "center",
          alignItems: "center",
          padding: 32,
        }}
      >
        <CheckCircle size={80} color="#10B981" strokeWidth={1.5} />
        <Text
          style={{
            fontSize: 26,
            fontWeight: "900",
            color: "#064E3B",
            marginTop: 24,
            textAlign: "center",
          }}
        >
          {ar ? "تم التسجيل! ✅" : "Registered! ✅"}
        </Text>
        <Text
          style={{
            fontSize: 15,
            color: "#065F46",
            marginTop: 12,
            textAlign: "center",
            lineHeight: 24,
          }}
        >
          {ar
            ? "سيراجع الفريق طلبك خلال 24-48 ساعة. ستظهر خدمتك على الخريطة بعد الموافقة."
            : "Our team will review your request within 24-48 hours. Your service will appear on the map after approval."}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={{
            backgroundColor: "#1D4ED8",
            paddingTop: insets.top + 10,
            paddingBottom: 28,
            paddingHorizontal: 24,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <Text
            style={{
              fontSize: 26,
              fontWeight: "900",
              color: "#fff",
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {ar ? "سجّل خدمتك 🔧" : "Register Your Service 🔧"}
          </Text>
          <Text
            style={{
              color: "#BFDBFE",
              fontSize: 13,
              marginTop: 6,
              textAlign: isRTL ? "right" : "left",
            }}
          >
            {ar
              ? "اظهر على خريطة سلامتي وتواصل مع سائقين يحتاجون مساعدتك"
              : "Appear on the Salamati map and connect with drivers who need your help"}
          </Text>
        </View>

        <View style={{ padding: 20, gap: 20 }}>
          {/* Category */}
          <View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "800",
                color: "#111827",
                marginBottom: 12,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {ar ? "1. نوع الخدمة" : "1. Service Type"}
            </Text>
            <View
              style={{ flexDirection: isRTL ? "row-reverse" : "row", gap: 10 }}
            >
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const selected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setCategory(cat.id);
                      setError("");
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: selected ? cat.color : "#fff",
                      borderRadius: 16,
                      padding: 16,
                      alignItems: "center",
                      borderWidth: 2,
                      borderColor: selected ? cat.color : "#E5E7EB",
                      elevation: selected ? 4 : 1,
                    }}
                  >
                    <Icon size={28} color={selected ? "#fff" : cat.color} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        marginTop: 6,
                        color: selected ? "#fff" : "#374151",
                        textAlign: "center",
                      }}
                    >
                      {ar ? cat.labelAr : cat.labelEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Info */}
          <View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "800",
                color: "#111827",
                marginBottom: 12,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {ar ? "2. معلومات الخدمة" : "2. Service Information"}
            </Text>
            {[
              {
                icon: <User size={18} color="#6B7280" />,
                label: ar ? "اسم الخدمة" : "Service Name",
                value: name,
                set: setName,
                ph: ar ? "ورشة أبو بكر" : "Abu Bakr Garage",
              },
              {
                icon: <Phone size={18} color="#6B7280" />,
                label: ar ? "رقم الهاتف" : "Phone Number",
                value: phone,
                set: setPhone,
                ph: "+213 5XX XXX XXX",
                keyboard: "phone-pad",
              },
              {
                icon: <MapPin size={18} color="#6B7280" />,
                label: ar ? "العنوان" : "Address",
                value: address,
                set: setAddress,
                ph: ar ? "شارع 1 نوفمبر، الجزائر" : "1 Novembre St, Algiers",
              },
              {
                icon: <AlignLeft size={18} color="#6B7280" />,
                label: ar ? "وصف الخدمة" : "Description",
                value: description,
                set: setDescription,
                ph: ar
                  ? "متخصصون في مكيفات السيارات والفرامل"
                  : "Specialists in AC and brakes",
                multiline: true,
              },
            ].map((f, i) => (
              <View key={i} style={{ marginBottom: 12 }}>
                <View
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 6,
                  }}
                >
                  {f.icon}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#374151",
                    }}
                  >
                    {f.label}
                  </Text>
                </View>
                <TextInput
                  value={f.value}
                  onChangeText={f.set}
                  placeholder={f.ph}
                  placeholderTextColor="#9CA3AF"
                  keyboardType={f.keyboard || "default"}
                  multiline={f.multiline}
                  numberOfLines={f.multiline ? 3 : 1}
                  textAlign={isRTL ? "right" : "left"}
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: "#111827",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    minHeight: f.multiline ? 80 : 48,
                    textAlignVertical: f.multiline ? "top" : "center",
                  }}
                />
              </View>
            ))}
          </View>

          {/* Plan */}
          <View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "800",
                color: "#111827",
                marginBottom: 12,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {ar ? "3. خطة الاشتراك" : "3. Subscription Plan"}
            </Text>
            {PLANS.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setPlan(p.id)}
                style={{
                  backgroundColor: plan === p.id ? p.color + "10" : "#fff",
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 2,
                  borderColor: plan === p.id ? p.color : "#E5E7EB",
                  marginBottom: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    justifyContent: "space-between",
                    alignItems: "center",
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
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        borderWidth: 2,
                        borderColor: p.color,
                        backgroundColor:
                          plan === p.id ? p.color : "transparent",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      {plan === p.id && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: "#fff",
                          }}
                        />
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "800",
                        color: "#111827",
                      }}
                    >
                      {ar ? p.labelAr : p.labelEn}
                    </Text>
                  </View>
                  <Text
                    style={{ fontSize: 14, fontWeight: "700", color: p.color }}
                  >
                    {p.price}
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    flexWrap: "wrap",
                    gap: 6,
                    marginTop: 8,
                  }}
                >
                  {p.features.map((f, i) => (
                    <View
                      key={i}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <CheckCircle size={12} color={p.color} />
                      <Text style={{ fontSize: 11, color: "#6B7280" }}>
                        {f}
                      </Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Payment (for paid plans) */}
          {plan !== "free" && (
            <View
              style={{
                backgroundColor: "#FEF3C7",
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: "#FCD34D",
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: "#92400E",
                  marginBottom: 8,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                💳 {ar ? "معلومات الدفع" : "Payment Info"}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: "#78350F",
                  lineHeight: 20,
                  marginBottom: 12,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {ar
                  ? "حوّل المبلغ إلى:\n• CCP: 1234567 890 / Baridi Mob: 00799xxxxxxx\n• اكتب اسم الخدمة في خانة الملاحظة\nثم أدخل رقم العملية أدناه."
                  : "Transfer to:\n• CCP: 1234567 890 / Baridi Mob: 00799xxxxxxx\n• Write your service name in the note field\nThen enter the transaction ID below."}
              </Text>
              <TextInput
                value={paymentRef}
                onChangeText={setPaymentRef}
                placeholder={
                  ar ? "رقم العملية / Transaction ID" : "Transaction ID"
                }
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: "#fff",
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: "#111827",
                  borderWidth: 1,
                  borderColor: "#FCD34D",
                }}
              />
            </View>
          )}

          {error ? (
            <View
              style={{
                backgroundColor: "#FEF2F2",
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: "#FECACA",
              }}
            >
              <Text
                style={{
                  color: "#DC2626",
                  fontSize: 13,
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                ⚠️ {error}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            style={{
              backgroundColor: "#1D4ED8",
              borderRadius: 18,
              paddingVertical: 18,
              alignItems: "center",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff", fontSize: 17, fontWeight: "900" }}>
                {ar ? "إرسال الطلب" : "Submit Request"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
