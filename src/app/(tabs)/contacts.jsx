import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus, Trash2, User, Star } from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLanguageStore } from "../../utils/language";
import { useAuthStore, authFetch } from "../../utils/authStore";

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { t, isRTL } = useLanguageStore();
  const { user } = useAuthStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);

  const {
    data: contacts = [],
    isLoading,
    error: loadError,
  } = useQuery({
    queryKey: ["contacts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const res = await authFetch("/api/contacts");
      if (!res.ok) throw new Error("Failed to fetch contacts");
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async (contact) => {
      const res = await authFetch("/api/contacts", {
        method: "POST",
        body: JSON.stringify(contact),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["contacts", user?.id]);
      setModalVisible(false);
      setNewName("");
      setNewPhone("");
      setIsPrimary(false);
    },
    onError: (e) => Alert.alert(isRTL ? "خطأ" : "Error", e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await authFetch(`/api/contacts?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries(["contacts", user?.id]),
  });

  const handleAdd = () => {
    if (!newName.trim() || !newPhone.trim()) {
      Alert.alert(
        isRTL ? "خطأ" : "Error",
        isRTL ? "يرجى ملء جميع الحقول" : "Please fill in all fields",
      );
      return;
    }
    addMutation.mutate({
      name: newName.trim(),
      phone: newPhone.trim(),
      isPrimary,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <View
        style={{
          backgroundColor: "#EF4444",
          paddingTop: insets.top + 10,
          paddingBottom: 24,
          paddingHorizontal: 24,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          marginBottom: 4,
        }}
      >
        <Text
          style={{
            fontSize: 26,
            fontWeight: "800",
            color: "#fff",
            textAlign: isRTL ? "right" : "left",
          }}
        >
          {t.emergencyContacts}
        </Text>
        <Text
          style={{
            color: "#FEE2E2",
            fontSize: 13,
            marginTop: 4,
            textAlign: isRTL ? "right" : "left",
          }}
        >
          {t.addContactHint}
        </Text>
      </View>

      <View style={{ padding: 20, flex: 1 }}>
        {!user ? (
          <View style={{ alignItems: "center", marginTop: 60 }}>
            <Text
              style={{ color: "#6B7280", fontSize: 14, textAlign: "center" }}
            >
              {isRTL ? "يرجى تسجيل الدخول أولاً" : "Please sign in first"}
            </Text>
          </View>
        ) : isLoading ? (
          <ActivityIndicator
            size="large"
            color="#EF4444"
            style={{ marginTop: 40 }}
          />
        ) : loadError ? (
          <View style={{ alignItems: "center", marginTop: 60 }}>
            <Text style={{ color: "#EF4444", fontSize: 14 }}>
              {isRTL ? "فشل تحميل جهات الاتصال" : "Failed to load contacts"}
            </Text>
          </View>
        ) : (
          <FlatList
            data={contacts}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
            renderItem={({ item }) => (
              <View
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 20,
                  padding: 16,
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  marginBottom: 12,
                  borderWidth: item.is_primary ? 2 : 0,
                  borderColor: "#EF4444",
                  elevation: 2,
                  shadowColor: "#000",
                  shadowOpacity: 0.05,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: item.is_primary ? "#FEE2E2" : "#F3F4F6",
                    justifyContent: "center",
                    alignItems: "center",
                    marginRight: isRTL ? 0 : 14,
                    marginLeft: isRTL ? 14 : 0,
                  }}
                >
                  {item.is_primary ? (
                    <Star size={22} color="#EF4444" fill="#EF4444" />
                  ) : (
                    <User color="#6B7280" size={22} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: isRTL ? "row-reverse" : "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "700",
                        color: "#111827",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {item.name}
                    </Text>
                    {item.is_primary && (
                      <View
                        style={{
                          backgroundColor: "#FEE2E2",
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9,
                            color: "#EF4444",
                            fontWeight: "800",
                          }}
                        >
                          {t.primaryContact}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={{
                      fontSize: 13,
                      color: "#6B7280",
                      marginTop: 2,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {item.phone}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => deleteMutation.mutate(item.id)}
                  style={{ padding: 6 }}
                  disabled={deleteMutation.isLoading}
                >
                  <Trash2 color="#9CA3AF" size={20} />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={
              <View style={{ alignItems: "center", marginTop: 60, gap: 12 }}>
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: "#F3F4F6",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <User size={40} color="#D1D5DB" />
                </View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#374151",
                    textAlign: "center",
                  }}
                >
                  {t.noContacts}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: "#9CA3AF",
                    textAlign: "center",
                    maxWidth: 250,
                  }}
                >
                  {t.addContactHint}
                </Text>
              </View>
            }
          />
        )}
      </View>

      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        style={{
          position: "absolute",
          bottom: insets.bottom + 20,
          right: 24,
          backgroundColor: "#EF4444",
          borderRadius: 20,
          paddingHorizontal: 20,
          paddingVertical: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          elevation: 6,
          shadowColor: "#EF4444",
          shadowOpacity: 0.4,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <Plus color="white" size={22} />
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
          {t.addContact}
        </Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: 24,
              paddingBottom: insets.bottom + 20,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                fontWeight: "800",
                marginBottom: 20,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              {t.addContact}
            </Text>
            <View style={{ gap: 14 }}>
              <View>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: "#4B5563",
                    marginBottom: 6,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {t.name}
                </Text>
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  placeholder={isRTL ? "مثال: محمد أحمد" : "e.g. Ahmed Benali"}
                  placeholderTextColor="#9CA3AF"
                  textAlign={isRTL ? "right" : "left"}
                  style={{
                    backgroundColor: "#F3F4F6",
                    borderRadius: 12,
                    padding: 14,
                    fontSize: 15,
                    color: "#111827",
                  }}
                />
              </View>
              <View>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: "#4B5563",
                    marginBottom: 6,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {t.phone}
                </Text>
                <TextInput
                  value={newPhone}
                  onChangeText={setNewPhone}
                  placeholder="+213 5XX XXX XXX"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  textAlign={isRTL ? "right" : "left"}
                  style={{
                    backgroundColor: "#F3F4F6",
                    borderRadius: 12,
                    padding: 14,
                    fontSize: 15,
                    color: "#111827",
                  }}
                />
              </View>
              <TouchableOpacity
                onPress={() => setIsPrimary(!isPrimary)}
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 10,
                  backgroundColor: isPrimary ? "#FEF2F2" : "#F9FAFB",
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: isPrimary ? "#FECACA" : "#E5E7EB",
                }}
              >
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: 2,
                    borderColor: isPrimary ? "#EF4444" : "#D1D5DB",
                    backgroundColor: isPrimary ? "#EF4444" : "transparent",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  {isPrimary && (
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
                    fontSize: 14,
                    color: isPrimary ? "#EF4444" : "#6B7280",
                    fontWeight: isPrimary ? "700" : "400",
                  }}
                >
                  {isRTL ? "تعيين كجهة اتصال رئيسية" : "Set as primary contact"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAdd}
                disabled={addMutation.isLoading}
                style={{
                  backgroundColor: "#EF4444",
                  borderRadius: 16,
                  padding: 17,
                  alignItems: "center",
                  marginTop: 6,
                }}
              >
                {addMutation.isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text
                    style={{ color: "white", fontSize: 16, fontWeight: "800" }}
                  >
                    {t.save}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={{ padding: 10, alignItems: "center" }}
              >
                <Text style={{ color: "#6B7280", fontSize: 14 }}>
                  {t.cancel}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
