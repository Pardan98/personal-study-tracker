import { NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function PATCH(request: Request) {
  let body: { programStartDate?: unknown };
  try {
    body = (await request.json()) as { programStartDate?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid" },
      { status: 400 }
    );
  }

  if (
    typeof body.programStartDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.programStartDate)
  ) {
    return NextResponse.json(
      { error: "programStartDate harus berformat YYYY-MM-DD" },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "local",
      programStartDate: body.programStartDate,
    });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      mode: "local",
      programStartDate: body.programStartDate,
    });
  }

  const { error } = await supabase
    .from("study_tracker_settings")
    .upsert(
      {
        key: "program_start_date",
        value: body.programStartDate,
      },
      { onConflict: "key" }
    );

  if (error) {
    return NextResponse.json(
      { error: `Gagal menyimpan pengaturan: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    programStartDate: body.programStartDate,
  });
}
