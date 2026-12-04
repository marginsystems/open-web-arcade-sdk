export type ScoreUnit = "pts" | "ms" | "sec";

export interface ScoreOptions {
  /** Ranking unit: "pts" (default, higher wins), "ms" (lower wins), or "sec" (higher wins). */
  unit?: ScoreUnit;
}

export interface RealtimeSession {
  server: string;
  ticket: string;
  expiresAt: number;
}

export interface OwaRealtime {
  session(): Promise<RealtimeSession | null>;
}

export interface OwaRuntime {
  readonly version: string;
  readonly realtime?: OwaRealtime;
  score(value: number, options?: ScoreOptions): boolean;
  event(name: string, data?: Record<string, string | number | boolean>): boolean;
  ready(): void;
}

declare global {
  interface Window {
    OWA?: OwaRuntime;
  }
}

const MAX_SCORE = 1_000_000_000;

function getRuntime(): OwaRuntime | undefined {
  const g = globalThis as unknown as { OWA?: OwaRuntime };
  return g.OWA;
}

/** True when running inside the Open Web Arcade sandbox with window.OWA injected. */
export function isHostedOnOpenWebArcade(): boolean {
  return typeof getRuntime()?.score === "function";
}

/** Returns the runtime SDK version, or null when running outside Open Web Arcade. */
export function getSdkVersion(): string | null {
  return getRuntime()?.version ?? null;
}

/** Signals that the game has finished booting and is ready for player input. */
export function ready(): void {
  getRuntime()?.ready?.();
}

/**
 * Reports a numeric score to Open Web Arcade's global leaderboard.
 * Safely no-ops (returns false) outside Open Web Arcade or if the score is out of range.
 */
export function reportScore(value: number, options?: ScoreOptions): boolean {
  const rounded = Math.round(value);
  if (!Number.isFinite(rounded) || rounded < 1 || rounded > MAX_SCORE) return false;
  const rt = getRuntime();
  if (!rt || typeof rt.score !== "function") return false;
  return rt.score(rounded, options);
}

/** Reports a custom gameplay milestone event (e.g. "lap_complete", "boss_defeated"). */
export function reportEvent(name: string, data?: Record<string, string | number | boolean>): boolean {
  const clean = name.trim();
  if (!clean) return false;
  const rt = getRuntime();
  if (!rt || typeof rt.event !== "function") return false;
  return rt.event(clean, data);
}

const SESSION_TIMEOUT_MS = 8_000;

export async function realtimeSession(): Promise<RealtimeSession | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const realtime = getRuntime()?.realtime;
    if (!realtime || typeof realtime.session !== "function") return null;
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), SESSION_TIMEOUT_MS);
    });
    return await Promise.race([realtime.session(), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tracks a player's best score in the current session and only forwards improvements
 * to Open Web Arcade (reducing redundant postMessage calls on rapid score ticks).
 */
export function createScoreTracker(unit: ScoreUnit = "pts") {
  let best: number | null = null;
  return {
    get best(): number | null {
      return best;
    },
    submit(value: number): boolean {
      const rounded = Math.round(value);
      if (!Number.isFinite(rounded) || rounded < 1 || rounded > MAX_SCORE) return false;
      const improved = best === null || (unit === "ms" ? rounded < best : rounded > best);
      if (!improved) return false;
      best = rounded;
      return reportScore(rounded, { unit });
    },
    reset(): void {
      best = null;
    },
  };
}
