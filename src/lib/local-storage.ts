import {
  FOCUS_LOGS_STORAGE_KEY,
  FOCUS_TIMER_STORAGE_KEY,
  LOCAL_STORAGE_KEY,
} from "@/lib/constants";
import type {
  FocusLogEntry,
  FocusTimerState,
  LocalTrackerState,
  StudyWeek,
} from "@/types/schedule";

const EMPTY_STATE: LocalTrackerState = {
  completedSessions: {},
  completedChecklist: {},
};

export function loadLocalTrackerState(): LocalTrackerState {
  if (typeof window === "undefined") return EMPTY_STATE;

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalTrackerState>;
    return {
      completedSessions: parsed.completedSessions ?? {},
      completedChecklist: parsed.completedChecklist ?? {},
      programStartDate: parsed.programStartDate,
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveLocalTrackerState(state: LocalTrackerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Gagal menyimpan state ke localStorage:", error);
  }
}

export function setLocalSessionCompleted(
  sessionId: string,
  isCompleted: boolean
): LocalTrackerState {
  const current = loadLocalTrackerState();
  const next: LocalTrackerState = {
    ...current,
    completedSessions: {
      ...current.completedSessions,
      [sessionId]: isCompleted,
    },
  };
  saveLocalTrackerState(next);
  return next;
}

export function setLocalChecklistCompleted(
  itemId: string,
  isCompleted: boolean
): LocalTrackerState {
  const current = loadLocalTrackerState();
  const next: LocalTrackerState = {
    ...current,
    completedChecklist: {
      ...current.completedChecklist,
      [itemId]: isCompleted,
    },
  };
  saveLocalTrackerState(next);
  return next;
}

export function setLocalProgramStartDate(
  programStartDate: string
): LocalTrackerState {
  const current = loadLocalTrackerState();
  const next: LocalTrackerState = {
    ...current,
    programStartDate,
  };
  saveLocalTrackerState(next);
  return next;
}

export function resetLocalTrackerState(): LocalTrackerState {
  const current = loadLocalTrackerState();
  const next: LocalTrackerState = {
    completedSessions: {},
    completedChecklist: {},
    programStartDate: current.programStartDate,
  };
  saveLocalTrackerState(next);
  return next;
}

export function applyLocalProgressToWeeks(
  weeks: StudyWeek[],
  state: LocalTrackerState
): StudyWeek[] {
  return weeks.map((week) => ({
    ...week,
    days: week.days.map((day) => ({
      ...day,
      sessions: day.sessions.map((session) => ({
        ...session,
        is_completed:
          state.completedSessions[session.id] ?? session.is_completed,
      })),
    })),
    weekly_recap: {
      ...week.weekly_recap,
      evaluation_checklist: week.weekly_recap.evaluation_checklist.map((item) => ({
        ...item,
        is_completed:
          state.completedChecklist[item.id] ?? item.is_completed,
      })),
    },
  }));
}

export const DEFAULT_FOCUS_TIMER_STATE: FocusTimerState = {
  sessionId: null,
  topic: "Fokus Belajar Mandiri",
  track: "Cyber Security & VDP",
  plannedMinutes: 25,
  status: "idle",
  startedAt: null,
  targetEndAt: null,
  remainingMs: 25 * 60_000,
  soundEnabled: true,
  notificationsEnabled: true,
  alarmVolume: 0.75,
  completedAt: null,
};

export function loadFocusTimerState(): FocusTimerState {
  if (typeof window === "undefined") return DEFAULT_FOCUS_TIMER_STATE;
  try {
    const raw = window.localStorage.getItem(FOCUS_TIMER_STORAGE_KEY);
    if (!raw) return DEFAULT_FOCUS_TIMER_STATE;
    const parsed = JSON.parse(raw) as Partial<FocusTimerState>;
    const plannedMinutes =
      typeof parsed.plannedMinutes === "number" && parsed.plannedMinutes > 0
        ? parsed.plannedMinutes
        : DEFAULT_FOCUS_TIMER_STATE.plannedMinutes;

    return {
      ...DEFAULT_FOCUS_TIMER_STATE,
      ...parsed,
      plannedMinutes,
      remainingMs:
        typeof parsed.remainingMs === "number" && parsed.remainingMs >= 0
          ? parsed.remainingMs
          : plannedMinutes * 60_000,
    };
  } catch {
    return DEFAULT_FOCUS_TIMER_STATE;
  }
}

export function saveFocusTimerState(state: FocusTimerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Gagal menyimpan state focus timer ke localStorage:", error);
  }
}

export function loadLocalFocusLogs(): FocusLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FOCUS_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FocusLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendLocalFocusLog(entry: FocusLogEntry): FocusLogEntry[] {
  const existing = loadLocalFocusLogs();
  const next = [entry, ...existing].slice(0, 50);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        FOCUS_LOGS_STORAGE_KEY,
        JSON.stringify(next)
      );
    } catch (error) {
      console.error("Gagal menyimpan focus log ke localStorage:", error);
    }
  }
  return next;
}
