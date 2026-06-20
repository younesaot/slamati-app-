/**
 * Map screen — 100% free, no API key needed:
 * • Map tiles: Apple Maps (iOS) / OpenStreetMap (Android) via react-native-maps default provider
 * • Nearby places: Overpass API (OpenStreetMap) — unlimited, free
 */
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import * as Location from "expo-location";
import {
  Wrench,
  Fuel,
  Truck,
  Navigation,
  Star,
  RefreshCw,
  AlertCircle,
  Phone,
  Globe,
  MapPin,
} from "lucide-react-native";
import { useLanguageStore } from "../../utils/language";
import { useTrackingStore } from "../../utils/trackingStore";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Haversine distance in km
function distKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return +(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2);
}

const PIN_COLORS = {
  gas: "#F59E0B",
  mechanic: "#3B82F6",
  tow: "#6366F1",
};

const CAT_ICONS = {
  gas: Fuel,
  mechanic: Wrench,
  tow: Truck,
};

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { t, isRTL, language } = useLanguageStore();
  const { isTracking, locationHistory } = useTrackingStore();

  const [location, setLocation] = useState(null);
  const [selectedCategory, setCategory] = useState("gas");
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const mapRef = useRef(null);

  const ar = language === "ar";

  const HELP_CATEGORIES = [
    { id: "gas", name: t.gasStation, icon: Fuel, color: "#F59E0B" },
    { id: "mechanic", name: t.mechanic, icon: Wrench, color: "#3B82F6" },
    { id: "tow", name: t.towTruck, icon: Truck, color: "#6366F1" },
  ];

  // Get location on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(loc);
    })();
  }, []);

  // Fetch when location or category changes
  useEffect(() => {
    if (location) {
      fetchPlaces(
        location.coords.latitude,
        location.coords.longitude,
        selectedCategory,
      );
    }
  }, [location, selectedCategory]);

  // Re-center on new tracking point
  useEffect(() => {
    if (locationHistory.length > 0 && mapRef.current) {
      const last = locationHistory[locationHistory.length - 1];
      mapRef.current.animateToRegion(
        {
          latitude: last.latitude,
          longitude: last.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        500,
      );
    }
  }, [locationHistory]);

  const fetchPlaces = useCallback(async (lat, lng, category) => {
    setLoading(true);
    setError(null);
    setPlaces([]);
    try {
      const res = await fetch(
        `/api/places?lat=${lat}&lng=${lng}&category=${category}&radius=5000`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      // Attach distance from current location
      const withDist = (data.places || [])
        .map((p) => ({
          ...p,
          distKm: distKm(lat, lng, p.latitude, p.longitude),
        }))
        .sort((a, b) => a.distKm - b.distKm);
      setPlaces(withDist);
    } catch (err) {
      console.error("Places error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const openDirections = useCallback((place) => {
    const query = `${place.latitude},${place.longitude}`;
    const url =
      Platform.OS === "ios"
        ? `maps:?q=${encodeURIComponent(place.name)}&ll=${query}`
        : `geo:${query}?q=${encodeURIComponent(place.name)}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/?q=${query}`),
    );
  }, []);

  const callPhone = useCallback((phone) => {
    Linking.openURL(`tel:${phone}`);
  }, []);

  if (!location) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
        }}
      >
        <ActivityIndicator size="large" color="#EF4444" />
        <Text style={{ marginTop: 12, color: "#6B7280" }}>
          {ar ? "جارٍ تحديد موقعك..." : "Getting your location..."}
        </Text>
      </View>
    );
  }

  const currentCoords =
    locationHistory.length > 0
      ? {
          latitude: locationHistory[locationHistory.length - 1].latitude,
          longitude: locationHistory[locationHistory.length - 1].longitude,
        }
      : {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

  return (
    <View style={{ flex: 1 }}>
      {/* Map — NO PROVIDER_GOOGLE → Apple Maps (iOS) / OSM (Android), 100% free */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          ...currentCoords,
          latitudeDelta: 0.04,
          longitudeDelta: 0.04,
        }}
      >
        {/* Live tracking trail */}
        {locationHistory.length > 1 && (
          <Polyline
            coordinates={locationHistory.map((l) => ({
              latitude: l.latitude,
              longitude: l.longitude,
            }))}
            strokeColor="#EF4444"
            strokeWidth={4}
            lineDashPattern={[6, 3]}
          />
        )}

        {/* Overpass places markers */}
        {places.map((place) => {
          const Icon = CAT_ICONS[selectedCategory];
          return (
            <Marker
              key={place.id}
              coordinate={{
                latitude: place.latitude,
                longitude: place.longitude,
              }}
              title={place.name}
              description={place.vicinity || `${place.distKm} km`}
              pinColor={PIN_COLORS[selectedCategory]}
              onPress={() => setSelectedPlace(place)}
            />
          );
        })}
      </MapView>

      {/* ── Top bar ── */}
      <View
        style={{
          position: "absolute",
          top: insets.top + 10,
          left: 16,
          right: 16,
          gap: 8,
        }}
      >
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: isRTL ? "row-reverse" : "row",
            alignItems: "center",
            elevation: 6,
            shadowColor: "#000",
            shadowOpacity: 0.12,
            shadowOffset: { width: 0, height: 3 },
            gap: 10,
          }}
        >
          <MapPin size={18} color="#9CA3AF" />
          <Text
            style={{
              color: "#374151",
              flex: 1,
              fontSize: 14,
              fontWeight: "600",
            }}
          >
            {loading
              ? ar
                ? "جارٍ البحث في OpenStreetMap..."
                : "Searching OpenStreetMap..."
              : places.length > 0
                ? `${places.length} ${ar ? "خدمة قريبة (OSM)" : "nearby (OSM)"}`
                : ar
                  ? "ابحث عن خدمات قريبة"
                  : "Search nearby services"}
          </Text>
          <TouchableOpacity
            onPress={() =>
              fetchPlaces(
                currentCoords.latitude,
                currentCoords.longitude,
                selectedCategory,
              )
            }
          >
            <RefreshCw size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        {/* Free badge */}
        <View
          style={{
            alignSelf: isRTL ? "flex-end" : "flex-start",
            backgroundColor: "#ECFDF5",
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderWidth: 1,
            borderColor: "#A7F3D0",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: "#065F46" }}>
            🌍{" "}
            {ar ? "خرائط مجانية — OpenStreetMap" : "Free maps — OpenStreetMap"}
          </Text>
        </View>

        {isTracking && (
          <View
            style={{
              backgroundColor: "#EF4444",
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 6,
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: 6,
              alignSelf: isRTL ? "flex-end" : "flex-start",
              elevation: 4,
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: "#fff",
              }}
            />
            <Navigation size={12} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 11 }}>
              {t.trackingActive} • {locationHistory.length} pts
            </Text>
          </View>
        )}
      </View>

      {/* Loading overlay */}
      {loading && (
        <View
          style={{
            position: "absolute",
            top: insets.top + 100,
            alignSelf: "center",
            backgroundColor: "rgba(0,0,0,0.72)",
            borderRadius: 20,
            paddingHorizontal: 18,
            paddingVertical: 10,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ActivityIndicator size="small" color="#fff" />
          <Text style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>
            {ar
              ? "جارٍ البحث في OpenStreetMap..."
              : "Searching OpenStreetMap..."}
          </Text>
        </View>
      )}

      {/* Error overlay */}
      {error && !loading && (
        <View
          style={{
            position: "absolute",
            top: insets.top + 100,
            left: 20,
            right: 20,
            backgroundColor: "#FEF2F2",
            borderRadius: 14,
            padding: 12,
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 8,
            borderWidth: 1,
            borderColor: "#FECACA",
          }}
        >
          <AlertCircle size={16} color="#EF4444" style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#DC2626", fontSize: 12, fontWeight: "700" }}>
              {ar
                ? "تعذّر الاتصال بـ OpenStreetMap"
                : "Could not reach OpenStreetMap"}
            </Text>
            <Text style={{ color: "#EF4444", fontSize: 11, marginTop: 2 }}>
              {ar
                ? "تحقق من اتصالك بالإنترنت ثم اضغط تحديث"
                : "Check your internet and tap refresh"}
            </Text>
          </View>
        </View>
      )}

      {/* ── Selected place card ── */}
      {selectedPlace && (
        <View
          style={{
            position: "absolute",
            bottom: insets.bottom + 150,
            left: 16,
            right: 16,
            backgroundColor: "#fff",
            borderRadius: 22,
            padding: 18,
            elevation: 10,
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 10,
            }}
          >
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: PIN_COLORS[selectedPlace.category] + "22",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  {React.createElement(
                    CAT_ICONS[selectedPlace.category] || MapPin,
                    { size: 16, color: PIN_COLORS[selectedPlace.category] },
                  )}
                </View>
                <Text
                  style={{
                    fontWeight: "800",
                    fontSize: 16,
                    color: "#111827",
                    flex: 1,
                    textAlign: isRTL ? "right" : "left",
                  }}
                  numberOfLines={1}
                >
                  {selectedPlace.name}
                </Text>
              </View>
              {selectedPlace.vicinity ? (
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: isRTL ? "right" : "left",
                  }}
                  numberOfLines={2}
                >
                  {selectedPlace.vicinity}
                </Text>
              ) : null}
              <View
                style={{
                  flexDirection: isRTL ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 10,
                  marginTop: 5,
                }}
              >
                <View
                  style={{
                    backgroundColor: PIN_COLORS[selectedPlace.category] + "22",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      color: PIN_COLORS[selectedPlace.category],
                    }}
                  >
                    📍 {selectedPlace.distKm} km
                  </Text>
                </View>
                {selectedPlace.open_now === true && (
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: "#10B981",
                    }}
                  >
                    {ar ? "✓ مفتوح الآن" : "✓ Open Now"}
                  </Text>
                )}
                {selectedPlace.open_now === false && (
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: "#EF4444",
                    }}
                  >
                    {ar ? "مغلق" : "Closed"}
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedPlace(null)}
              style={{
                padding: 6,
                backgroundColor: "#F3F4F6",
                borderRadius: 10,
                marginLeft: 8,
              }}
            >
              <Text style={{ fontSize: 14, color: "#6B7280" }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Action buttons */}
          <View
            style={{ flexDirection: isRTL ? "row-reverse" : "row", gap: 10 }}
          >
            <TouchableOpacity
              onPress={() => openDirections(selectedPlace)}
              style={{
                flex: 1,
                backgroundColor: "#EF4444",
                borderRadius: 12,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Navigation size={16} color="#fff" />
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>
                {ar ? "الاتجاهات" : "Directions"}
              </Text>
            </TouchableOpacity>

            {selectedPlace.phone && (
              <TouchableOpacity
                onPress={() => callPhone(selectedPlace.phone)}
                style={{
                  flex: 1,
                  backgroundColor: "#10B981",
                  borderRadius: 12,
                  paddingVertical: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Phone size={16} color="#fff" />
                <Text
                  style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}
                >
                  {ar ? "اتصال" : "Call"}
                </Text>
              </TouchableOpacity>
            )}

            {selectedPlace.website && !selectedPlace.phone && (
              <TouchableOpacity
                onPress={() => Linking.openURL(selectedPlace.website)}
                style={{
                  flex: 1,
                  backgroundColor: "#3B82F6",
                  borderRadius: 12,
                  paddingVertical: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Globe size={16} color="#fff" />
                <Text
                  style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}
                >
                  {ar ? "الموقع" : "Website"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <Text
            style={{
              fontSize: 10,
              color: "#9CA3AF",
              textAlign: "center",
              marginTop: 8,
            }}
          >
            {ar
              ? "مصدر البيانات: OpenStreetMap — مجاني ومفتوح المصدر"
              : "Data source: OpenStreetMap — free & open source"}
          </Text>
        </View>
      )}

      {/* ── Category buttons ── */}
      <View
        style={{
          position: "absolute",
          bottom: insets.bottom + 76,
          left: 16,
          right: 16,
        }}
      >
        <View style={{ flexDirection: isRTL ? "row-reverse" : "row", gap: 10 }}>
          {HELP_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => {
                  setCategory(cat.id);
                  setSelectedPlace(null);
                }}
                style={{
                  flex: 1,
                  backgroundColor: isActive ? cat.color : "#fff",
                  borderRadius: 16,
                  paddingVertical: 12,
                  paddingHorizontal: 8,
                  alignItems: "center",
                  elevation: 5,
                  shadowColor: "#000",
                  shadowOpacity: 0.12,
                  shadowOffset: { width: 0, height: 3 },
                }}
              >
                <Icon color={isActive ? "#fff" : cat.color} size={22} />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    marginTop: 4,
                    color: isActive ? "#fff" : "#4B5563",
                    textAlign: "center",
                  }}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}
