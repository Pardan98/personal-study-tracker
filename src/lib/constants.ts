import type { DayName, TrackName } from "@/types/schedule";

export const DAYS_ORDER: DayName[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
];

export const DAY_TO_ORDER: Record<DayName, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
};

export const STUDY_TRACKS: TrackName[] = [
  "Cyber Security & VDP",
  "Python",
  "C++",
  "English",
  "IoT",
];

export const ALL_TRACKS: TrackName[] = [...STUDY_TRACKS, "Break"];

export interface TrackStyleConfig {
  badge: string;
  dot: string;
  borderAccent: string;
  progressBar: string;
  shortLabel: string;
}

export const TRACK_STYLES: Record<TrackName, TrackStyleConfig> = {
  "Cyber Security & VDP": {
    badge:
      "bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-inset ring-rose-600/10 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70 dark:ring-rose-400/20",
    dot: "bg-rose-500 dark:bg-rose-400",
    borderAccent: "border-l-rose-500 dark:border-l-rose-400",
    progressBar: "bg-rose-500",
    shortLabel: "CyberSec & VDP",
  },
  Python: {
    badge:
      "bg-amber-50 text-amber-800 border-amber-200 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70 dark:ring-amber-400/20",
    dot: "bg-amber-500 dark:bg-amber-400",
    borderAccent: "border-l-amber-500 dark:border-l-amber-400",
    progressBar: "bg-amber-500",
    shortLabel: "Python",
  },
  "C++": {
    badge:
      "bg-sky-50 text-sky-700 border-sky-200 ring-1 ring-inset ring-sky-600/15 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/70 dark:ring-sky-400/20",
    dot: "bg-sky-500 dark:bg-sky-400",
    borderAccent: "border-l-sky-500 dark:border-l-sky-400",
    progressBar: "bg-sky-500",
    shortLabel: "C++",
  },
  English: {
    badge:
      "bg-violet-50 text-violet-700 border-violet-200 ring-1 ring-inset ring-violet-600/15 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800/70 dark:ring-violet-400/20",
    dot: "bg-violet-500 dark:bg-violet-400",
    borderAccent: "border-l-violet-500 dark:border-l-violet-400",
    progressBar: "bg-violet-500",
    shortLabel: "English",
  },
  IoT: {
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70 dark:ring-emerald-400/20",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    borderAccent: "border-l-emerald-500 dark:border-l-emerald-400",
    progressBar: "bg-emerald-500",
    shortLabel: "IoT",
  },
  Break: {
    badge:
      "bg-slate-100 text-slate-600 border-slate-200 ring-1 ring-inset ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:ring-slate-400/15",
    dot: "bg-slate-400 dark:bg-slate-400",
    borderAccent: "border-l-slate-300 dark:border-l-slate-600",
    progressBar: "bg-slate-400",
    shortLabel: "Break",
  },
};

export const LOCAL_STORAGE_KEY = "pst_study_tracker_state_v1";
export const FOCUS_TIMER_STORAGE_KEY = "pst_focus_timer_state_v1";
export const FOCUS_LOGS_STORAGE_KEY = "pst_focus_logs_v1";
export const THEME_STORAGE_KEY = "pst_theme_preference_v1";
