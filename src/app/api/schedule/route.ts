import { NextResponse } from "next/server";
import { fetchScheduleFromServer } from "@/lib/schedule-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await fetchScheduleFromServer();
  return NextResponse.json(payload);
}
