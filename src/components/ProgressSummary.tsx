import { TRACK_STYLES } from "@/lib/constants";
import {
  computeSessionStats,
  computeWeeklyTrackBreakdown,
  formatDuration,
} from "@/lib/schedule-utils";
import type { DayName, StudyWeek } from "@/types/schedule";
import { CalendarCheck2, Flame } from "lucide-react";

interface ProgressSummaryProps {
  week: StudyWeek;
  selectedDay: DayName;
}

export function ProgressSummary({ week, selectedDay }: ProgressSummaryProps) {
  const daySchedule = week.days.find((d) => d.day === selectedDay);
  const dailyStats = computeSessionStats(daySchedule?.sessions ?? []);
  const allWeekSessions = week.days.flatMap((d) => d.sessions);
  const weeklyStats = computeSessionStats(allWeekSessions);
  const trackBreakdown = computeWeeklyTrackBreakdown(week).filter(
    (item) => item.track !== "Break"
  );

  return (
    <section
      aria-label="Ringkasan Progress"
      className="grid gap-4 lg:grid-cols-2"
    >
      {/* Daily Progress Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <CalendarCheck2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Progress Harian · {selectedDay}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {dailyStats.percentage}%
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                ({dailyStats.completedSessions}/{dailyStats.totalSessions} sesi)
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-indigo-50 px-3 py-1.5 text-right dark:bg-indigo-950/60">
            <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
              Sesi Belajar
            </p>
            <p className="font-mono text-xs font-semibold text-indigo-900 dark:text-indigo-100">
              {formatDuration(dailyStats.completedStudyMinutes)} /{" "}
              {formatDuration(dailyStats.totalStudyMinutes)}
            </p>
          </div>
        </div>

        <div
          className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={dailyStats.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress harian ${selectedDay}`}
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 ease-out dark:bg-indigo-500"
            style={{ width: `${dailyStats.percentage}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Fokus belajar selesai:{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              {dailyStats.completedStudySessions}/{dailyStats.totalStudySessions}
            </strong>{" "}
            sesi ({dailyStats.studyPercentage}%)
          </span>
          <span className="font-mono">
            Total durasi: {formatDuration(dailyStats.completedMinutes)} /{" "}
            {formatDuration(dailyStats.totalMinutes)}
          </span>
        </div>
      </div>

      {/* Weekly Progress Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Progress Mingguan · Minggu {week.week}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {weeklyStats.percentage}%
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                ({weeklyStats.completedSessions}/{weeklyStats.totalSessions} sesi)
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-right dark:bg-emerald-950/60">
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              Total Belajar
            </p>
            <p className="font-mono text-xs font-semibold text-emerald-900 dark:text-emerald-100">
              {formatDuration(weeklyStats.completedStudyMinutes)} /{" "}
              {formatDuration(weeklyStats.totalStudyMinutes)}
            </p>
          </div>
        </div>

        <div
          className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={weeklyStats.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress mingguan minggu ${week.week}`}
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300 ease-out dark:bg-emerald-500"
            style={{ width: `${weeklyStats.percentage}%` }}
          />
        </div>

        {/* Per-track mini progress pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {trackBreakdown.map((item) => {
            const style = TRACK_STYLES[item.track];
            return (
              <span
                key={item.track}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                title={`${item.track}: ${item.completed}/${item.total} sesi selesai`}
              >
                <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                <span className="font-medium">{style.shortLabel}:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {item.completed}/{item.total}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
