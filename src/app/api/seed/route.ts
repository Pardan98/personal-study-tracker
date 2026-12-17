import { NextResponse } from "next/server";
import { getSeedData } from "@/lib/schedule-utils";
import { seedDatabase } from "@/lib/seed";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Variabel lingkungan Supabase belum diisi. Aplikasi berjalan dalam mode localStorage.",
      },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Gagal membuat client Supabase." },
      { status: 500 }
    );
  }

  let resetProgress = false;
  try {
    const body = (await request.json()) as { resetProgress?: boolean };
    resetProgress = Boolean(body?.resetProgress);
  } catch {
    resetProgress = false;
  }

  try {
    const result = await seedDatabase(supabase, getSeedData(), {
      resetProgress,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan saat seed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
