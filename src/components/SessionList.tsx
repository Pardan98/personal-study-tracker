"use client";

import { TrackBadge } from "@/components/TrackBadge";
import { TRACK_STYLES } from "@/lib/constants";
import { formatDuration, getSessionTimeStatus } from "@/lib/schedule-utils";
import type { StudySession } from "@/types/schedule";
import { AlarmClock, Check, Clock, Coffee, Sparkles } from "lucide-react";

interface SessionListProps {
  sessions: StudySession[];
  isViewingToday: boolean;
  wibMinutes: number;
  pendingSessionIds: Record<string, boolean>;
  activeTimerSessionId?: string | null;
  isTimerRunning?: boolean;
  onToggleSession: (session: StudySession) => void;
  onStartFocusTimer?: (session: StudySession) => void;
}

export function SessionList({
  sessions,
  isViewingToday,
  wibMinutes,
  pendingSessionIds,
  activeTimerSessionId,
  isTimerRunning = false,
  onToggleSession,
  onStartFocusTimer,
}: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Tidak ada sesi yang cocok dengan filter saat ini.
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Ubah filter track atau aktifkan kembali tampilan sesi istirahat.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const trackStyle = TRACK_STYLES[session.track] ?? TRACK_STYLES.Break;
        const timeStatus = getSessionTimeStatus(
          session,
          isViewingToday,
          wibMinutes
        );
        const isCurrent = timeStatus === "active";
        const isPending = Boolean(pendingSessionIds[session.id]);
        const isBreak = session.type === "break";
        const isInTimer = activeTimerSessionId === session.id;

        return (
          <article
            key={session.id}
            id={`session-${session.id}`}
            className={`group relative rounded-2xl border border-l-4 p-4 transition sm:p-5 ${
              trackStyle.borderAccent
            } ${
              session.is_completed
                ? "border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900/50"
                : isCurrent
                  ? "border-indigo-300 bg-indigo-50/35 shadow-sm ring-1 ring-indigo-500/20 dark:border-indigo-700/80 dark:bg-indigo-950/30 dark:ring-indigo-400/25"
                  : isBreak
                    ? "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/70"
                    : "border-slate-200 bg-white shadow-sm hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-start gap-3.5 sm:gap-4">
              {/* Interactive Checkbox */}
              <button
                type="button"
                role="checkbox"
                aria-checked={session.is_completed}
                aria-label={`Tandai sesi ${session.topic} (${session.start_time}-${session.end_time}) ${
                  session.is_completed ? "belum selesai" : "selesai"
                }`}
                disabled={isPending}
                onClick={() => onToggleSession(session)}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${
                  session.is_completed
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-300 bg-white text-transparent hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950 dark:hover:border-indigo-400"
                } ${isPending ? "opacity-60" : ""}`}
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </button>

              {/* Session Details */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                      {session.start_time} – {session.end_time} WIB
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                      {session.duration_minutes} mnt (
                      {formatDuration(session.duration_minutes)})
                    </span>
                    <TrackBadge track={session.track} />
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3 w-3" />
                        Sesi Sekarang
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isInTimer && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-700/80 dark:bg-indigo-950/70 dark:text-indigo-200">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isTimerRunning
                              ? "animate-pulse bg-indigo-600 dark:bg-indigo-400"
                              : "bg-indigo-400"
                          }`}
                        />
                        {isTimerRunning ? "Timer Berjalan" : "Di Timer"}
                      </span>
                    )}

                    {isBreak && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <Coffee className="h-3.5 w-3.5" />
                        Istirahat
                      </span>
                    )}

                    {onStartFocusTimer && (
                      <button
                        type="button"
                        onClick={() => onStartFocusTimer(session)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          isInTimer && isTimerRunning
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-200"
                        }`}
                        title={`Jalankan Focus Timer (${session.duration_minutes} menit) untuk sesi ini`}
                      >
                        <AlarmClock className="h-3.5 w-3.5" />
                        <span>
                          {isInTimer && isTimerRunning
                            ? "Sedang Fokus"
                            : "Mulai Fokus"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <h3
                  className={`mt-2.5 text-base font-semibold leading-snug ${
                    session.is_completed
                      ? "text-slate-500 line-through decoration-slate-400 dark:text-slate-500 dark:decoration-slate-600"
                      : "text-slate-900 dark:text-slate-100"
                  }`}
                >
                  {session.topic}
                </h3>

                <p
                  className={`mt-1.5 text-sm leading-relaxed ${
                    session.is_completed
                      ? "text-slate-500 dark:text-slate-500"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {session.practical_task}
                </p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
