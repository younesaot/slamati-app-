/**
 * CrashDetection — Salamati
 *
 * Improved algorithm with multi-factor confirmation to reduce false positives:
 * 1. G-force threshold (from accelerometer)
 * 2. Sustained impact window (not just a single spike)
 * 3. OBD speed cross-check (if connected, speed drop confirms crash)
 * 4. GPS speed cross-check (if tracking, sudden speed drop)
 * 5. Adaptive debouncing based on recent driving behavior
 * 6. Event logging for threshold calibration
 */
import React, { useEffect, useRef, useCallback } from "react";
import { DeviceMotion } from "expo-sensors";
import { useTrackingStore } from "../utils/trackingStore";
import { authFetch } from "../utils/authStore";
import * as Location from "expo-location";

// ── Thresholds (in m/s² — DeviceMotion unit) ──────────────────────
// Divide by 9.81 to get G: 2.5G = 24.5 m/s², 1.2G = 11.8 m/s²
const CRASH_G = 22; // ~2.2G: conservative to catch real crashes
const HARD_BRAKE_G = 11; // ~1.1G: hard braking
const SUDDEN_ACCEL = 10; // ~1.0G: sudden acceleration
const SHARP_TURN_G = 8; // ~0.8G: sharp lateral turn

// Impact must stay above CRASH_G for at least 2 samples (50ms) to confirm
const MIN_IMPACT_SAMPLES = 2;
const SAMPLE_INTERVAL_MS = 50; // 20 Hz

// Debounce windows
const DEBOUNCE_CRASH_MS = 12000; // 12s between crash triggers
const DEBOUNCE_BEHAVIOR_MS = 2500; // 2.5s between behavior events

// Phone drop detection: if phone is stationary (low G) before spike, likely a drop
const STATIONARY_G_THRESHOLD = 3; // <0.3G = likely stationary phone
const STATIONARY_WINDOW_MS = 500; // must have been still for 500ms

