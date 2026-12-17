"use client";

import {
  getNotificationPermission,
  playAlarmChime,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
  stopAlarmChime,
  unlockAlarmAudio,
} from "@/lib/alarm-sound";
import {
  appendLocalFocusLog,
  DEFAULT_FOCUS_TIMER_STATE,
  loadFocusTimerState,
  loadLocalFocusLogs,
  saveFocusTimerState,
} from "@/lib/local-storage";
import { formatCountdownMs } from "@/lib/schedule-utils";
import type {
  FocusLogEntry,
  FocusTimerState,
  StorageMode,
  StudySession,
  TrackName,
} from "@/types/schedule";
import { useCallback, useEffect, useRef, useState } from "react";

const BASE_DOC_TITLE = "Personal Study Tracker — Jadwal Belajar 8 Minggu";

export function useFocusTimer(mode: StorageMode) {
  const [timer, setTimer] = useState<FocusTimerState>(DEFAULT_FOCUS_TIMER_STATE);
  const [displayMs, setDisplayMs] = useState<number>(
    DEFAULT_FOCUS_TIMER_STATE.remainingMs
  );
  const [focusLogs, setFocusLogs] = useState<FocusLogEntry[]>([]);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  const [isHydrated, setIsHydrated] = useState(false);

  const lastCompletedKeyRef = useRef<string | null>(null);

  // Hydrate timer state & focus logs from localStorage on mount
  useEffect(() => {
    const stored = loadFocusTimerState();
    setTimer(stored);
    if (stored.status === "running" && stored.targetEndAt !== null) {
      setDisplayMs(Math.max(0, stored.targetEndAt - Date.now()));
    } else {
      setDisplayMs(stored.remainingMs);
    }
    setFocusLogs(loadLocalFocusLogs());
    setNotifPermission(getNotificationPermission());
    setIsHydrated(true);
  }, []);

  // Persist timer changes to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    saveFocusTimerState(timer);
  }, [isHydrated, timer]);

  const recordCompletedLog = useCallback(
    async (completedState: FocusTimerState, endedAtMs: number) => {
      const entry: FocusLogEntry = {
        id: `fl-${endedAtMs}`,
        sessionId: completedState.sessionId,
        track: completedState.track,
        topic: completedState.topic,
        plannedMinutes: completedState.plannedMinutes,
        startedAt: new Date(
          completedState.startedAt ??
            endedAtMs - completedState.plannedMinutes * 60_000
        ).toISOString(),
        endedAt: new Date(endedAtMs).toISOString(),
        status: "completed",
      };

      const updatedLogs = appendLocalFocusLog(entry);
      setFocusLogs(updatedLogs);

      if (mode === "supabase") {
        try {
          await fetch("/api/focus-logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(entry),
          });
        } catch {
          // Fallback diam-diam jika tabel focus_logs belum dimigrasi atau offline
        }
      }
    },
    [mode]
  );

  // Timestamp-based countdown synchronization (immune to background tab throttling)
  useEffect(() => {
    if (!isHydrated) return;

    const syncTimerClock = () => {
      if (timer.status !== "running" || timer.targetEndAt === null) {
        return;
      }

      const now = Date.now();
      const remaining = Math.max(0, timer.targetEndAt - now);
      setDisplayMs(remaining);

      if (remaining <= 0) {
        const completionKey = `${timer.startedAt ?? 0}:${timer.targetEndAt}`;
        if (lastCompletedKeyRef.current === completionKey) return;
        lastCompletedKeyRef.current = completionKey;

        const completedState: FocusTimerState = {
          ...timer,
          status: "completed",
          targetEndAt: null,
          remainingMs: 0,
          completedAt: now,
        };
        setTimer(completedState);
        setDisplayMs(0);

        if (timer.soundEnabled) {
          void playAlarmChime({ repeat: 3, volume: timer.alarmVolume });
        }
        if (timer.notificationsEnabled) {
          sendBrowserNotification(
            `Waktu Fokus Selesai · ${timer.track}`,
            `${timer.topic} (${timer.plannedMinutes} menit) telah selesai.`
          );
        }
        void recordCompletedLog(completedState, now);
      }
    };

    syncTimerClock();

    if (timer.status !== "running") {
      return;
    }

    const intervalId = window.setInterval(syncTimerClock, 250);
    const onVisibilityOrFocus = () => syncTimerClock();

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
    };
  }, [isHydrated, recordCompletedLog, timer]);

  // Update browser tab title when timer is running or completed
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (timer.status === "running") {
      document.title = `${formatCountdownMs(displayMs)} · ${timer.track} — Study Tracker`;
    } else if (timer.status === "completed") {
      document.title = `Selesai! · ${timer.topic} — Study Tracker`;
    } else {
      document.title = BASE_DOC_TITLE;
    }
  }, [displayMs, timer.status, timer.topic, timer.track]);

  const startTimer = useCallback(() => {
    void unlockAlarmAudio();
    stopAlarmChime();

    setTimer((prev) => {
      const now = Date.now();
      const durationMs =
        prev.status === "paused" && prev.remainingMs > 0
          ? prev.remainingMs
          : prev.plannedMinutes * 60_000;

      const next: FocusTimerState = {
        ...prev,
        status: "running",
        startedAt: prev.status === "paused" ? (prev.startedAt ?? now) : now,
        targetEndAt: now + durationMs,
        remainingMs: durationMs,
        completedAt: null,
      };
      setDisplayMs(durationMs);
      return next;
    });
  }, []);

  const pauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.status !== "running" || prev.targetEndAt === null) return prev;
      const remaining = Math.max(0, prev.targetEndAt - Date.now());
      setDisplayMs(remaining);
      return {
        ...prev,
        status: "paused",
        targetEndAt: null,
        remainingMs: remaining,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    stopAlarmChime();
    lastCompletedKeyRef.current = null;
    setTimer((prev) => {
      const fullMs = prev.plannedMinutes * 60_000;
      setDisplayMs(fullMs);
      return {
        ...prev,
        status: "idle",
        startedAt: null,
        targetEndAt: null,
        remainingMs: fullMs,
        completedAt: null,
      };
    });
  }, []);

  const dismissAlarmModal = useCallback(() => {
    stopAlarmChime();
    setTimer((prev) => {
      if (prev.status !== "completed") return prev;
      const fullMs = prev.plannedMinutes * 60_000;
      setDisplayMs(fullMs);
      return {
        ...prev,
        status: "idle",
        startedAt: null,
        targetEndAt: null,
        remainingMs: fullMs,
        completedAt: null,
      };
    });
  }, []);

  const loadSessionIntoTimer = useCallback(
    (session: StudySession, options?: { autoStart?: boolean }) => {
      void unlockAlarmAudio();
      stopAlarmChime();
      lastCompletedKeyRef.current = null;

      const durationMs = Math.max(1, session.duration_minutes) * 60_000;
      const now = Date.now();
      const autoStart = Boolean(options?.autoStart);

      const next: FocusTimerState = {
        ...timer,
        sessionId: session.id,
        topic: session.topic,
        track: session.track,
        plannedMinutes: session.duration_minutes,
        status: autoStart ? "running" : "idle",
        startedAt: autoStart ? now : null,
        targetEndAt: autoStart ? now + durationMs : null,
        remainingMs: durationMs,
        completedAt: null,
      };
      setTimer(next);
      setDisplayMs(durationMs);
    },
    [timer]
  );

  const setManualConfig = useCallback(
    (patch: {
      topic?: string;
      track?: TrackName;
      plannedMinutes?: number;
      clearSessionLink?: boolean;
    }) => {
      stopAlarmChime();
      setTimer((prev) => {
        const nextMinutes =
          patch.plannedMinutes !== undefined
            ? Math.min(360, Math.max(1, Math.round(patch.plannedMinutes)))
            : prev.plannedMinutes;
        const fullMs = nextMinutes * 60_000;
        const shouldResetClock =
          patch.plannedMinutes !== undefined && prev.status !== "running";

        if (shouldResetClock) {
          setDisplayMs(fullMs);
        }

        return {
          ...prev,
          sessionId: patch.clearSessionLink ? null : prev.sessionId,
          topic: patch.topic !== undefined ? patch.topic : prev.topic,
          track: patch.track !== undefined ? patch.track : prev.track,
          plannedMinutes: nextMinutes,
          status: shouldResetClock ? "idle" : prev.status,
          remainingMs: shouldResetClock ? fullMs : prev.remainingMs,
          targetEndAt: shouldResetClock ? null : prev.targetEndAt,
          completedAt: shouldResetClock ? null : prev.completedAt,
        };
      });
    },
    []
  );

  const toggleSound = useCallback(() => {
    setTimer((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const toggleNotifications = useCallback(async () => {
    const currentPerm = getNotificationPermission();
    if (currentPerm === "default") {
      const nextPerm = await requestBrowserNotificationPermission();
      setNotifPermission(nextPerm);
      setTimer((prev) => ({
        ...prev,
        notificationsEnabled: nextPerm === "granted",
      }));
      return;
    }

    setNotifPermission(currentPerm);
    setTimer((prev) => ({
      ...prev,
      notificationsEnabled: !prev.notificationsEnabled,
    }));
  }, []);

  const testAlarm = useCallback(async () => {
    await unlockAlarmAudio();
    await playAlarmChime({ repeat: 1, volume: timer.alarmVolume });
    if (timer.notificationsEnabled && getNotificationPermission() === "granted") {
      sendBrowserNotification(
        "Tes Alarm Focus Timer",
        "Suara dan notifikasi Focus Timer siap digunakan."
      );
    }
  }, [timer.alarmVolume, timer.notificationsEnabled]);

  return {
    timer,
    displayMs,
    focusLogs,
    notifPermission,
    startTimer,
    pauseTimer,
    resetTimer,
    dismissAlarmModal,
    loadSessionIntoTimer,
    setManualConfig,
    toggleSound,
    toggleNotifications,
    testAlarm,
  };
}
