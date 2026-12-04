import assert from "node:assert/strict";
import test from "node:test";
import { createScoreTracker, getSdkVersion, isHostedOnOpenWebArcade, ready, realtimeSession, reportEvent, reportScore } from "../dist/index.js";

test("safely no-ops when window.OWA is absent", () => {
  delete globalThis.OWA;
  assert.equal(isHostedOnOpenWebArcade(), false);
  assert.equal(getSdkVersion(), null);
  assert.equal(reportScore(1200), false);
  assert.equal(reportEvent("lap_complete", { seconds: 41.2 }), false);
  assert.doesNotThrow(() => ready());
});

test("forwards valid scores, events, and ready() when window.OWA is present", () => {
  const calls = [];
  globalThis.OWA = Object.freeze({
    version: "1.0.0",
    score(value, opts) {
      calls.push({ kind: "score", value, opts });
      return true;
    },
    event(name, data) {
      calls.push({ kind: "event", name, data });
      return true;
    },
    ready() {
      calls.push({ kind: "ready" });
    },
  });

  assert.equal(isHostedOnOpenWebArcade(), true);
  assert.equal(getSdkVersion(), "1.0.0");
  ready();
  assert.equal(reportScore(14250.4), true);
  assert.equal(reportScore(0), false);
  assert.equal(reportScore(1_000_000_001), false);
  assert.equal(reportEvent("lap_complete", { lap: 2 }), true);

  assert.deepEqual(calls, [
    { kind: "ready" },
    { kind: "score", value: 14250, opts: undefined },
    { kind: "event", name: "lap_complete", data: { lap: 2 } },
  ]);
});

test("createScoreTracker deduplicates non-improving pts and ms scores", () => {
  const sent = [];
  globalThis.OWA = Object.freeze({
    version: "1.0.0",
    score(value, opts) {
      sent.push({ value, unit: opts?.unit });
      return true;
    },
    event() { return true; },
    ready() {},
  });

  const pts = createScoreTracker("pts");
  assert.equal(pts.submit(500), true);
  assert.equal(pts.submit(400), false);
  assert.equal(pts.submit(900), true);
  assert.equal(pts.best, 900);

  const ms = createScoreTracker("ms");
  assert.equal(ms.submit(45000), true);
  assert.equal(ms.submit(48000), false);
  assert.equal(ms.submit(41200), true);
  assert.equal(ms.best, 41200);

  assert.deepEqual(sent, [
    { value: 500, unit: "pts" },
    { value: 900, unit: "pts" },
    { value: 45000, unit: "ms" },
    { value: 41200, unit: "ms" },
  ]);

  delete globalThis.OWA;
});

test("realtimeSession() returns the runtime's session, or null without server mode", async () => {
  delete globalThis.OWA;
  assert.equal(await realtimeSession(), null);

  globalThis.OWA = Object.freeze({ version: "1.1.0", score() { return true; }, event() { return true; }, ready() {} });
  assert.equal(await realtimeSession(), null);

  const session = { server: "wss://rt.openwebarcade.com/v1/rainline", ticket: "owa1.a.b", expiresAt: 1764800300000 };
  globalThis.OWA = Object.freeze({
    version: "1.2.0",
    realtime: Object.freeze({ session: async () => session }),
    score() { return true; },
    event() { return true; },
    ready() {},
  });
  assert.deepEqual(await realtimeSession(), session);

  globalThis.OWA = Object.freeze({
    version: "1.2.0",
    realtime: Object.freeze({ session: async () => { throw new Error("boom"); } }),
    score() { return true; },
    event() { return true; },
    ready() {},
  });
  assert.equal(await realtimeSession(), null);
  delete globalThis.OWA;
});
