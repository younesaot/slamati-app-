import { create } from "zustand";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "salamati_auth_token";
const USER_KEY = "salamati_user";
const BASE =
  process.env.EXPO_PUBLIC_PROXY_BASE_URL ||
  process.env.EXPO_PUBLIC_BASE_URL ||
  "";

export async function authFetch(path, options = {}) {
  let token = null;
  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (_) {}
  return fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
}

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  hydrate: async () => {
    try {
      const [storedToken, storedUser] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(USER_KEY),
      ]);
      if (storedToken && storedUser) {
        const res = await fetch(`${BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          set({
            user: data.user,
            token: storedToken,
            isAuthenticated: true,
            isLoading: false,
          });
          return;
        }
      }
    } catch (_) {}
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(USER_KEY).catch(() => {});
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  requestOtp: async (phone) => {
    const res = await fetch(`${BASE}/api/auth/request-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to send OTP");
    return data;
  },

  verifyOtp: async (phone, code, name) => {
    const res = await fetch(`${BASE}/api/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Invalid code");
    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(data.user));
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data.user;
  },

  logout: async () => {
    const token = get().token;
    if (token) {
      try {
        await fetch(`${BASE}/api/auth/me`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (_) {}
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(USER_KEY).catch(() => {});
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateName: async (name) => {
    const token = get().token;
    const res = await fetch(`${BASE}/api/auth/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const updatedUser = { ...get().user, name };
      set({ user: updatedUser });
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(updatedUser));
    }
  },
}));
