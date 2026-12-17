import rawSeed from "@/data/schedule_seed.json";
import { DAYS_ORDER, STUDY_TRACKS } from "@/lib/constants";
import type {
  DayName,
  ScheduleSeedData,
  StudySession,
  StudyWeek,
  TrackName,
} from "@/types/schedule";

export function getSeedData(): ScheduleSeedData {
  return JSON.parse(JSON.stringify(rawSeed)) as ScheduleSeedData;
}

export function getSeedWeeks(): StudyWeek[] {
  return getSeedData().weeks;
}

export interface WibClockInfo {
  dateString: string; // YYYY-MM-DD in Asia/Jakarta
  isoWeekday: number; // 1 = Senin .. 7 = Minggu
  timeString: string; // HH:MM
  minutesSinceMidnight: number;
}

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function getWibClockInfo(now: Date = new Date()): WibClockInfo {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const year = get("year");
  const month = get("month");
  const day = get("day");
  const weekdayShort = get("weekday");
  const hourRaw = get("hour");
  const hour = hourRaw === "24" ? "00" : hourRaw;
  const minute = get("minute");

  const hoursNum = Number.parseInt(hour, 10);
  const minutesNum = Number.parseInt(minute, 10);

  return {
    dateString: `${year}-${month}-${day}`,
    isoWeekday: WEEKDAY_MAP[weekdayShort] ?? 1,
    timeString: `${hour}:${minute}`,
    minutesSinceMidnight: hoursNum * 60 + minutesNum,
  };
}

function parseYmdUtcMidnight(ymd: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  return Number.isNaN(utc) ? null : utc;
}

