"use client";

import { FocusTimerPanel } from "@/components/FocusTimerPanel";
import { ProgressSummary } from "@/components/ProgressSummary";
import { SessionList } from "@/components/SessionList";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WeekDayFilters } from "@/components/WeekDayFilters";
import { WeeklyOverviewPanel } from "@/components/WeeklyOverviewPanel";
import { WeeklyRecapSection } from "@/components/WeeklyRecapSection";
import { useFocusTimer } from "@/hooks/useFocusTimer";
import {
  applyLocalProgressToWeeks,
  loadLocalTrackerState,
  resetLocalTrackerState,
  setLocalChecklistCompleted,
  setLocalProgramStartDate,
  setLocalSessionCompleted,
} from "@/lib/local-storage";
import {
  getDefaultProgramStartDateWib,
  getWibClockInfo,
  resolveActiveTarget,
} from "@/lib/schedule-utils";
import type {
  DayName,
  EvaluationChecklistItem,
  SchedulePayload,
  StudySession,
  StudyWeek,
  TrackName,
} from "@/types/schedule";
import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  Database,
  HardDrive,
  RotateCcw,
  UploadCloud,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface StudyTrackerAppProps {
  initialPayload: SchedulePayload;
}

export function StudyTrackerApp({ initialPayload }: StudyTrackerAppProps) {
  const [mode, setMode] = useState(initialPayload.mode);
  const [needsSeed, setNeedsSeed] = useState(initialPayload.needsSeed);
  const [weeks, setWeeks] = useState<StudyWeek[]>(initialPayload.weeks);
  const [programStartDate, setProgramStartDate] = useState<string>(
    initialPayload.programStartDate || getDefaultProgramStartDateWib()
  );

  const initialTarget = useMemo(
    () => resolveActiveTarget(initialPayload.programStartDate),
    [initialPayload.programStartDate]
  );

  const [selectedWeek, setSelectedWeek] = useState<number>(
    initialTarget.weekNumber
  );
  const [selectedDay, setSelectedDay] = useState<DayName>(
    initialTarget.dayName
  );
  const [selectedTrack, setSelectedTrack] = useState<TrackName | "ALL">("ALL");
  const [showBreaks, setShowBreaks] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"schedule" | "recap">("schedule");

  const focusTimer = useFocusTimer(mode);

  const [wibClock, setWibClock] = useState(() => getWibClockInfo());
  const [pendingSessionIds, setPendingSessionIds] = useState<
    Record<string, boolean>
  >({});
  const [pendingChecklistIds, setPendingChecklistIds] = useState<
    Record<string, boolean>
  >({});
  const [isSeeding, setIsSeeding] = useState(false);
  const [notice, setNotice] = useState<{
    type: "info" | "error" | "success";
    message: string;
  } | null>(null);

  // Hydrate localStorage fallback state when DB env vars are not configured
  useEffect(() => {
    if (mode !== "local") return;
    const localState = loadLocalTrackerState();
    const mergedWeeks = applyLocalProgressToWeeks(
      initialPayload.weeks,
      localState
    );
    setWeeks(mergedWeeks);

    if (localState.programStartDate) {
      setProgramStartDate(localState.programStartDate);
      const target = resolveActiveTarget(localState.programStartDate);
      setSelectedWeek(target.weekNumber);
      setSelectedDay(target.dayName);
    }
  }, [initialPayload.weeks, mode]);

  // Update WIB clock every minute for live "Sesi Sekarang" highlight
  useEffect(() => {
    const interval = setInterval(() => {
      setWibClock(getWibClockInfo());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const activeTarget = useMemo(
    () => resolveActiveTarget(programStartDate),
    [programStartDate]
  );

  const currentWeek = useMemo(
    () => weeks.find((w) => w.week === selectedWeek) ?? weeks[0],
    [weeks, selectedWeek]
  );

  const linkedTimerSession = useMemo(() => {
    const targetId = focusTimer.timer.sessionId;
    if (!targetId) return null;
    for (const w of weeks) {
      for (const d of w.days) {
        const found = d.sessions.find((s) => s.id === targetId);
        if (found) return found;
      }
    }
    return null;
  }, [focusTimer.timer.sessionId, weeks]);

  const currentDaySessions = useMemo(() => {
    const dayObj = currentWeek?.days.find((d) => d.day === selectedDay);
    const list = dayObj?.sessions ?? [];
    return list.filter((session) => {
      if (!showBreaks && session.type === "break") return false;
      if (selectedTrack !== "ALL" && session.track !== selectedTrack)
        return false;
      return true;
    });
  }, [currentWeek, selectedDay, selectedTrack, showBreaks]);

  const isViewingToday =
    !activeTarget.isWeekend &&
    !activeTarget.isBeforeProgram &&
    !activeTarget.isAfterProgram &&
    selectedWeek === activeTarget.weekNumber &&
    selectedDay === activeTarget.dayName;

  function updateSessionState(sessionId: string, isCompleted: boolean) {
    setWeeks((prev) =>
      prev.map((week) => ({
        ...week,
        days: week.days.map((day) => ({
          ...day,
          sessions: day.sessions.map((s) =>
            s.id === sessionId ? { ...s, is_completed: isCompleted } : s
          ),
        })),
      }))
    );
  }

  function updateChecklistState(itemId: string, isCompleted: boolean) {
    setWeeks((prev) =>
      prev.map((week) => ({
        ...week,
        weekly_recap: {
          ...week.weekly_recap,
          evaluation_checklist: week.weekly_recap.evaluation_checklist.map(
            (item) =>
              item.id === itemId ? { ...item, is_completed: isCompleted } : item
          ),
        },
      }))
    );
  }

  async function handleToggleSession(session: StudySession) {
    const nextValue = !session.is_completed;
    setNotice(null);
    updateSessionState(session.id, nextValue);

    if (mode === "local") {
      setLocalSessionCompleted(session.id, nextValue);
      return;
    }

    setPendingSessionIds((prev) => ({ ...prev, [session.id]: true }));
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(session.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextValue }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || "Gagal menyimpan status sesi.");
      }
    } catch (error) {
      // Rollback optimistic UI update on error
      updateSessionState(session.id, !nextValue);
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui status sesi ke database.",
      });
    } finally {
      setPendingSessionIds((prev) => {
        const copy = { ...prev };
        delete copy[session.id];
        return copy;
      });
    }
  }

  async function handleToggleChecklist(item: EvaluationChecklistItem) {
    const nextValue = !item.is_completed;
    setNotice(null);
    updateChecklistState(item.id, nextValue);

    if (mode === "local") {
      setLocalChecklistCompleted(item.id, nextValue);
      return;
    }

    setPendingChecklistIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      const res = await fetch(`/api/checklist/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextValue }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || "Gagal menyimpan status checklist.");
      }
    } catch (error) {
      updateChecklistState(item.id, !nextValue);
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui checklist ke database.",
      });
    } finally {
      setPendingChecklistIds((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }
  }

  function handleJumpToActive() {
    const target = resolveActiveTarget(programStartDate);
    setSelectedWeek(target.weekNumber);
    setSelectedDay(target.dayName);

    if (target.isWeekend) {
      setNotice({
        type: "info",
        message: `Hari ini akhir pekan (WIB). Menampilkan jadwal terdekat: Minggu ${target.weekNumber}, ${target.dayName}.`,
      });
    } else if (target.isBeforeProgram) {
      setNotice({
        type: "info",
        message:
          "Tanggal mulai program masih di masa depan. Menampilkan Minggu 1, Senin.",
      });
    } else if (target.isAfterProgram) {
      setNotice({
        type: "info",
        message:
          "Program 8 minggu telah lewat dari tanggal mulai. Menampilkan Minggu 8, Jumat.",
      });
    } else {
      setNotice(null);
      const activeSession = weeks
        .find((w) => w.week === target.weekNumber)
        ?.days.find((d) => d.day === target.dayName)
        ?.sessions.find((s) => {
          const [sh, sm] = s.start_time.split(":").map(Number);
          const [eh, em] = s.end_time.split(":").map(Number);
          const start = sh * 60 + sm;
          const end = eh * 60 + em;
          return (
            target.wibClock.minutesSinceMidnight >= start &&
            target.wibClock.minutesSinceMidnight < end
          );
        });

      if (activeSession) {
        requestAnimationFrame(() => {
          document
            .getElementById(`session-${activeSession.id}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
    }
  }

  async function handleChangeStartDate(newDate: string) {
    if (!newDate) return;
    setProgramStartDate(newDate);

    if (mode === "local") {
      setLocalProgramStartDate(newDate);
      return;
    }

    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programStartDate: newDate }),
      });
    } catch {
      // Non-blocking setting update
    }
  }

  async function handleSeedDatabase() {
    setIsSeeding(true);
    setNotice(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = (await res.json()) as {
        error?: string;
        weeksUpserted?: number;
        sessionsUpserted?: number;
      };
      if (!res.ok) {
        throw new Error(data.error || "Gagal melakukan seed database.");
      }

      const freshRes = await fetch("/api/schedule", { cache: "no-store" });
      const freshPayload = (await freshRes.json()) as SchedulePayload;
      setMode(freshPayload.mode);
      setNeedsSeed(freshPayload.needsSeed);
      setWeeks(freshPayload.weeks);
      setNotice({
        type: "success",
        message: `Berhasil mengimpor ${data.weeksUpserted ?? 8} minggu & ${data.sessionsUpserted ?? 440} sesi ke Supabase.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error ? error.message : "Gagal seed database.",
      });
    } finally {
      setIsSeeding(false);
    }
  }

  function handleResetLocal() {
    if (
      !window.confirm(
        "Reset seluruh progress checkbox yang tersimpan di localStorage browser ini?"
      )
    ) {
      return;
    }
    const nextState = resetLocalTrackerState();
    setWeeks(applyLocalProgressToWeeks(initialPayload.weeks, nextState));
    setNotice({
      type: "info",
      message: "Progress lokal telah direset.",
    });
  }

  function handleStartSessionTimer(session: StudySession) {
    focusTimer.loadSessionIntoTimer(session, { autoStart: true });
    requestAnimationFrame(() => {
      document
        .getElementById("focus-timer-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  async function handleMarkTimerSessionCompleted(session: StudySession) {
    if (!session.is_completed) {
      await handleToggleSession(session);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 transition-colors duration-200 dark:bg-slate-950">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                Personal Study Tracker
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kurikulum 8 Minggu · Senin–Jumat · 08:00–22:00 WIB (
                <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                  {wibClock.timeString} WIB
                </span>
                )
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />

            {mode === "supabase" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Database className="h-3.5 w-3.5" />
                Supabase PostgreSQL
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-200">
                <HardDrive className="h-3.5 w-3.5" />
                Mode Fallback: localStorage
              </span>
            )}

            {mode === "local" && (
              <button
                type="button"
                onClick={handleResetLocal}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Lokal
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Banner jika Supabase terhubung tetapi tabel belum di-seed */}
        {needsSeed && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/80 dark:bg-amber-950/40 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Database Supabase terhubung, tetapi tabel jadwal masih kosong.
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300/90">
                  Klik tombol di samping untuk mengimpor seluruh data dari{" "}
                  <code>schedule_seed.json</code> tanpa duplikasi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSeedDatabase}
              disabled={isSeeding}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
            >
              <UploadCloud className="h-4 w-4" />
              {isSeeding ? "Mengimpor..." : "Seed Database Sekarang"}
            </button>
          </div>
        )}

        {/* Notice / Toast Banner */}
        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-200"
                : notice.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-200"
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="underline opacity-80 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Focus Timer & Alarm */}
        <FocusTimerPanel
          timer={focusTimer.timer}
          displayMs={focusTimer.displayMs}
          focusLogs={focusTimer.focusLogs}
          notifPermission={focusTimer.notifPermission}
          linkedSession={linkedTimerSession}
          onStart={focusTimer.startTimer}
          onPause={focusTimer.pauseTimer}
          onReset={focusTimer.resetTimer}
          onDismissCompleted={focusTimer.dismissAlarmModal}
          onTestAlarm={focusTimer.testAlarm}
          onToggleSound={focusTimer.toggleSound}
          onToggleNotifications={focusTimer.toggleNotifications}
          onUpdateManualConfig={focusTimer.setManualConfig}
          onMarkSessionCompleted={handleMarkTimerSessionCompleted}
        />

        {/* Filters */}
        <WeekDayFilters
          weeks={weeks}
          selectedWeek={selectedWeek}
          selectedDay={selectedDay}
          activeWeek={activeTarget.weekNumber}
          activeDay={activeTarget.dayName}
          selectedTrack={selectedTrack}
          showBreaks={showBreaks}
          programStartDate={programStartDate}
          onSelectWeek={setSelectedWeek}
          onSelectDay={setSelectedDay}
          onSelectTrack={setSelectedTrack}
          onToggleBreaks={() => setShowBreaks((prev) => !prev)}
          onJumpToActive={handleJumpToActive}
          onChangeStartDate={handleChangeStartDate}
        />

        {/* Daily & Weekly Progress Bars */}
        {currentWeek && (
          <ProgressSummary week={currentWeek} selectedDay={selectedDay} />
        )}

        {/* View Switcher: Jadwal Harian vs Rekap & Evaluasi Jumat */}
        <div
          role="tablist"
          aria-label="Tampilan Utama"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "schedule"}
            onClick={() => setActiveTab("schedule")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "schedule"
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Jadwal Harian</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recap"}
            onClick={() => setActiveTab("recap")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "recap"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Rekap & Evaluasi Mingguan (M{selectedWeek})</span>
          </button>
        </div>

        {/* Main Content Grid or Weekly Recap View */}
        {activeTab === "recap" && currentWeek ? (
          <WeeklyRecapSection
            week={currentWeek}
            pendingChecklistIds={pendingChecklistIds}
            onToggleChecklist={handleToggleChecklist}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Jadwal Minggu {selectedWeek} — {selectedDay}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Menampilkan {currentDaySessions.length} sesi
                </span>
              </div>

              <SessionList
                sessions={currentDaySessions}
                isViewingToday={isViewingToday}
                wibMinutes={wibClock.minutesSinceMidnight}
                pendingSessionIds={pendingSessionIds}
                activeTimerSessionId={focusTimer.timer.sessionId}
                isTimerRunning={focusTimer.timer.status === "running"}
                onToggleSession={handleToggleSession}
                onStartFocusTimer={handleStartSessionTimer}
              />
            </div>

            <div className="lg:col-span-4">
              {currentWeek && (
                <WeeklyOverviewPanel
                  week={currentWeek}
                  pendingChecklistIds={pendingChecklistIds}
                  onToggleChecklist={handleToggleChecklist}
                  onOpenWeeklyRecap={() => setActiveTab("recap")}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
