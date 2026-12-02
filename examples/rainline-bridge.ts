/**
 * Reference Rainline (Three.js drift racer) bridge using @openwebarcade/sdk.
 * Drop into any Three.js / WebGL / Canvas game — safely no-ops outside openwebarcade.com.
 */
import { createScoreTracker, ready, reportEvent } from "../src/index.js";

const driftTracker = createScoreTracker("pts");

export function onGameReady(): void {
  ready();
}

export function onDriftBanked(totalDriftPoints: number): boolean {
  return driftTracker.submit(totalDriftPoints);
}

export function onLapComplete(lapSeconds: number): boolean {
  if (!Number.isFinite(lapSeconds) || lapSeconds <= 0) return false;
  return reportEvent("lap_complete", { seconds: Number(lapSeconds.toFixed(2)) });
}
