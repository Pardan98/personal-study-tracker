let sharedAudioCtx: AudioContext | null = null;
let activeTimerIds: number[] = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Membuka kunci Web Audio API saat interaksi pengguna (klik Start/Test Alarm)
 * agar suara alarm tetap dapat berbunyi saat timer selesai nanti.
 */
export async function unlockAlarmAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    return ctx.state === "running";
  } catch {
    return false;
  }
}

export function stopAlarmChime(): void {
  if (typeof window === "undefined") return;
  for (const id of activeTimerIds) {
    window.clearTimeout(id);
  }
  activeTimerIds = [];
}

function playSingleChimePattern(ctx: AudioContext, volume: number): void {
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const startBase = ctx.currentTime + 0.02;
  const safeVolume = Math.min(1, Math.max(0.05, volume));

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const noteStart = startBase + idx * 0.14;
    const noteEnd = noteStart + 0.42;

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, noteStart);

    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(safeVolume * 0.35, noteStart + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteStart);
    osc.stop(noteEnd + 0.02);
  });
}

/**
 * Memutar nada alarm menggunakan Web Audio API tanpa ketergantungan file eksternal.
 */
export async function playAlarmChime(options?: {
  repeat?: number;
  volume?: number;
}): Promise<boolean> {
  stopAlarmChime();
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  const repeat = Math.max(1, options?.repeat ?? 2);
  const volume = options?.volume ?? 0.75;

  for (let i = 0; i < repeat; i++) {
    if (i === 0) {
      playSingleChimePattern(ctx, volume);
    } else if (typeof window !== "undefined") {
      const id = window.setTimeout(() => {
        if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
          playSingleChimePattern(sharedAudioCtx, volume);
        }
      }, i * 1150);
      activeTimerIds.push(id);
    }
  }

  return true;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") {
    return false;
  }
  try {
    new Notification(title, {
      body,
      tag: "personal-study-tracker-alarm",
    });
    return true;
  } catch {
    return false;
  }
}
