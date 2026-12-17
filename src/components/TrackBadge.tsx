import { TRACK_STYLES } from "@/lib/constants";
import type { TrackName } from "@/types/schedule";

interface TrackBadgeProps {
  track: TrackName;
  compact?: boolean;
}

export function TrackBadge({ track, compact = false }: TrackBadgeProps) {
  const style = TRACK_STYLES[track] ?? TRACK_STYLES.Break;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      } ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{track}</span>
    </span>
  );
}
