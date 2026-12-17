import { NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import type { TrackName } from "@/types/schedule";

const VALID_TRACKS = new Set<TrackName>([
  "Cyber Security & VDP",
  "Python",
  "C++",
  "English",
  "IoT",
  "Break",
]);

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "local", logs: [] });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "local", logs: [] });
  }

  const { data, error } = await supabase
    .from("focus_logs")
    .select(
      "id, session_id, track, topic, planned_minutes, started_at, ended_at, status"
    )
    .order("ended_at", { ascending: false })
    .limit(20);

  if (error) {
    // Jika migrasi 002 belum dijalankan, tetap aman tanpa mematahkan UI
    return NextResponse.json({
      mode: "supabase",
      tableMissing: true,
      logs: [],
    });
  }

  return NextResponse.json({
    mode: "supabase",
    tableMissing: false,
    logs: data ?? [],
  });
}

export async function POST(request: Request) {
  let body: {
    sessionId?: string | null;
    track?: TrackName;
    topic?: string;
    plannedMinutes?: number;
    startedAt?: string;
    endedAt?: string;
    status?: "completed" | "cancelled";
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid" },
      { status: 400 }
    );
  }

  if (
    !body.track ||
    !VALID_TRACKS.has(body.track) ||
    !body.topic ||
    typeof body.plannedMinutes !== "number" ||
    body.plannedMinutes <= 0
  ) {
    return NextResponse.json(
      { error: "Data focus log tidak lengkap atau tidak valid." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "local", logged: false });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "local", logged: false });
  }

  const { data, error } = await supabase
    .from("focus_logs")
    .insert({
      session_id: body.sessionId ?? null,
      track: body.track,
      topic: body.topic,
      planned_minutes: Math.round(body.plannedMinutes),
      started_at: body.startedAt ?? new Date().toISOString(),
      ended_at: body.endedAt ?? new Date().toISOString(),
      status: body.status === "cancelled" ? "cancelled" : "completed",
    })
    .select(
      "id, session_id, track, topic, planned_minutes, started_at, ended_at, status"
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json({
      mode: "supabase",
      logged: false,
      tableMissing: true,
      warning: error.message,
    });
  }

  return NextResponse.json({
    mode: "supabase",
    logged: true,
    log: data,
  });
}