function formatUtcMidnightYmd(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Menghasilkan tanggal Senin minggu berjalan (WIB) sebagai default tanggal mulai program
 * sehingga saat pertama kali dibuka, Minggu 1 langsung aktif.
 */
export function getDefaultProgramStartDateWib(now: Date = new Date()): string {
  const wib = getWibClockInfo(now);
  const todayUtc = parseYmdUtcMidnight(wib.dateString) ?? Date.now();
  const daysSinceMonday = wib.isoWeekday - 1;
  return formatUtcMidnightYmd(todayUtc - daysSinceMonday * 86_400_000);
}

export interface ActiveTargetResolution {
  weekNumber: number;
  dayName: DayName;
  isWeekend: boolean;
  isBeforeProgram: boolean;
  isAfterProgram: boolean;
  wibClock: WibClockInfo;
}

export function resolveActiveTarget(
  programStartDate: string | null | undefined,
  now: Date = new Date(),
  totalWeeks: number = 8
): ActiveTargetResolution {
  const wibClock = getWibClockInfo(now);
  const effectiveStart =
    programStartDate && parseYmdUtcMidnight(programStartDate) !== null
      ? programStartDate
      : getDefaultProgramStartDateWib(now);

  const startMs = parseYmdUtcMidnight(effectiveStart)!;
  const todayMs = parseYmdUtcMidnight(wibClock.dateString)!;
  const diffDays = Math.floor((todayMs - startMs) / 86_400_000);

  const isWeekend = wibClock.isoWeekday > 5;
  const isBeforeProgram = diffDays < 0;
  const isAfterProgram = diffDays >= totalWeeks * 7;

  let weekNumber = 1;
  if (isBeforeProgram) {
    weekNumber = 1;
  } else if (isAfterProgram) {
    weekNumber = totalWeeks;
  } else {
    weekNumber = Math.min(
      totalWeeks,
      Math.max(1, Math.floor(diffDays / 7) + 1)
    );
  }

  let dayName: DayName = "Senin";
  if (isBeforeProgram) {
    dayName = "Senin";
  } else if (isAfterProgram) {
    dayName = "Jumat";
  } else if (isWeekend) {
    dayName = "Jumat";
  } else {
    dayName = DAYS_ORDER[wibClock.isoWeekday - 1] ?? "Senin";
  }

  return {
    weekNumber,
    dayName,
    isWeekend,
    isBeforeProgram,
    isAfterProgram,
    wibClock,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => Number.parseInt(n, 10));
  return (Number.isNaN(h) ? 0 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

export type SessionTimeStatus = "active" | "upcoming" | "past" | "other";

export function getSessionTimeStatus(
  session: StudySession,
  isViewingToday: boolean,
  wibMinutes: number
): SessionTimeStatus {
  if (!isViewingToday) return "other";
  const start = timeToMinutes(session.start_time);
  const end = timeToMinutes(session.end_time);
  if (wibMinutes >= start && wibMinutes < end) return "active";
  if (wibMinutes < start) return "upcoming";
  return "past";
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} jam` : `${hours}j ${rem}m`;
}

export interface ProgressCounts {
  completedSessions: number;
  totalSessions: number;
  completedMinutes: number;
  totalMinutes: number;
  completedStudySessions: number;
  totalStudySessions: number;
  completedStudyMinutes: number;
  totalStudyMinutes: number;
  percentage: number;
  studyPercentage: number;
}

export function computeSessionStats(sessions: StudySession[]): ProgressCounts {
  let completedSessions = 0;
  let completedMinutes = 0;
  let totalMinutes = 0;
  let completedStudySessions = 0;
  let totalStudySessions = 0;
  let completedStudyMinutes = 0;
  let totalStudyMinutes = 0;

  for (const s of sessions) {
    totalMinutes += s.duration_minutes;
    if (s.is_completed) {
      completedSessions += 1;
      completedMinutes += s.duration_minutes;
    }
    if (s.type === "study") {
      totalStudySessions += 1;
      totalStudyMinutes += s.duration_minutes;
      if (s.is_completed) {
        completedStudySessions += 1;
        completedStudyMinutes += s.duration_minutes;
      }
    }
  }

  const totalSessions = sessions.length;
  const percentage =
    totalSessions === 0
      ? 0
      : Math.round((completedSessions / totalSessions) * 100);
  const studyPercentage =
    totalStudySessions === 0
      ? 0
      : Math.round((completedStudySessions / totalStudySessions) * 100);

  return {
    completedSessions,
    totalSessions,
    completedMinutes,
    totalMinutes,
    completedStudySessions,
    totalStudySessions,
    completedStudyMinutes,
    totalStudyMinutes,
    percentage,
    studyPercentage,
  };
}

export interface TrackBreakdownItem {
  track: TrackName;
  completed: number;
  total: number;
  minutesCompleted: number;
  minutesTotal: number;
}

export function computeWeeklyTrackBreakdown(
  week: StudyWeek
): TrackBreakdownItem[] {
  const map = new Map<TrackName, TrackBreakdownItem>();
  for (const day of week.days) {
    for (const session of day.sessions) {
      const existing = map.get(session.track) ?? {
        track: session.track,
        completed: 0,
        total: 0,
        minutesCompleted: 0,
        minutesTotal: 0,
      };
      existing.total += 1;
      existing.minutesTotal += session.duration_minutes;
      if (session.is_completed) {
        existing.completed += 1;
        existing.minutesCompleted += session.duration_minutes;
      }
      map.set(session.track, existing);
    }
  }
  return Array.from(map.values());
}

export interface CompletedTopicItem {
  id: string;
  day: DayName;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  track: TrackName;
  topic: string;
}

export interface TrackRecapStat {
  track: TrackName;
  completedSessions: number;
  totalSessions: number;
  completedMinutes: number;
  totalMinutes: number;
  percentage: number;
  completedTopics: CompletedTopicItem[];
}

export interface WeeklyStudyRecapStats {
  overallStudy: ProgressCounts;
  byTrack: TrackRecapStat[];
  completedStudyTopics: CompletedTopicItem[];
  checklistCompleted: number;
  checklistTotal: number;
  checklistPercentage: number;
}

export function computeWeeklyStudyRecap(
  week: StudyWeek
): WeeklyStudyRecapStats {
  const allStudySessions = week.days.flatMap((d) =>
    d.sessions.filter((s) => s.type === "study")
  );
  const overallStudy = computeSessionStats(allStudySessions);

  const trackMap = new Map<TrackName, TrackRecapStat>();
  for (const track of STUDY_TRACKS) {
    trackMap.set(track, {
      track,
      completedSessions: 0,
      totalSessions: 0,
      completedMinutes: 0,
      totalMinutes: 0,
      percentage: 0,
      completedTopics: [],
    });
  }

  const completedStudyTopics: CompletedTopicItem[] = [];

  for (const daySchedule of week.days) {
    for (const session of daySchedule.sessions) {
      if (session.type !== "study") continue;
      const entry = trackMap.get(session.track);
      if (!entry) continue;

      entry.totalSessions += 1;
      entry.totalMinutes += session.duration_minutes;

      if (session.is_completed) {
        entry.completedSessions += 1;
        entry.completedMinutes += session.duration_minutes;
        const topicItem: CompletedTopicItem = {
          id: session.id,
          day: daySchedule.day,
          startTime: session.start_time,
          endTime: session.end_time,
          durationMinutes: session.duration_minutes,
          track: session.track,
          topic: session.topic,
        };
        entry.completedTopics.push(topicItem);
        completedStudyTopics.push(topicItem);
      }
    }
  }

  const byTrack = STUDY_TRACKS.map((track) => {
    const stat = trackMap.get(track)!;
    return {
      ...stat,
      percentage:
        stat.totalSessions === 0
          ? 0
          : Math.round((stat.completedSessions / stat.totalSessions) * 100),
    };
  });

  const checklistTotal = week.weekly_recap.evaluation_checklist.length;
  const checklistCompleted = week.weekly_recap.evaluation_checklist.filter(
    (item) => item.is_completed
  ).length;
  const checklistPercentage =
    checklistTotal === 0
      ? 0
      : Math.round((checklistCompleted / checklistTotal) * 100);

  return {
    overallStudy,
    byTrack,
    completedStudyTopics,
    checklistCompleted,
    checklistTotal,
    checklistPercentage,
  };
}

export function formatWeeklyEvaluationMarkdown(week: StudyWeek): string {
  const recap = computeWeeklyStudyRecap(week);
  const lines: string[] = [
    `# Evaluasi Minggu ${week.week}: ${week.theme}`,
    "",
    `- Progress Belajar: **${recap.overallStudy.percentage}%** (${recap.overallStudy.completedStudySessions}/${recap.overallStudy.totalStudySessions} sesi, ${formatDuration(recap.overallStudy.completedStudyMinutes)}/${formatDuration(recap.overallStudy.totalStudyMinutes)})`,
    `- Checklist Evaluasi: **${recap.checklistPercentage}%** (${recap.checklistCompleted}/${recap.checklistTotal})`,
    "",
    "## Progress per Track",
    ...recap.byTrack.map(
      (t) =>
        `- **${t.track}**: ${t.percentage}% (${t.completedSessions}/${t.totalSessions} sesi · ${t.completedMinutes}/${t.totalMinutes} mnt)`
    ),
    "",
    "## Materi Selesai Minggu Ini",
    ...(recap.completedStudyTopics.length > 0
      ? recap.completedStudyTopics.map(
          (item) =>
            `- [${item.day} ${item.startTime}] **${item.track}**: ${item.topic} (${item.durationMinutes} mnt)`
        )
      : ["- Belum ada sesi belajar yang ditandai selesai."]),
    "",
    "## Evaluation Checklist",
    ...week.weekly_recap.evaluation_checklist.map(
      (c) => `- [${c.is_completed ? "x" : " "}] ${c.text}`
    ),
  ];

  return lines.join("\n");
}

export function formatCountdownMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}`;
}
