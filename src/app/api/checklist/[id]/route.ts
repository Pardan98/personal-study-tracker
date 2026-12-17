import { NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  let body: { is_completed?: unknown };
  try {
    body = (await request.json()) as { is_completed?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid" },
      { status: 400 }
    );
  }

  if (typeof body.is_completed !== "boolean") {
    return NextResponse.json(
      { error: "Field is_completed harus bertipe boolean" },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "local",
      id,
      is_completed: body.is_completed,
    });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      mode: "local",
      id,
      is_completed: body.is_completed,
    });
  }

  const { data, error } = await supabase
    .from("weekly_evaluation_items")
    .update({
      is_completed: body.is_completed,
      completed_at: body.is_completed ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("id, is_completed, completed_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `Gagal memperbarui checklist: ${error.message}` },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      {
        error:
          "Item evaluasi belum ditemukan di database. Jalankan seed terlebih dahulu.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    ...data,
  });
}
