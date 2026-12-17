import { DAYS_ORDER } from "@/lib/constants";
import { getSeedWeeks } from "@/lib/schedule-utils";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  DayName,
  EvaluationChecklistItem,
  SchedulePayload,
  SessionType,
  StudySession,
  StudyWeek,
  TrackName,
} from "@/types/schedule";

interface DbWeekRow {
  week_number: number;
  theme: string;
  weekly_goals: string[];
  recap_summaries: {
    cyber_security_vdp?: string[];
    python?: string[];
    cpp?: string[];
    english?: string[];
    iot?: string[];
  };
}

interface DbSessionRow {
  id: string;
  week_number: number;
  day_name: DayName;
  day_order: number;
  session_order: number;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  session_type: SessionType;
  track: TrackName;
  topic: string;
  practical_task: string;
  is_completed: boolean;
}

interface DbChecklistRow {
  id: string;
  week_number: number;
  item_order: number;
  text: string;
  is_completed: boolean;
}

export async function fetchScheduleFromServer(): Promise<SchedulePayload> {
  const defaultStartDate =
    process.env.NEXT_PUBLIC_PROGRAM_START_DATE?.trim() || null;

  if (!isSupabaseConfigured()) {
    return {
      mode: "local",
      needsSeed: false,
      weeks: getSeedWeeks(),
      programStartDate: defaultStartDate,
    };
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      mode: "local",
      needsSeed: false,
      weeks: getSeedWeeks(),
      programStartDate: defaultStartDate,
    };
  }

  try {
    const [weeksRes, sessionsRes, checklistRes, settingsRes] = await Promise.all([
      supabase
        .from("study_weeks")
        .select("week_number, theme, weekly_goals, recap_summaries")
        .order("week_number", { ascending: true }),
      supabase
        .from("study_sessions")
        .select(
          "id, week_number, day_name, day_order, session_order, start_time, end_time, duration_minutes, session_type, track, topic, practical_task, is_completed"
        )
        .order("week_number", { ascending: true })
        .order("day_order", { ascending: true })
        .order("session_order", { ascending: true }),
      supabase
        .from("weekly_evaluation_items")
        .select("id, week_number, item_order, text, is_completed")
        .order("week_number", { ascending: true })
        .order("item_order", { ascending: true }),
      supabase
        .from("study_tracker_settings")
        .select("key, value")
        .eq("key", "program_start_date")
        .maybeSingle(),
    ]);

    if (weeksRes.error || sessionsRes.error || checklistRes.error) {
      console.error("Supabase query failed, falling back to local seed:", {
        weeksError: weeksRes.error?.message,
        sessionsError: sessionsRes.error?.message,
        checklistError: checklistRes.error?.message,
      });
      return {
        mode: "local",
        needsSeed: false,
        weeks: getSeedWeeks(),
        programStartDate: defaultStartDate,
      };
    }

    const weekRows = (weeksRes.data ?? []) as DbWeekRow[];
    if (weekRows.length === 0) {
      return {
        mode: "supabase",
        needsSeed: true,
        weeks: getSeedWeeks(),
        programStartDate: defaultStartDate,
      };
    }

    const sessionsByWeekDay = new Map<string, StudySession[]>();
    for (const row of (sessionsRes.data ?? []) as DbSessionRow[]) {
      const key = `${row.week_number}:${row.day_name}`;
      const list = sessionsByWeekDay.get(key) ?? [];
      list.push({
        id: row.id,
        start_time: row.start_time,
        end_time: row.end_time,
        duration_minutes: row.duration_minutes,
        type: row.session_type,
        track: row.track,
        topic: row.topic,
        practical_task: row.practical_task,
        is_completed: row.is_completed,
      });
      sessionsByWeekDay.set(key, list);
    }

    const checklistByWeek = new Map<number, EvaluationChecklistItem[]>();
    for (const row of (checklistRes.data ?? []) as DbChecklistRow[]) {
      const list = checklistByWeek.get(row.week_number) ?? [];
      list.push({
        id: row.id,
        text: row.text,
        is_completed: row.is_completed,
      });
      checklistByWeek.set(row.week_number, list);
    }

    const weeks: StudyWeek[] = weekRows.map((w) => ({
      week: w.week_number,
      theme: w.theme,
      weekly_goals: Array.isArray(w.weekly_goals) ? w.weekly_goals : [],
      days: DAYS_ORDER.map((day) => ({
        day,
        sessions: sessionsByWeekDay.get(`${w.week_number}:${day}`) ?? [],
      })),
      weekly_recap: {
        cyber_security_vdp: w.recap_summaries?.cyber_security_vdp ?? [],
        python: w.recap_summaries?.python ?? [],
        cpp: w.recap_summaries?.cpp ?? [],
        english: w.recap_summaries?.english ?? [],
        iot: w.recap_summaries?.iot ?? [],
        evaluation_checklist: checklistByWeek.get(w.week_number) ?? [],
      },
    }));

    const dbStartDate =
      typeof settingsRes.data?.value === "string"
        ? settingsRes.data.value
        : defaultStartDate;

    return {
      mode: "supabase",
      needsSeed: false,
      weeks,
      programStartDate: dbStartDate,
    };
  } catch (error) {
    console.error("Unexpected Supabase error, falling back to local mode:", error);
    return {
      mode: "local",
      needsSeed: false,
      weeks: getSeedWeeks(),
      programStartDate: defaultStartDate,
    };
  }
}