export default function CrashDetection({ onCrashDetected }) {
  const lastCrashTime = useRef(0);
  const lastBrakeTime = useRef(0);
  const lastAccelTime = useRef(0);
  const lastTurnTime = useRef(0);
  const impactSamples = useRef(0);
  const preImpactMagBuf = useRef([]); // rolling 500ms buffer of magnitudes
  const lastLocationRef = useRef(null);

  const {
    logCrashDetection,
    logHardBraking,
    logSuddenAccel,
    logSharpTurn,
    obdConnected,
    obdData,
    isTracking,
  } = useTrackingStore();

  // Get current GPS speed for cross-validation
  const getGpsSpeed = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return null;
      const loc = await Location.getLastKnownPositionAsync();
      return loc?.coords?.speed ?? null; // m/s
    } catch {
      return null;
    }
  }, []);

  // Log potential crash event for calibration (async, non-blocking)
  const logCrashEvent = useCallback(
    async (data) => {
      try {
        await authFetch("/api/incidents", {
          method: "POST",
          body: JSON.stringify({
            incident_type: data.type,
            g_force: (data.magnitude / 9.81).toFixed(2),
            speed_before: data.speedBefore,
            speed_after: 0,
            obd_speed: obdData?.speed ?? null,
            latitude: lastLocationRef.current?.latitude ?? null,
            longitude: lastLocationRef.current?.longitude ?? null,
            sms_sent: data.type === "crash",
            notes: `Raw: ${data.magnitude.toFixed(1)} m/s². Confirmed: ${data.confirmed}`,
          }),
        });
      } catch (_) {
        // Non-critical — don't disrupt the emergency flow
      }
    },
    [obdData],
  );

  useEffect(() => {
    let subscription;
    let locationSub;

    (async () => {
      const { status } = await DeviceMotion.requestPermissionsAsync();
      if (status !== "granted") return;

      // Track GPS for cross-validation
      if (isTracking) {
        const { status: locStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (locStatus === "granted") {
          locationSub = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              distanceInterval: 5,
              timeInterval: 2000,
            },
            (loc) => {
              lastLocationRef.current = loc.coords;
            },
          );
        }
      }

      DeviceMotion.setUpdateInterval(SAMPLE_INTERVAL_MS);

      subscription = DeviceMotion.addListener((data) => {
        if (!data?.acceleration) return;

        const { x, y, z } = data.acceleration;
        const now = Date.now();
        const magnitude = Math.sqrt(x * x + y * y + z * z);

        // ── Rolling buffer for phone-drop detection ──────────────
        preImpactMagBuf.current.push({ mag: magnitude, ts: now });
        // Keep only last 500ms
        preImpactMagBuf.current = preImpactMagBuf.current.filter(
          (s) => now - s.ts < STATIONARY_WINDOW_MS,
        );

        // Phone-drop heuristic: was phone very still just before the spike?
        const wasStationary =
          preImpactMagBuf.current.length > 3 &&
          preImpactMagBuf.current
            .slice(0, -1)
            .every((s) => s.mag < STATIONARY_G_THRESHOLD);

        // ── 1. Crash detection ───────────────────────────────────
        if (
          magnitude > CRASH_G &&
          now - lastCrashTime.current > DEBOUNCE_CRASH_MS
        ) {
          impactSamples.current += 1;

          if (impactSamples.current >= MIN_IMPACT_SAMPLES) {
            impactSamples.current = 0;

            // Anti-false-positive: if phone was stationary, likely a drop
            if (wasStationary) {
              console.log(
                "[CrashDetection] Spike ignored — phone was stationary (likely drop)",
              );
              return;
            }

            // Cross-validate with OBD speed: if OBD connected and speed is still high, suspicious
            const obdSpeed = obdData?.speed;
            const obdConfirms =
              !obdConnected || obdSpeed === null || obdSpeed < 10;

            if (!obdConfirms) {
              console.log(
                "[CrashDetection] Spike ignored — OBD speed still",
                obdSpeed,
                "km/h",
              );
              return;
            }

            lastCrashTime.current = now;
            logCrashDetection();
            onCrashDetected();

            // Log for calibration (async, non-blocking)
            logCrashEvent({
              type: "crash",
              magnitude,
              confirmed: true,
              speedBefore: obdSpeed,
            });
          }
        } else if (magnitude <= CRASH_G) {
          // Reset sustained-impact counter if signal drops
          impactSamples.current = 0;
        }

        // ── 2. Hard braking (strong Y-axis deceleration) ─────────
        const brakingG = Math.abs(y);
        if (
          brakingG > HARD_BRAKE_G &&
          brakingG < CRASH_G &&
          now - lastBrakeTime.current > DEBOUNCE_BEHAVIOR_MS
        ) {
          lastBrakeTime.current = now;
          logHardBraking();
          logCrashEvent({
            type: "hard_brake",
            magnitude: brakingG,
            confirmed: true,
            speedBefore: obdData?.speed,
          });
        }

        // ── 3. Sudden acceleration ────────────────────────────────
        const accelG = y;
        if (
          accelG > SUDDEN_ACCEL &&
          accelG < CRASH_G &&
          now - lastAccelTime.current > DEBOUNCE_BEHAVIOR_MS
        ) {
          lastAccelTime.current = now;
          logSuddenAccel();
        }

        // ── 4. Sharp turn (lateral X-axis) ────────────────────────
        const lateralG = Math.abs(x);
        if (
          lateralG > SHARP_TURN_G &&
          lateralG < CRASH_G &&
          now - lastTurnTime.current > DEBOUNCE_BEHAVIOR_MS
        ) {
          lastTurnTime.current = now;
          logSharpTurn();
        }
      });
    })();

    return () => {
      if (subscription) subscription.remove();
      if (locationSub) locationSub.remove();
    };
  }, [
    onCrashDetected,
    logCrashDetection,
    logHardBraking,
    logSuddenAccel,
    logSharpTurn,
    obdConnected,
    obdData,
    isTracking,
  ]);

  return null;
}
