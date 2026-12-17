"use client";

import { ALL_TRACKS, DAYS_ORDER, TRACK_STYLES } from "@/lib/constants";
import { computeSessionStats } from "@/lib/schedule-utils";
import type { DayName, StudyWeek, TrackName } from "@/types/schedule";
import { Calendar, Compass, Eye, EyeOff, Filter } from "lucide-react";

interface WeekDayFiltersProps {
  weeks: StudyWeek[];
  selectedWeek: number;
  selectedDay: DayName;
  activeWeek: number;
  activeDay: DayName;
  selectedTrack: TrackName | "ALL";
  showBreaks: boolean;
  programStartDate: string;
  onSelectWeek: (week: number) => void;
  onSelectDay: (day: DayName) => void;
  onSelectTrack: (track: TrackName | "ALL") => void;
  onToggleBreaks: () => void;
  onJumpToActive: () => void;
  onChangeStartDate: (date: string) => void;
}

export function WeekDayFilters({
  weeks,
  selectedWeek,
  selectedDay,
  activeWeek,
  activeDay,
  selectedTrack,
  showBreaks,
  programStartDate,
  onSelectWeek,
  onSelectDay,
  onSelectTrack,
  onToggleBreaks,
  onJumpToActive,
  onChangeStartDate,
}: WeekDayFiltersProps) {
  const currentWeekObj = weeks.find((w) => w.week === selectedWeek);
  const isViewingActiveTarget =
    selectedWeek === activeWeek && selectedDay === activeDay;

  return (
    <section
      aria-label="Filter Minggu dan Hari"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
    >
      {/* Top Action Row: Jump to Today + Program Start Date */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Navigasi Jadwal 8 Minggu
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pilih minggu (1–8), hari (Senin–Jumat), atau lompat ke jadwal aktif
            hari ini (WIB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Mulai Minggu 1:</span>
            <input
              type="date"
              value={programStartDate}
              onChange={(e) => onChangeStartDate(e.target.value)}
              className="bg-transparent font-mono text-xs font-medium text-slate-800 focus:outline-none dark:text-slate-100"
              aria-label="Tanggal mulai program (Senin Minggu 1)"
            />
          </label>

          <button
            type="button"
            onClick={onJumpToActive}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              isViewingActiveTarget
                ? "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950"
                : "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>
              Lompat ke Hari Ini (M{activeWeek} · {activeDay})
            </span>
          </button>
        </div>
      </div>

      {/* Week Selector (1-8) */}
      <div>
        <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Minggu (1–8)
        </span>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {weeks.map((week) => {
            const stats = computeSessionStats(
              week.days.flatMap((d) => d.sessions)
            );
            const isSelected = week.week === selectedWeek;
            const isActive = week.week === activeWeek;

            return (
              <button
                key={week.week}
                type="button"
                onClick={() => onSelectWeek(week.week)}
                className={`group relative flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-600"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-bold">M{week.week}</span>
                  {isActive && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isSelected
                          ? "bg-amber-300"
                          : "bg-indigo-500 dark:bg-indigo-400"
                      }`}
                      title="Minggu Aktif"
                    />
                  )}
                </div>
                <span
                  className={`mt-0.5 font-mono text-[11px] ${
                    isSelected
                      ? "text-indigo-100"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {stats.percentage}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Day Selector (Senin-Jumat) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex-1">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Hari (Senin–Jumat)
          </span>
          <div className="grid grid-cols-5 gap-2">
            {DAYS_ORDER.map((day) => {
              const dayObj = currentWeekObj?.days.find((d) => d.day === day);
              const stats = computeSessionStats(dayObj?.sessions ?? []);
              const isSelected = day === selectedDay;
              const isActive =
                selectedWeek === activeWeek && day === activeDay;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition sm:flex-row sm:justify-between sm:px-3 ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    {isActive && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected
                            ? "bg-emerald-400 dark:bg-emerald-600"
                            : "bg-emerald-500"
                        }`}
                        title="Hari Aktif"
                      />
                    )}
                    {day}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-[11px] sm:mt-0 ${
                      isSelected
                        ? "text-slate-300 dark:text-slate-600"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {stats.completedSessions}/{stats.totalSessions}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle Show/Hide Breaks */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onToggleBreaks}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              showBreaks
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-950"
            }`}
          >
            {showBreaks ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>Sesi Break Ditampilkan</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Sesi Break Disembunyikan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Track Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Filter className="h-3.5 w-3.5" />
          Track:
        </span>
        <button
          type="button"
          onClick={() => onSelectTrack("ALL")}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
            selectedTrack === "ALL"
              ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          }`}
        >
          Semua
        </button>
        {ALL_TRACKS.map((track) => {
          const isSelected = selectedTrack === track;
          const style = TRACK_STYLES[track];
          return (
            <button
              key={track}
              type="button"
              onClick={() => onSelectTrack(track)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                isSelected
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isSelected ? "bg-white dark:bg-slate-900" : style.dot
                }`}
              />
              <span>{track}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
