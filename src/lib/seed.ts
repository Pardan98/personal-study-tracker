import type { SupabaseClient } from "@supabase/supabase-js";
import { DAY_TO_ORDER } from "@/lib/constants";
import type { ScheduleSeedData } from "@/types/schedule";

export interface SeedResult {
  weeksUpserted: number;
  sessionsUpserted: number;
  checklistItemsUpserted: number;
  preservedExistingProgress: boolean;
}

interface ExistingCompletionRow {
  id: string;
  is_completed: boolean;
  completed_at: string | null;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Mengimpor seluruh data dari schedule_seed.json (weeks, days/sessions, dan weekly_recap)
 * ke PostgreSQL/Supabase secara idempoten (tanpa duplikasi saat dijalankan ulang).
 * Secara default mempertahankan status is_completed yang sudah ada di database.
 */
export async function seedDatabase(
  supabase: SupabaseClient,
  seedData: ScheduleSeedData,
  options: { resetProgress?: boolean } = {}
): Promise<SeedResult> {
  const resetProgress = Boolean(options.resetProgress);

  const existingSessionMap = new Map<string, ExistingCompletionRow>();
  const existingChecklistMap = new Map<string, ExistingCompletionRow>();

  if (!resetProgress) {
    const [sessionsRes, checklistRes] = await Promise.all([
      supabase
        .from("study_sessions")
        .select("id, is_completed, completed_at"),
      supabase
        .from("weekly_evaluation_items")
        .select("id, is_completed, completed_at"),
    ]);

    if (sessionsRes.error) {
      throw new Error(
        `Gagal membaca study_sessions yang ada: ${sessionsRes.error.message}`
      );
    }
    if (checklistRes.error) {
      throw new Error(
        `Gagal membaca weekly_evaluation_items yang ada: ${checklistRes.error.message}`
      );
    }

    for (const row of sessionsRes.data ?? []) {
      existingSessionMap.set(row.id, row as ExistingCompletionRow);
    }
    for (const row of checklistRes.data ?? []) {
      existingChecklistMap.set(row.id, row as ExistingCompletionRow);
    }
  }

  const weekRows = seedData.weeks.map((week) => ({
    week_number: week.week,
    theme: week.theme,
    weekly_goals: week.weekly_goals,
    recap_summaries: {
      cyber_security_vdp: week.weekly_recap.cyber_security_vdp,
      python: week.weekly_recap.python,
      cpp: week.weekly_recap.cpp,
      english: week.weekly_recap.english,
      iot: week.weekly_recap.iot,
    },
  }));

  const { error: weeksError } = await supabase
    .from("study_weeks")
    .upsert(weekRows, { onConflict: "week_number" });

  if (weeksError) {
    throw new Error(`Gagal upsert study_weeks: ${weeksError.message}`);
  }

  const sessionRows: Array<Record<string, unknown>> = [];
  const checklistRows: Array<Record<string, unknown>> = [];

  for (const week of seedData.weeks) {
    for (const day of week.days) {
      const dayOrder = DAY_TO_ORDER[day.day];
      day.sessions.forEach((session, idx) => {
        const existing = existingSessionMap.get(session.id);
        const isCompleted = resetProgress
          ? session.is_completed
          : (existing?.is_completed ?? session.is_completed);
        const completedAt = resetProgress
          ? session.is_completed
            ? new Date().toISOString()
            : null
          : (existing?.completed_at ??
            (session.is_completed ? new Date().toISOString() : null));

        sessionRows.push({
          id: session.id,
          week_number: week.week,
          day_name: day.day,
          day_order: dayOrder,
          session_order: idx + 1,
          start_time: session.start_time,
          end_time: session.end_time,
          duration_minutes: session.duration_minutes,
          session_type: session.type,
          track: session.track,
          topic: session.topic,
          practical_task: session.practical_task,
          is_completed: isCompleted,
          completed_at: completedAt,
        });
      });
    }

    week.weekly_recap.evaluation_checklist.forEach((item, idx) => {
      const existing = existingChecklistMap.get(item.id);
      const isCompleted = resetProgress
        ? item.is_completed
        : (existing?.is_completed ?? item.is_completed);
      const completedAt = resetProgress
        ? item.is_completed
          ? new Date().toISOString()
          : null
        : (existing?.completed_at ??
          (item.is_completed ? new Date().toISOString() : null));

      checklistRows.push({
        id: item.id,
        week_number: week.week,
        item_order: idx + 1,
        text: item.text,
        is_completed: isCompleted,
        completed_at: completedAt,
      });
    });
  }

  for (const chunk of chunkArray(sessionRows, 200)) {
    const { error } = await supabase
      .from("study_sessions")
      .upsert(chunk, { onConflict: "id" });

    if (error) {
      throw new Error(`Gagal upsert study_sessions: ${error.message}`);
    }
  }

  for (const chunk of chunkArray(checklistRows, 200)) {
    const { error } = await supabase
      .from("weekly_evaluation_items")
      .upsert(chunk, { onConflict: "id" });

    if (error) {
      throw new Error(
        `Gagal upsert weekly_evaluation_items: ${error.message}`
      );
    }
  }

  return {
    weeksUpserted: weekRows.length,
    sessionsUpserted: sessionRows.length,
    checklistItemsUpserted: checklistRows.length,
    preservedExistingProgress: !resetProgress,
  };
}
