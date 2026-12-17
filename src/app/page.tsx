import { StudyTrackerApp } from "@/components/StudyTrackerApp";
import { fetchScheduleFromServer } from "@/lib/schedule-repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialPayload = await fetchScheduleFromServer();
  return <StudyTrackerApp initialPayload={initialPayload} />;
}
