import { Tabs } from "expo-router";
import {
  Shield,
  Users,
  Map as MapIcon,
  Activity,
  Settings,
  Store,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";

export default function TabLayout() {
  const { t, isRTL } = useLanguageStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderColor: "#E5E7EB",
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarActiveTintColor: "#EF4444",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.home,
          tabBarLabel: t.home,
          tabBarIcon: ({ color }) => <Shield size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: t.contacts,
          tabBarLabel: t.contacts,
          tabBarIcon: ({ color }) => <Users size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t.map,
          tabBarLabel: t.map,
          tabBarIcon: ({ color }) => <MapIcon size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="analysis"
        options={{
          title: t.stats,
          tabBarLabel: t.stats,
          tabBarIcon: ({ color }) => <Activity size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="register"
        options={{
          title: t.language === "ar" ? "انضم" : "Join",
          tabBarLabel: t.language === "ar" ? "انضم" : "Join",
          tabBarIcon: ({ color }) => <Store size={22} color={color} />,
        }}
      />
      <Tabs.Screen name="obd-guide" options={{ tabBarButton: () => null }} />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.settingsTitle,
          tabBarLabel: t.settings,
          tabBarIcon: ({ color }) => <Settings size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
