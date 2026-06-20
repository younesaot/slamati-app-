import { create } from "zustand";

export const useTrackingStore = create((set, get) => ({
  // Location tracking
  isTracking: false,
  trackingInterval: 10000,
  locationHistory: [],

  // OBD-II
  obdConnected: false,
  obdIp: "192.168.0.10",
  obdPort: "35000",
  obdData: { speed: null, rpm: null, fuel: null, temp: null },

  // Notifications
  notificationsEnabled: true,
  crashAlertsEnabled: true,
  safetyTipsEnabled: true,

  // Real driving events logged from sensors
  drivingEvents: {
    crashDetections: 0,
    hardBrakingEvents: 0,
    suddenAccelEvents: 0,
    sharpTurnEvents: 0,
    sessionStartedAt: null,
    lastEventAt: null,
  },
  safetyScore: 100,

  // Setters
  setTracking: (val) =>
    set((state) => ({
      isTracking: val,
      drivingEvents:
        val && !state.drivingEvents.sessionStartedAt
          ? { ...state.drivingEvents, sessionStartedAt: Date.now() }
          : state.drivingEvents,
    })),

  setTrackingInterval: (val) => set({ trackingInterval: val }),
  addLocation: (loc) =>
    set((state) => ({
      locationHistory: [...state.locationHistory.slice(-199), loc],
    })),
  clearLocationHistory: () => set({ locationHistory: [] }),
  setObdConnected: (val) => set({ obdConnected: val }),
  setObdIp: (val) => set({ obdIp: val }),
  setObdPort: (val) => set({ obdPort: val }),
  setObdData: (data) =>
    set((state) => ({ obdData: { ...state.obdData, ...data } })),
  setNotificationsEnabled: (val) => set({ notificationsEnabled: val }),
  setCrashAlertsEnabled: (val) => set({ crashAlertsEnabled: val }),
  setSafetyTipsEnabled: (val) => set({ safetyTipsEnabled: val }),

  // Driving event loggers (called by CrashDetection sensor analysis)
  logCrashDetection: () =>
    set((state) => ({
      drivingEvents: {
        ...state.drivingEvents,
        crashDetections: state.drivingEvents.crashDetections + 1,
        lastEventAt: Date.now(),
      },
      safetyScore: Math.max(0, state.safetyScore - 20),
    })),

  logHardBraking: () =>
    set((state) => ({
      drivingEvents: {
        ...state.drivingEvents,
        hardBrakingEvents: state.drivingEvents.hardBrakingEvents + 1,
        lastEventAt: Date.now(),
      },
      safetyScore: Math.max(0, state.safetyScore - 3),
    })),

  logSuddenAccel: () =>
    set((state) => ({
      drivingEvents: {
        ...state.drivingEvents,
        suddenAccelEvents: state.drivingEvents.suddenAccelEvents + 1,
        lastEventAt: Date.now(),
      },
      safetyScore: Math.max(0, state.safetyScore - 2),
    })),

  logSharpTurn: () =>
    set((state) => ({
      drivingEvents: {
        ...state.drivingEvents,
        sharpTurnEvents: state.drivingEvents.sharpTurnEvents + 1,
        lastEventAt: Date.now(),
      },
      safetyScore: Math.max(0, state.safetyScore - 2),
    })),

  resetDrivingSession: () =>
    set({
      drivingEvents: {
        crashDetections: 0,
        hardBrakingEvents: 0,
        suddenAccelEvents: 0,
        sharpTurnEvents: 0,
        sessionStartedAt: Date.now(),
        lastEventAt: null,
      },
      safetyScore: 100,
      locationHistory: [],
    }),

  // ── Demo / Simulation mode ──────────────────────────────────────
  // Home screen watches simulationPending and triggers emergency when true
  simulationPending: false,
  simulationScenario: null, // { type, gForce, speedBefore, speedAfter, notes }

  triggerSimulation: () =>
    set((state) => ({
      simulationPending: true,
      simulationScenario: {
        type: "crash",
        gForce: 5.0,
        speedBefore: 80,
        speedAfter: 0,
        notes: "محاكاة عامة",
      },
      drivingEvents: {
        ...state.drivingEvents,
        crashDetections: state.drivingEvents.crashDetections + 1,
        lastEventAt: Date.now(),
      },
      safetyScore: Math.max(0, state.safetyScore - 20),
      obdData: { ...state.obdData, speed: 0 },
    })),

  triggerSimulationScenario: (scenario) =>
    set((state) => {
      const isCrash = scenario.type === "crash" || scenario.gForce >= 3.0;
      return {
        simulationPending: true,
        simulationScenario: scenario,
        drivingEvents: {
          ...state.drivingEvents,
          crashDetections: isCrash
            ? state.drivingEvents.crashDetections + 1
            : state.drivingEvents.crashDetections,
          hardBrakingEvents:
            scenario.type === "hard_brake"
              ? state.drivingEvents.hardBrakingEvents + 1
              : state.drivingEvents.hardBrakingEvents,
          suddenAccelEvents:
            scenario.type === "sudden_accel"
              ? state.drivingEvents.suddenAccelEvents + 1
              : state.drivingEvents.suddenAccelEvents,
          sharpTurnEvents:
            scenario.type === "sharp_turn"
              ? state.drivingEvents.sharpTurnEvents + 1
              : state.drivingEvents.sharpTurnEvents,
          lastEventAt: Date.now(),
        },
        safetyScore: Math.max(
          0,
          state.safetyScore -
            (isCrash ? 20 : scenario.type === "hard_brake" ? 5 : 3),
        ),
        obdData: { ...state.obdData, speed: scenario.speedAfter ?? 0 },
      };
    }),

  clearSimulation: () =>
    set({ simulationPending: false, simulationScenario: null }),
}));
