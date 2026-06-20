import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Shield, Phone, ArrowRight, RotateCcw } from "lucide-react-native";
import { useAuthStore } from "../utils/authStore";
import { useLanguageStore } from "../utils/language";
import { useRouter } from "expo-router";

const FLAG = "🇩🇿";
const CC = "+213";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { requestOtp, verifyOtp, updateName } = useAuthStore();
  const { language, isRTL } = useLanguageStore();
  const ar = language === "ar";

  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devOtp, setDevOtp] = useState(null);
  const [resendSec, setResendSec] = useState(0);

  const otpRef = useRef(null);
  const timerRef = useRef(null);
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => () => clearInterval(timerRef.current), []);

  const animSlide = () => {
    slide.setValue(40);
    Animated.spring(slide, {
      toValue: 0,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  };

  const startResend = () => {
    setResendSec(60);
    timerRef.current = setInterval(() => {
      setResendSec((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const fullPhone = () => {
    const clean = phone.replace(/\s/g, "");
    return clean.startsWith("+") ? clean : `${CC}${clean}`;
  };

  const handleSendOtp = async () => {
    if (phone.replace(/\s/g, "").length < 7) {
      setError(ar ? "أدخل رقماً صحيحاً" : "Enter a valid number");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await requestOtp(fullPhone());
      setDevOtp(res.devOtp || null);
      setStep("otp");
      animSlide();
      startResend();
      setTimeout(() => otpRef.current?.focus(), 400);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length < 6) {
      setError(ar ? "أدخل الرمز المكوّن من 6 أرقام" : "Enter 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const user = await verifyOtp(fullPhone(), otp, null);
      if (!user.name) {
        setStep("name");
        animSlide();
      } else router.replace("/(tabs)");
    } catch (e) {
      setError(e.message);
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const handleSetName = async () => {
    if (name.trim().length < 2) {
      setError(
        ar ? "أدخل اسمك (حرفان على الأقل)" : "Name must be at least 2 chars",
      );
      return;
    }
    setLoading(true);
    try {
      await updateName(name.trim());
      router.replace("/(tabs)");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const Err = () =>
    error ? (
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
    ) : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#F9FAFB",
            paddingTop: insets.top,
          }}
        >
          <View
            style={{
              backgroundColor: "#EF4444",
              paddingTop: 40,
              paddingBottom: 50,
              paddingHorizontal: 28,
              borderBottomLeftRadius: 36,
              borderBottomRightRadius: 36,
              alignItems: "center",
            }}
          >
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 24,
                backgroundColor: "rgba(255,255,255,0.2)",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Shield size={44} color="#fff" />
            </View>
            <Text style={{ fontSize: 36, fontWeight: "900", color: "#fff" }}>
              سلامتي
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: "#FEE2E2",
                marginTop: 4,
                fontWeight: "500",
              }}
            >
              Salamati — Safe Roads Algeria
            </Text>
          </View>

          <Animated.View
            style={{ flex: 1, padding: 24, transform: [{ translateY: slide }] }}
          >
            {step === "phone" && (
              <View style={{ gap: 20, marginTop: 32 }}>
                <View>
                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: "900",
                      color: "#111827",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "مرحباً بك 👋" : "Welcome 👋"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      marginTop: 6,
                      lineHeight: 22,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar
                      ? "أدخل رقم هاتفك لتسجيل الدخول أو إنشاء حساب جديد."
                      : "Enter your phone number to sign in or create an account."}
                  </Text>
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#374151",
                      marginBottom: 8,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "رقم الهاتف" : "Phone Number"}
                  </Text>
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        backgroundColor: "#F3F4F6",
                        borderRadius: 14,
                        paddingHorizontal: 14,
                        paddingVertical: 16,
                        borderWidth: 1,
                        borderColor: "#E5E7EB",
                      }}
                    >
                      <Text style={{ fontSize: 20 }}>{FLAG}</Text>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "700",
                          color: "#374151",
                        }}
                      >
                        {CC}
                      </Text>
                    </View>
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="5XXXXXXXX"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="phone-pad"
                      maxLength={12}
                      returnKeyType="done"
                      onSubmitEditing={handleSendOtp}
                      style={{
                        flex: 1,
                        backgroundColor: "#F3F4F6",
                        borderRadius: 14,
                        paddingHorizontal: 16,
                        paddingVertical: 16,
                        fontSize: 18,
                        fontWeight: "600",
                        color: "#111827",
                        borderWidth: 1,
                        borderColor: "#E5E7EB",
                        letterSpacing: 2,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    />
                  </View>
                </View>
                <Err />
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={loading}
                  style={{
                    backgroundColor: "#EF4444",
                    borderRadius: 18,
                    paddingVertical: 18,
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Phone size={20} color="#fff" />
                      <Text
                        style={{
                          color: "#fff",
                          fontSize: 17,
                          fontWeight: "900",
                        }}
                      >
                        {ar ? "إرسال رمز التحقق" : "Send Verification Code"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                <Text
                  style={{
                    fontSize: 11,
                    color: "#9CA3AF",
                    textAlign: "center",
                    lineHeight: 18,
                  }}
                >
                  {ar
                    ? "بالمتابعة توافق على سياسة الخصوصية. بياناتك محمية."
                    : "By continuing you agree to our Privacy Policy. Your data is protected."}
                </Text>
              </View>
            )}

            {step === "otp" && (
              <View style={{ gap: 20, marginTop: 32 }}>
                <TouchableOpacity
                  onPress={() => {
                    setStep("phone");
                    setError("");
                    setOtp("");
                  }}
                  style={{
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <RotateCcw size={16} color="#6B7280" />
                  <Text style={{ color: "#6B7280", fontSize: 13 }}>
                    {ar ? "تغيير الرقم" : "Change number"}
                  </Text>
                </TouchableOpacity>
                <View>
                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: "900",
                      color: "#111827",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "رمز التحقق 🔐" : "Verification Code 🔐"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      marginTop: 6,
                      lineHeight: 22,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar
                      ? `تم إرسال رمز إلى ${CC}${phone.replace(/\s/g, "")}`
                      : `A code was sent to ${CC}${phone.replace(/\s/g, "")}`}
                  </Text>
                </View>
                {devOtp && (
                  <View
                    style={{
                      backgroundColor: "#FFF7ED",
                      borderRadius: 12,
                      padding: 14,
                      borderWidth: 1.5,
                      borderColor: "#FED7AA",
                      borderStyle: "dashed",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: "#C2410C",
                        marginBottom: 4,
                      }}
                    >
                      🛠️ DEV MODE
                    </Text>
                    <Text
                      style={{
                        fontSize: 28,
                        fontWeight: "900",
                        color: "#EA580C",
                        letterSpacing: 8,
                        textAlign: "center",
                      }}
                    >
                      {devOtp}
                    </Text>
                  </View>
                )}
                <View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#374151",
                      marginBottom: 8,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "الرمز المُرسَل" : "Enter Code"}
                  </Text>
                  <TextInput
                    ref={otpRef}
                    value={otp}
                    onChangeText={(t) => {
                      setOtp(t.replace(/\D/g, "").slice(0, 6));
                      setError("");
                    }}
                    placeholder="• • • • • •"
                    placeholderTextColor="#D1D5DB"
                    keyboardType="number-pad"
                    maxLength={6}
                    returnKeyType="done"
                    onSubmitEditing={handleVerifyOtp}
                    style={{
                      backgroundColor: "#F3F4F6",
                      borderRadius: 14,
                      paddingHorizontal: 20,
                      paddingVertical: 18,
                      fontSize: 28,
                      fontWeight: "900",
                      color: "#111827",
                      borderWidth: 1,
                      borderColor: otp.length === 6 ? "#EF4444" : "#E5E7EB",
                      letterSpacing: 12,
                      textAlign: "center",
                    }}
                  />
                </View>
                <Err />
                <TouchableOpacity
                  onPress={handleVerifyOtp}
                  disabled={loading || otp.length < 6}
                  style={{
                    backgroundColor: otp.length === 6 ? "#EF4444" : "#D1D5DB",
                    borderRadius: 18,
                    paddingVertical: 18,
                    flexDirection: isRTL ? "row-reverse" : "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <ArrowRight size={20} color="#fff" />
                      <Text
                        style={{
                          color: "#fff",
                          fontSize: 17,
                          fontWeight: "900",
                        }}
                      >
                        {ar ? "تحقق" : "Verify"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={resendSec > 0 ? null : handleSendOtp}
                  style={{ alignItems: "center", paddingVertical: 8 }}
                >
                  <Text
                    style={{
                      color: resendSec > 0 ? "#9CA3AF" : "#EF4444",
                      fontSize: 14,
                      fontWeight: "600",
                    }}
                  >
                    {resendSec > 0
                      ? ar
                        ? `إعادة الإرسال خلال ${resendSec}ث`
                        : `Resend in ${resendSec}s`
                      : ar
                        ? "إعادة إرسال الرمز"
                        : "Resend Code"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {step === "name" && (
              <View style={{ gap: 20, marginTop: 32 }}>
                <View>
                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: "900",
                      color: "#111827",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "أهلاً بك! 🎉" : "Welcome! 🎉"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      marginTop: 6,
                      lineHeight: 22,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar
                      ? "ما اسمك؟ سيظهر في تنبيهات الطوارئ."
                      : "What's your name? It appears in emergency alerts."}
                  </Text>
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#374151",
                      marginBottom: 8,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {ar ? "الاسم الكامل" : "Full Name"}
                  </Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder={ar ? "مثال: أحمد بن علي" : "e.g. Ahmed Benali"}
                    placeholderTextColor="#9CA3AF"
                    returnKeyType="done"
                    onSubmitEditing={handleSetName}
                    textAlign={isRTL ? "right" : "left"}
                    style={{
                      backgroundColor: "#F3F4F6",
                      borderRadius: 14,
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      fontSize: 17,
                      fontWeight: "600",
                      color: "#111827",
                      borderWidth: 1,
                      borderColor: "#E5E7EB",
                    }}
                  />
                </View>
                <Err />
                <TouchableOpacity
                  onPress={handleSetName}
                  disabled={loading}
                  style={{
                    backgroundColor: "#EF4444",
                    borderRadius: 18,
                    paddingVertical: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text
                      style={{ color: "#fff", fontSize: 17, fontWeight: "900" }}
                    >
                      {ar ? "ابدأ سلامتي 🛡️" : "Start Salamati 🛡️"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
