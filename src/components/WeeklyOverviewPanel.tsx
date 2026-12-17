"use client";

import { TrackBadge } from "@/components/TrackBadge";
import { TRACK_STYLES } from "@/lib/constants";
import { computeWeeklyStudyRecap, formatDuration } from "@/lib/schedule-utils";
import type { EvaluationChecklistItem, StudyWeek, TrackName } from "@/types/schedule";
import { ArrowRight, BarChart3, Check, CheckSquare, Target } from "lucide-react";
import { useMemo } from "react";

interface WeeklyOverviewPanelProps {
  week: StudyWeek;
  pendingChecklistIds: Record<string, boolean>;
  onToggleChecklist: (item: EvaluationChecklistItem) => void;
  onOpenWeeklyRecap?: () => void;
}

const RECAP_TRACKS: Array<{
  key: keyof Omit<StudyWeek["weekly_recap"], "evaluation_checklist">;
  track: TrackName;
}> = [
  { key: "cyber_security_vdp", track: "Cyber Security & VDP" },
  { key: "python", track: "Python" },
  { key: "cpp", track: "C++" },
  { key: "english", track: "English" },
  { key: "iot", track: "IoT" },
];

export function WeeklyOverviewPanel({
  week,
  pendingChecklistIds,
  onToggleChecklist,
  onOpenWeeklyRecap,
}: WeeklyOverviewPanelProps) {
  const recapStats = useMemo(() => computeWeeklyStudyRecap(week), [week]);
  const completedChecks = recapStats.checklistCompleted;
  const totalChecks = recapStats.checklistTotal;

  return (
    <aside className="space-y-4">
      {/* Rekap Otomatis per Track (Ringkas untuk Evaluasi Jumat) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Rekap Track · M{week.week}</span>
          </div>
          <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {recapStats.overallStudy.percentage}%
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {recapStats.byTrack.map((item) => {
            const style = TRACK_STYLES[item.track];
            return (
              <div key={item.track} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {style.shortLabel}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {item.completedSessions}/{item.totalSessions} (
                    {formatDuration(item.completedMinutes)}) ·{" "}
                    <strong className="text-slate-800 dark:text-slate-100">
                      {item.percentage}%
                    </strong>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.progressBar}`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {onOpenWeeklyRecap && (
          <button
            type="button"
            onClick={onOpenWeeklyRecap}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950"
          >
            <span>Buka Rekap & Evaluasi Jumat</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Tema & Target Mingguan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <Target className="h-4 w-4" />
          <span>Target Minggu {week.week}</span>
        </div>
        <h2 className="mt-2 text-base font-bold leading-snug text-slate-900 dark:text-slate-100">
          {week.theme}
        </h2>
        <ul className="mt-3 space-y-2">
          {week.weekly_goals.map((goal, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />
              <span>{goal}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Checklist Evaluasi Mingguan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <CheckSquare className="h-4 w-4" />
            <span>Evaluasi Minggu {week.week}</span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {completedChecks}/{totalChecks}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {week.weekly_recap.evaluation_checklist.map((item) => {
            const isPending = Boolean(pendingChecklistIds[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={item.is_completed}
                disabled={isPending}
                onClick={() => onToggleChecklist(item)}
                className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition ${
                  item.is_completed
                    ? "border-emerald-200 bg-emerald-50/60 text-slate-500 dark:border-emerald-800/80 dark:bg-emerald-950/30 dark:text-slate-400"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:border-slate-700"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                    item.is_completed
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900"
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <span
                  className={
                    item.is_completed
                      ? "line-through decoration-slate-400 dark:decoration-slate-600"
                      : ""
                  }
                >
                  {item.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Materi Mingguan per Track */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Recap Materi per Track
        </h3>
        <div className="mt-3 space-y-3">
          {RECAP_TRACKS.map(({ key, track }) => {
            const items = week.weekly_recap[key];
            if (!items || items.length === 0) return null;
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <TrackBadge track={track} compact />
                <ul className="mt-2 space-y-1">
                  {items.map((text, idx) => (
                    <li
                      key={idx}
                      className="text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                    >
                      • {text}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
