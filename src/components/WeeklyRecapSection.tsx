"use client";

import { TrackBadge } from "@/components/TrackBadge";
import { STUDY_TRACKS, TRACK_STYLES } from "@/lib/constants";
import {
  computeWeeklyStudyRecap,
  formatDuration,
  formatWeeklyEvaluationMarkdown,
} from "@/lib/schedule-utils";
import type {
  EvaluationChecklistItem,
  StudyWeek,
  TrackName,
} from "@/types/schedule";
import {
  Award,
  BarChart3,
  BookCheck,
  Check,
  CheckSquare,
  ClipboardCopy,
  Clock,
  Target,
} from "lucide-react";
import { useMemo, useState } from "react";

interface WeeklyRecapSectionProps {
  week: StudyWeek;
  pendingChecklistIds: Record<string, boolean>;
  onToggleChecklist: (item: EvaluationChecklistItem) => void;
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

export function WeeklyRecapSection({
  week,
  pendingChecklistIds,
  onToggleChecklist,
}: WeeklyRecapSectionProps) {
  const [topicTrackFilter, setTopicTrackFilter] = useState<TrackName | "ALL">(
    "ALL"
  );
  const [copied, setCopied] = useState(false);

  const recap = useMemo(() => computeWeeklyStudyRecap(week), [week]);

  const visibleCompletedTopics = useMemo(() => {
    if (topicTrackFilter === "ALL") return recap.completedStudyTopics;
    return recap.completedStudyTopics.filter(
      (item) => item.track === topicTrackFilter
    );
  }, [recap.completedStudyTopics, topicTrackFilter]);

  async function handleCopyMarkdown() {
    const markdown = formatWeeklyEvaluationMarkdown(week);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-label={`Rekap Mingguan Otomatis Minggu ${week.week}`}
      className="space-y-6"
    >
      {/* Header Evaluasi Jumat */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200">
              <Award className="h-3.5 w-3.5" />
              <span>Rekap Otomatis & Evaluasi Jumat · Minggu {week.week}</span>
            </div>
            <h2 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
              {week.theme}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Dihitung otomatis dari sesi belajar (<code>type: study</code>)
              yang telah Anda tandai selesai pada Minggu {week.week}.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-300">
                  Ringkasan Disalin!
                </span>
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span>Salin Ringkasan Markdown</span>
              </>
            )}
          </button>
        </div>

        {/* 3 KPI Ringkas Evaluasi */}
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sesi Belajar Selesai
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {recap.overallStudy.percentage}%
              </span>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {recap.overallStudy.completedStudySessions}/
                {recap.overallStudy.totalStudySessions} sesi
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
                style={{ width: `${recap.overallStudy.percentage}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Waktu Belajar Tercapai
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {recap.overallStudy.completedStudyMinutes} mnt
              </span>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                ({formatDuration(recap.overallStudy.completedStudyMinutes)})
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Dari target mingguan{" "}
              <strong className="text-slate-700 dark:text-slate-200">
                {recap.overallStudy.totalStudyMinutes} mnt
              </strong>{" "}
              ({formatDuration(recap.overallStudy.totalStudyMinutes)})
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Checklist Evaluasi Jumat
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {recap.checklistPercentage}%
              </span>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {recap.checklistCompleted}/{recap.checklistTotal} poin
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                style={{ width: `${recap.checklistPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Persentase & Total Menit per Track */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>Capaian Otomatis per Track (Senin–Jumat)</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {recap.byTrack.map((item) => {
            const style = TRACK_STYLES[item.track];
            return (
              <div
                key={item.track}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <TrackBadge track={item.track} compact />
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {item.percentage}%
                    </span>
                    <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300">
                      {item.completedSessions}/{item.totalSessions} sesi
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.progressBar}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {item.completedMinutes} / {item.totalMinutes} mnt (
                    {formatDuration(item.completedMinutes)})
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Layout Dua Kolom: Materi Selesai + Weekly Recap & Evaluation Checklist */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kiri: Daftar Topik / Materi Selesai */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <BookCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Materi Selesai Minggu {week.week}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {visibleCompletedTopics.length} topik selesai tercatat dari
                  sesi yang sudah diceklis.
                </p>
              </div>
            </div>

            {/* Filter Track untuk daftar topik selesai */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTopicTrackFilter("ALL")}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  topicTrackFilter === "ALL"
                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Semua ({recap.completedStudyTopics.length})
              </button>
              {STUDY_TRACKS.map((track) => {
                const count =
                  recap.byTrack.find((b) => b.track === track)
                    ?.completedSessions ?? 0;
                const isSelected = topicTrackFilter === track;
                return (
                  <button
                    key={track}
                    type="button"
                    onClick={() => setTopicTrackFilter(track)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      isSelected
                        ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {TRACK_STYLES[track].shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {visibleCompletedTopics.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-800/30">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Belum ada sesi belajar yang ditandai selesai pada filter ini.
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Centang sesi di tab <strong>Jadwal Harian</strong> atau
                  selesaikan lewat <strong>Focus Timer</strong> untuk melihatnya
                  muncul otomatis di sini.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {visibleCompletedTopics.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                          {item.day} · {item.startTime}–{item.endTime}
                        </span>
                        <TrackBadge track={item.track} compact />
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.topic}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" />
                      {item.durationMinutes} mnt
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Target Mingguan */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Target className="h-4 w-4" />
              <span>Target Minggu {week.week}</span>
            </div>
            <ul className="mt-3 space-y-2">
              {week.weekly_goals.map((goal, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Kanan: Evaluation Checklist + Recap Kurikulum */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <CheckSquare className="h-4 w-4" />
                <span>Evaluation Checklist</span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {recap.checklistCompleted}/{recap.checklistTotal}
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
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                      item.is_completed
                        ? "border-emerald-200 bg-emerald-50/70 text-slate-500 dark:border-emerald-800/80 dark:bg-emerald-950/30 dark:text-slate-400"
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
                          : "font-medium"
                      }
                    >
                      {item.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Poin Kunci <code>weekly_recap</code>
            </h3>
            <div className="mt-3 space-y-2.5">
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
        </div>
      </div>
    </section>
  );
}
