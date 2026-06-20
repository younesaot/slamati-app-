import { useAuth } from "@/utils/auth/useAuth";
import { useAuthStore } from "@/utils/authStore";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      cacheTime: 1000 * 60 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const { initiate, isReady: platformReady } = useAuth();
  const { hydrate, isLoading: authLoading, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    initiate();
    hydrate();
  }, [initiate, hydrate]);

  const isReady = platformReady && !authLoading;

  useEffect(() => {
    if (!isReady) return;
    SplashScreen.hideAsync();
    const inTabs = segments[0] === "(tabs)";
    const inLogin = segments[0] === "login";
    if (!isAuthenticated && inTabs) router.replace("/login");
    else if (isAuthenticated && inLogin) router.replace("/(tabs)");
  }, [isReady, isAuthenticated, segments]);

  if (!isReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="login"
            options={{ headerShown: false, animation: "fade" }}
          />
        </Stack>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
