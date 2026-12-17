"use client";

import { TrackBadge } from "@/components/TrackBadge";
import { ALL_TRACKS } from "@/lib/constants";
import { formatCountdownMs } from "@/lib/schedule-utils";
import type {
  FocusLogEntry,
  FocusTimerState,
  StudySession,
  TrackName,
} from "@/types/schedule";
import {
  AlarmClock,
  Bell,
  BellOff,
  CheckCircle2,
  History,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useState } from "react";

interface FocusTimerPanelProps {
  timer: FocusTimerState;
  displayMs: number;
  focusLogs: FocusLogEntry[];
  notifPermission: NotificationPermission | "unsupported";
  linkedSession: StudySession | null;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onDismissCompleted: () => void;
  onTestAlarm: () => void;
  onToggleSound: () => void;
  onToggleNotifications: () => void;
  onUpdateManualConfig: (patch: {
    topic?: string;
    track?: TrackName;
    plannedMinutes?: number;
    clearSessionLink?: boolean;
  }) => void;
  onMarkSessionCompleted: (session: StudySession) => void;
}

const DURATION_PRESETS = [15, 25, 45, 60, 90, 120];

export function FocusTimerPanel({
  timer,
  displayMs,
  focusLogs,
  notifPermission,
  linkedSession,
  onStart,
  onPause,
  onReset,
  onDismissCompleted,
  onTestAlarm,
  onToggleSound,
  onToggleNotifications,
  onUpdateManualConfig,
  onMarkSessionCompleted,
}: FocusTimerPanelProps) {
  const [showManualEditor, setShowManualEditor] = useState(false);

  const totalPlannedMs = Math.max(1, timer.plannedMinutes) * 60_000;
  const elapsedPercent = Math.min(
    100,
    Math.max(0, Math.round(((totalPlannedMs - displayMs) / totalPlannedMs) * 100))
  );

  const isRunning = timer.status === "running";
  const isPaused = timer.status === "paused";
  const isCompleted = timer.status === "completed";

  return (
    <>
      <section
        id="focus-timer-panel"
        aria-label="Focus Timer dan Alarm"
        className={`rounded-2xl border p-4 shadow-sm transition sm:p-5 ${
          isRunning
            ? "border-indigo-300 bg-gradient-to-br from-indigo-50/80 via-white to-white ring-1 ring-indigo-500/15 dark:border-indigo-700/80 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 dark:ring-indigo-400/20"
            : isCompleted
              ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/35"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Timer Info & Active Session */}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                <AlarmClock className="h-4 w-4" />
                <span>Focus Timer & Alarm</span>
              </span>
              <TrackBadge track={timer.track} compact />
              {isRunning && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                  Sedang Berjalan
                </span>
              )}
              {isPaused && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/80 dark:text-amber-200">
                  Dijeda
                </span>
              )}
              {timer.sessionId ? (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Terhubung ke Sesi Jadwal
                </span>
              ) : (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Mode Manual
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                {timer.topic}
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                ({timer.plannedMinutes} menit)
              </span>
            </div>

            {/* Progress bar timer */}
            <div className="max-w-xl">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCompleted
                      ? "bg-emerald-600 dark:bg-emerald-500"
                      : "bg-indigo-600 dark:bg-indigo-500"
                  }`}
                  style={{ width: `${elapsedPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Countdown + Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
            <div className="rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-center shadow-inner dark:border-slate-700 dark:bg-slate-950">
              <span
                className="font-mono text-2xl font-bold tracking-wider text-white sm:text-3xl"
                aria-live="off"
              >
                {formatCountdownMs(displayMs)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isRunning ? (
                <button
                  type="button"
                  onClick={onPause}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-600"
                >
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Play className="h-4 w-4" />
                  <span>{isPaused ? "Lanjut" : "Start"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={onTestAlarm}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                title="Uji suara alarm Web Audio"
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Test Alarm</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualEditor((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  showManualEditor
                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Atur Manual</span>
              </button>
            </div>
          </div>
        </div>

        {/* Status Bar: Sound, Notification Permission, & Focus Log Counter */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                timer.soundEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {timer.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Suara Alarm: {timer.soundEnabled ? "Aktif" : "Mati"}</span>
            </button>

            <button
              type="button"
              onClick={onToggleNotifications}
              disabled={notifPermission === "unsupported"}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                notifPermission === "granted" && timer.notificationsEnabled
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-200"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              } disabled:opacity-50`}
            >
              {notifPermission === "granted" && timer.notificationsEnabled ? (
                <Bell className="h-3.5 w-3.5" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
              <span>
                {notifPermission === "unsupported"
                  ? "Notifikasi Browser Tidak Didukung"
                  : notifPermission === "denied"
                    ? "Notifikasi Diblokir Browser"
                    : notifPermission === "default"
                      ? "Izinkan Notifikasi Browser"
                      : timer.notificationsEnabled
                        ? "Notifikasi Browser: Aktif"
                        : "Notifikasi Browser: Nonaktif"}
              </span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <History className="h-3.5 w-3.5" />
            <span>
              Riwayat fokus selesai:{" "}
              <strong className="font-mono text-slate-700 dark:text-slate-200">
                {focusLogs.length}
              </strong>{" "}
              blok
            </span>
          </div>
        </div>

        {/* Manual Configuration Drawer */}
        {showManualEditor && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Pengaturan Timer Manual (atau sesuaikan durasi sesi aktif)
              </p>
              {timer.sessionId && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateManualConfig({
                      clearSessionLink: true,
                      topic: "Fokus Belajar Mandiri",
                    })
                  }
                  className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Lepas Tautan Sesi Jadwal
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-12">
              <label className="sm:col-span-5">
                <span className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Topik / Fokus
                </span>
                <input
                  type="text"
                  value={timer.topic}
                  onChange={(e) =>
                    onUpdateManualConfig({ topic: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  placeholder="Contoh: Review Burp Suite Repeater"
                />
              </label>

              <label className="sm:col-span-4">
                <span className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Track
                </span>
                <select
                  value={timer.track}
                  onChange={(e) =>
                    onUpdateManualConfig({
                      track: e.target.value as TrackName,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {ALL_TRACKS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sm:col-span-3">
                <span className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Durasi (menit)
                </span>
                <input
                  type="number"
                  min={1}
                  max={360}
                  disabled={isRunning}
                  value={timer.plannedMinutes}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(val) && val > 0) {
                      onUpdateManualConfig({ plannedMinutes: val });
                    }
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Preset cepat:
              </span>
              {DURATION_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() =>
                    onUpdateManualConfig({ plannedMinutes: mins })
                  }
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                    timer.plannedMinutes === mins
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  } disabled:opacity-50`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Completion Alarm Modal */}
      {isCompleted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="focus-alarm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 shadow-xl dark:border-emerald-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <AlarmClock className="h-6 w-6 animate-bounce" />
                </div>
                <div>
                  <h3
                    id="focus-alarm-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    Waktu Fokus Selesai!
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Blok {timer.plannedMinutes} menit telah berakhir.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onDismissCompleted}
                aria-label="Tutup pengingat"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
              <TrackBadge track={timer.track} compact />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {timer.topic}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              {linkedSession && !linkedSession.is_completed && (
                <button
                  type="button"
                  onClick={() => {
                    onMarkSessionCompleted(linkedSession);
                    onDismissCompleted();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Tandai Sesi Selesai</span>
                </button>
              )}

              <button
                type="button"
                onClick={onDismissCompleted}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Tutup Alarm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
