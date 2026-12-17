export type DayName = "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat";

export type SessionType = "study" | "break";

export type TrackName =
  | "Cyber Security & VDP"
  | "Python"
  | "C++"
  | "English"
  | "IoT"
  | "Break";

export interface StudySession {
  id: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  type: SessionType;
  track: TrackName;
  topic: string;
  practical_task: string;
  is_completed: boolean;
}

export interface DaySchedule {
  day: DayName;
  sessions: StudySession[];
}

export interface EvaluationChecklistItem {
  id: string;
  text: string;
  is_completed: boolean;
}

export interface WeeklyRecap {
  cyber_security_vdp: string[];
  python: string[];
  cpp: string[];
  english: string[];
  iot: string[];
  evaluation_checklist: EvaluationChecklistItem[];
}

export interface StudyWeek {
  week: number;
  theme: string;
  weekly_goals: string[];
  days: DaySchedule[];
  weekly_recap: WeeklyRecap;
}

export interface ScheduleSeedData {
  weeks: StudyWeek[];
}

export type StorageMode = "supabase" | "local";

export type ThemePreference = "light" | "dark" | "system";

export interface SchedulePayload {
  mode: StorageMode;
  needsSeed: boolean;
  weeks: StudyWeek[];
  programStartDate: string | null;
}

export interface LocalTrackerState {
  completedSessions: Record<string, boolean>;
  completedChecklist: Record<string, boolean>;
  programStartDate?: string;
}

export type TimerStatus = "idle" | "running" | "paused" | "completed";

export interface FocusTimerState {
  sessionId: string | null;
  topic: string;
  track: TrackName;
  plannedMinutes: number;
  status: TimerStatus;
  startedAt: number | null;
  targetEndAt: number | null;
  remainingMs: number;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  alarmVolume: number;
  completedAt: number | null;
}

export interface FocusLogEntry {
  id: string;
  sessionId: string | null;
  track: TrackName;
  topic: string;
  plannedMinutes: number;
  startedAt: string;
  endedAt: string;
  status: "completed" | "cancelled";
}
